-- GOPLAY FOOD SPORT — F4: interações reais (reações, comentários, favoritos).
-- Migration ADITIVA: não altera nem remove nada do que já existe (Arena Go,
-- editorial, Loja, Match, notificações dos outros módulos). Cobre as lacunas
-- auditadas na rodada anterior:
--   (a) leitura agregada real: food_post_stats (counts por reação + comentários
--       + favorito/reação do usuário atual) — SEM coluna armazenada de contadores;
--   (b) edição de comentário: RPC food_comment_update com guard de propriedade
--       (o trigger food_post_comments_guard_owner_update já protege a policy);
--   (c) notificações: food_notify_once (padrão C2.1/C4, SECURITY DEFINER) +
--       triggers AFTER INSERT em food_post_reactions e food_post_comments,
--       never notificando o próprio autor sobre a própria ação;
--   (d) regrant EXECUTE (grants caem após migrations — padrão do projeto) e
--       pg_notify('pgrst','reload') para o PostgREST revalidar o cache.

-- ============================================================
-- 1) Leitura agregada real — food_post_stats (uma chamada por feed)
-- ============================================================
create or replace function public.food_post_stats(p_post_ids uuid[] default null)
returns jsonb
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_post uuid[];
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;

  -- Sem argumento: todos os posts não deletados e não removidos.
  v_post := coalesce(
    p_post_ids,
    array(
      select id from public.food_posts
      where not is_deleted and status <> 'removido'
    )
  );

  return jsonb_build_object(
    'ok', true,
    'stats', (
      select coalesce(jsonb_agg(s order by s.post_id), '[]'::jsonb)
      from (
        select
          p.id as post_id,
          coalesce(r.counts, '{}'::jsonb) as reactions,
          (select count(*)::int from public.food_post_comments c
             where c.post_id = p.id and not c.is_deleted
               and c.status in ('publicado', 'em_analise')) as comments_count,
          exists (
            select 1 from public.food_post_favorites f
            where f.post_id = p.id and f.user_id = v_uid
          ) as favorited,
          (select rr.reaction_type from public.food_post_reactions rr
             where rr.post_id = p.id and rr.user_id = v_uid
             limit 1) as my_reaction
        from unnest(v_post) as p(id)
        left join (
          select post_id, jsonb_object_agg(reaction_type, n) as counts
          from (
            select post_id, reaction_type, count(*)::int as n
            from public.food_post_reactions
            group by post_id, reaction_type
          ) rc
          group by post_id
        ) r on r.post_id = p.id
      ) s
    )
  );
end;
$$;

-- ============================================================
-- 2) Edição de comentário — guard de propriedade no servidor
-- ============================================================
create or replace function public.food_comment_update(
  p_comment_id uuid,
  p_content text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_uid uuid := auth.uid();
  v_content text := coalesce(btrim(p_content), '');
  v_owner uuid;
  v_updated_at timestamptz;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;

  select user_id into v_owner from public.food_post_comments
  where id = p_comment_id and not is_deleted and status = 'publicado';
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Comentário não encontrado.');
  end if;

  if v_owner <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o autor pode editar o comentário.');
  end if;

  if v_content = '' or char_length(v_content) > 2000 then
    return jsonb_build_object('ok', false, 'error', 'Comentário deve ter entre 1 e 2000 caracteres.');
  end if;

  update public.food_post_comments
  set content = v_content
  where id = p_comment_id and user_id = v_uid
  returning updated_at into v_updated_at;

  return jsonb_build_object('ok', true, 'updated_at', v_updated_at);
end;
$$;

-- ============================================================
-- 3) Notificações — RPC SECURITY DEFINER + triggers F4
--    (public.notifications: user_id, actor_id, type, title, message, link,
--     read, source_id, reason; uq_notifications_reason_source(reason, source_id);
--     policy de INSERT bloqueia cliente com source_id/reason — emissão só aqui)
-- ============================================================
create or replace function public.food_notify_once(
  p_user_id uuid,
  p_actor_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_link text,
  p_source_id text,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path to 'public'
as $$
begin
  if p_user_id is null or p_user_id = p_actor_id then
    return; -- nunca notificar o próprio autor sobre a própria ação
  end if;

  -- Anti-duplicata: uq_notifications_reason_source(reason, source_id).
  begin
    insert into public.notifications
      (user_id, actor_id, type, title, message, link, source_id, reason)
    values
      (p_user_id, p_actor_id, p_type, p_title, p_message, p_link, p_source_id, p_reason);
  exception
    when unique_violation then
      null; -- já notificado: silencioso
  end;
end;
$$;

-- 3.a) Reação → notifica o autor do post (dedupe por post+reação por ator)
create or replace function public.food_trg_react_notify()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_author uuid;
  v_emoji text;
begin
  select author_id into v_author from public.food_posts where id = new.post_id;
  if v_author is null or v_author = new.user_id then
    return new;
  end if;

  v_emoji := case new.reaction_type
    when 'carne' then '🥩'
    when 'vegetais' then '🥦'
    when 'frutas' then '🍓'
    when 'abacate' then '🥑'
    else '👍'
  end;

  perform public.food_notify_once(
    v_author,
    new.user_id,
    'food_reaction',
    'Nova reação no seu prato',
    'Alguém reagiu ' || v_emoji || ' à sua publicação no Food Sport.',
    '/food-sport?post=' || new.post_id::text,
    'food:reaction:' || new.post_id::text || ':' || new.reaction_type || ':' || new.user_id::text,
    'food_sport_react'
  );
  return new;
end;
$$;

drop trigger if exists food_post_reactions_notify on public.food_post_reactions;
create trigger food_post_reactions_notify
after insert on public.food_post_reactions
for each row execute function public.food_trg_react_notify();

-- 3.b) Comentário → notifica o autor do post
create or replace function public.food_trg_comment_notify()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_author uuid;
begin
  select author_id into v_author from public.food_posts where id = new.post_id;
  if v_author is null or v_author = new.user_id then
    return new;
  end if;

  perform public.food_notify_once(
    v_author,
    new.user_id,
    'food_comment',
    'Novo comentário no seu prato',
    'Alguém comentou na sua publicação no Food Sport.',
    '/food-sport?post=' || new.post_id::text,
    'food:comment:' || new.post_id::text || ':' || new.id::text,
    'food_sport_comment'
  );
  return new;
end;
$$;

drop trigger if exists food_post_comments_notify on public.food_post_comments;
create trigger food_post_comments_notify
after insert on public.food_post_comments
for each row execute function public.food_trg_comment_notify();

-- ============================================================
-- 4) Índices de suporte à leitura agregada (aditivos)
-- ============================================================
create index if not exists idx_food_post_reactions_post_type
  on public.food_post_reactions (post_id, reaction_type);
create index if not exists idx_food_post_comments_post_active
  on public.food_post_comments (post_id) where not is_deleted;

-- ============================================================
-- 5) Regrant (grants caem após migrations — padrão do projeto)
-- ============================================================
grant execute on function public.food_post_stats(uuid[])
  to authenticated, service_role;
grant execute on function public.food_comment_update(uuid, text)
  to authenticated, service_role;
grant execute on function public.food_notify_once(uuid, uuid, text, text, text, text, text, text)
  to service_role;
grant execute on function public.food_trg_react_notify()
  to service_role;
grant execute on function public.food_trg_comment_notify()
  to service_role;
grant execute on function public.food_post_react(uuid, text) to authenticated, service_role;
grant execute on function public.food_post_unreact(uuid) to authenticated, service_role;
grant execute on function public.food_comment_create(uuid, text, uuid) to authenticated, service_role;
grant execute on function public.food_comment_delete(uuid) to authenticated, service_role;
grant execute on function public.food_favorite_toggle(uuid) to authenticated, service_role;

notify pgrst, 'reload schema';
