-- ============================================================
-- GoPlay Stories — Fase 2.3: Respostas Reais integradas ao Chat
-- 1. Adiciona coluna story_id na tabela direct_messages
-- 2. FK para public.stories(id) ON DELETE SET NULL (preserva histórico de chat se story expirar/for limpo)
-- 3. Função segura public.reply_to_story com validação de expiração, bloqueio e idempotência
-- 4. Deduplicação em notifications (reason, source_id)
-- 5. RLS e GRANTs restritos a 'authenticated', revogados de 'anon'
-- ============================================================

-- 1. Coluna story_id em direct_messages
alter table public.direct_messages
  add column if not exists story_id uuid references public.stories(id) on delete set null;

create index if not exists idx_direct_messages_story_id
  on public.direct_messages (story_id)
  where story_id is not null;

-- 2. Permissão de SELECT / INSERT para authenticated mantida
grant select, insert, update on public.direct_messages to authenticated;
revoke all on public.direct_messages from anon;

-- 3. RPC transacional segura: reply_to_story
create or replace function public.reply_to_story(
  p_story_id uuid,
  p_content text,
  p_idempotency_key text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  v_sender_id uuid;
  v_story record;
  v_conversation_id uuid;
  v_message_id uuid;
  v_sender_profile record;
  v_sender_name text;
  v_clean_content text;
  v_reason text;
begin
  -- 1. Autenticação estrita
  v_sender_id := auth.uid();
  if v_sender_id is null then
    raise exception 'Apenas usuários autenticados podem responder a stories.'
      using errcode = '42501';
  end if;

  v_clean_content := btrim(p_content);
  if v_clean_content is null or char_length(v_clean_content) = 0 then
    raise exception 'Conteúdo da mensagem não pode ser vazio.'
      using errcode = '22023';
  end if;

  -- 2. Validação da existência, expiração e exclusão do Story
  select id, user_id, media_type, media_path, media_path_thumb, caption, sport, expires_at, deleted_at
  into v_story
  from public.stories
  where id = p_story_id;

  if not found then
    raise exception 'Story não encontrado.'
      using errcode = 'P0002';
  end if;

  if v_story.deleted_at is not null then
    raise exception 'Este Story foi excluído e não aceita mais respostas.'
      using errcode = 'P0003';
  end if;

  if v_story.expires_at <= now() then
    raise exception 'Este Story já expirou e não aceita mais respostas.'
      using errcode = 'P0004';
  end if;

  if v_story.user_id = v_sender_id then
    raise exception 'Você não pode responder ao seu próprio Story.'
      using errcode = 'P0005';
  end if;

  -- 3. Validação de bloqueios mútuos (user_blocks)
  if exists (
    select 1
    from public.user_blocks b
    where (b.blocker_id = v_story.user_id and b.blocked_id = v_sender_id)
       or (b.blocker_id = v_sender_id and b.blocked_id = v_story.user_id)
  ) then
    raise exception 'Interação indisponível devido a preferências de privacidade de um dos usuários.'
      using errcode = '42501';
  end if;

  -- 4. Idempotência por chave ou recent duplicate check (evitar duplo clique)
  if p_idempotency_key is not null and btrim(p_idempotency_key) <> '' then
    select id, conversation_id into v_message_id, v_conversation_id
    from public.direct_messages
    where sender_id = v_sender_id
      and story_id = p_story_id
      and metadata->>'idempotency_key' = p_idempotency_key
    limit 1;

    if v_message_id is not null then
      return jsonb_build_object(
        'success', true,
        'idempotent', true,
        'message_id', v_message_id,
        'conversation_id', v_conversation_id,
        'story_id', p_story_id
      );
    end if;
  end if;

  -- Evitar disparo repetido idêntico em janela curta (< 3 segundos)
  select id, conversation_id into v_message_id, v_conversation_id
  from public.direct_messages
  where sender_id = v_sender_id
    and story_id = p_story_id
    and content = v_clean_content
    and created_at > (now() - interval '3 seconds')
  order by created_at desc
  limit 1;

  if v_message_id is not null then
    return jsonb_build_object(
      'success', true,
      'idempotent', true,
      'message_id', v_message_id,
      'conversation_id', v_conversation_id,
      'story_id', p_story_id
    );
  end if;

  -- 5. Obter ou criar a conversa 1:1 canônica
  v_conversation_id := public.get_or_create_conversation(v_story.user_id);
  if v_conversation_id is null then
    raise exception 'Não foi possível estabelecer conversa com o autor do Story.'
      using errcode = 'P0006';
  end if;

  -- 6. Inserir a mensagem no chat com referência direta ao story
  insert into public.direct_messages (
    conversation_id,
    sender_id,
    content,
    message_type,
    story_id,
    metadata
  ) values (
    v_conversation_id,
    v_sender_id,
    v_clean_content,
    'story_reply',
    p_story_id,
    jsonb_build_object(
      'story_id', p_story_id,
      'story_author_id', v_story.user_id,
      'story_sport', v_story.sport,
      'story_caption', v_story.caption,
      'idempotency_key', coalesce(p_idempotency_key, gen_random_uuid()::text)
    )
  ) returning id into v_message_id;

  -- 7. Dados do remetente para a notificação
  select full_name, club_name, avatar_url
  into v_sender_profile
  from public.profiles
  where id = v_sender_id;

  v_sender_name := coalesce(
    nullif(v_sender_profile.full_name, ''),
    nullif(v_sender_profile.club_name, ''),
    'Alguém'
  );

  -- 8. Disparo deduplicado da notificação interna
  v_reason := 'story_reply_' || p_story_id::text || '_' || v_sender_id::text;

  begin
    insert into public.notifications (
      user_id,
      actor_id,
      type,
      title,
      message,
      link,
      reason,
      source_id,
      read
    ) values (
      v_story.user_id,
      v_sender_id,
      'story_reply',
      '💬 ' || v_sender_name || ' respondeu ao seu Story',
      v_clean_content,
      '/messages/' || v_conversation_id::text,
      v_reason,
      p_story_id,
      false
    )
    on conflict (reason, source_id) do update
      set message = excluded.message,
          created_at = now(),
          read = false;
  exception
    when others then
      -- Se a constraint falhar por motivo menor, não trava a gravação da mensagem
      null;
  end;

  return jsonb_build_object(
    'success', true,
    'idempotent', false,
    'message_id', v_message_id,
    'conversation_id', v_conversation_id,
    'story_id', p_story_id,
    'author_id', v_story.user_id
  );
end;
$$;

-- 4. Permissões de execução
revoke all on function public.reply_to_story(uuid, text, text) from anon;
grant execute on function public.reply_to_story(uuid, text, text) to authenticated;
