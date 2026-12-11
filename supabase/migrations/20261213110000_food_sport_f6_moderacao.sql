-- GOPLAY FOOD SPORT — F6: MODERAÇÃO, SEGURANÇA E QUALIDADE DO CONTEÚDO
-- 1) food_reports: denúncias de post / comentário / editorial com motivo da
--    lista oficial, descrição opcional, status de análise e anti-duplicidade
--    (uma denúncia ativa por usuário para o mesmo conteúdo).
-- 2) food_moderation_log: histórico PERMANENTE das decisões (admin, justificativa,
--    ação, data) — nunca deletado (retention para investigação).
-- 3) RPCs SECURITY DEFINER: food_report_create (valida auth/conteúdo/motivo e
--    anti-duplicidade), food_report_decide (decisões admin + log + notificação
--    ao autor via food_notify_once, sem revelar quem denunciou) e
--    food_report_link_content (busca o conteúdo vinculado para o painel admin).
-- 4) RLS: usuário comum NÃO lê denúncias de terceiros (nem as próprias — o
--    histórico da denúncia é comunicação da moderação); log só admin.
-- Segue padrões F4/F5: food_notify_once (dedupe por source_id), SECURITY DEFINER
-- com search_path fixo, EXECUTE para authenticated, sem coluna de contador.

create table if not exists public.food_reports (
  id uuid primary key default gen_random_uuid(),
  content_id uuid not null,
  content_type text not null
    check (content_type in ('post','comment','editorial')),
  reason text not null
    check (reason in (
      'spam_publicidade',
      'assedio_ofensas',
      'informacoes_enganosas',
      'falsas_credenciais',
      'risco_saude',
      'outros'
    )),
  description text
    check (description is null or char_length(description) <= 1000),
  reporter_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pendente'
    check (status in ('pendente','em_analise','resolvida','descartada')),
  created_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by uuid references public.profiles(id) on delete set null
);

create index if not exists idx_food_reports_open
  on public.food_reports (status, created_at desc);
create index if not exists idx_food_reports_content
  on public.food_reports (content_type, content_id);
-- Anti-duplicidade: uma única denúncia NÃO resolvida por usuário/conteúdo.
create unique index if not exists uq_food_reports_active_per_user
  on public.food_reports (reporter_id, content_type, content_id)
  where status in ('pendente','em_analise');

-- Histórico de moderação: append-only (sem UPDATE/DELETE para ninguém).
create table if not exists public.food_moderation_log (
  id uuid primary key default gen_random_uuid(),
  report_id uuid references public.food_reports(id) on delete set null,
  admin_id uuid not null references public.profiles(id) on delete cascade,
  content_id uuid not null,
  content_type text not null
    check (content_type in ('post','comment','editorial')),
  action text not null
    check (action in ('aprovar','ocultar','remover','restaurar','descartar')),
  justification text not null
    check (char_length(justification) between 3 and 1000),
  created_at timestamptz not null default now()
);

create index if not exists idx_food_moderation_log_content
  on public.food_moderation_log (content_type, content_id, created_at desc);
create index if not exists idx_food_moderation_log_recent
  on public.food_moderation_log (created_at desc);

alter table public.food_reports enable row level security;
alter table public.food_moderation_log enable row level security;

-- Denúncias: nenhum SELECT público (nem para o próprio denunciante).
drop policy if exists food_reports_insert_own on public.food_reports;
create policy food_reports_insert_own on public.food_reports
  for insert to authenticated
  with check (auth.uid() = reporter_id);

drop policy if exists food_reports_select_admin on public.food_reports;
create policy food_reports_select_admin on public.food_reports
  for select to authenticated
  using (public.is_current_user_admin());

drop policy if exists food_reports_update_admin on public.food_reports;
create policy food_reports_update_admin on public.food_reports
  for update to authenticated
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

-- Log: leitura exclusiva de admin; append-only (sem policies de update/delete).
drop policy if exists food_moderation_log_select_admin on public.food_moderation_log;
create policy food_moderation_log_select_admin on public.food_moderation_log
  for select to authenticated
  using (public.is_current_user_admin());

grant select, insert on public.food_reports to authenticated;
grant select on public.food_moderation_log to authenticated;
grant update (status, resolved_at, resolved_by) on public.food_reports to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: criar denúncia (valida auth, conteúdo publicado/existente e motivo;
-- anti-duplicidade devolve erro amigável em vez de estourar o unique index).
-- ---------------------------------------------------------------------------
create or replace function public.food_report_create(
  p_content_id uuid,
  p_content_type text,
  p_reason text,
  p_description text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_user uuid := auth.uid();
  v_exists boolean;
  v_desc text := nullif(trim(coalesce(p_description, '')), '');
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para denunciar.');
  end if;

  if p_content_type not in ('post','comment','editorial') then
    return jsonb_build_object('ok', false, 'error', 'Tipo de conteúdo inválido.');
  end if;

  if p_reason not in (
    'spam_publicidade','assedio_ofensas','informacoes_enganosas',
    'falsas_credenciais','risco_saude','outros'
  ) then
    return jsonb_build_object('ok', false, 'error', 'Motivo de denúncia inválido.');
  end if;

  if v_desc is not null and char_length(v_desc) > 1000 then
    return jsonb_build_object('ok', false, 'error',
      'A descrição deve ter até 1000 caracteres.');
  end if;

  -- Conteúdo precisa existir e estar publicado (não se denuncia o oculto).
  if p_content_type = 'post' then
    select exists (
      select 1 from public.food_posts fp
      where fp.id = p_content_id
        and fp.status = 'publicado' and not fp.is_deleted
    ) into v_exists;
  elsif p_content_type = 'comment' then
    select exists (
      select 1 from public.food_post_comments fc
      where fc.id = p_content_id
        and fc.status = 'publicado' and not fc.is_deleted
    ) into v_exists;
  else
    select exists (
      select 1 from public.news_articles na
      where na.id = p_content_id and na.status = 'published'
    ) into v_exists;
  end if;

  if not v_exists then
    return jsonb_build_object('ok', false, 'error',
      'Conteúdo não encontrado ou não está mais publicado.');
  end if;

  if exists (
    select 1 from public.food_reports fr
    where fr.reporter_id = v_user
      and fr.content_type = p_content_type
      and fr.content_id = p_content_id
      and fr.status in ('pendente','em_analise')
  ) then
    return jsonb_build_object('ok', false, 'error',
      'Você já denunciou este conteúdo. A moderação vai analisar.');
  end if;

  insert into public.food_reports
    (content_id, content_type, reason, description, reporter_id)
  values (p_content_id, p_content_type, p_reason, v_desc, v_user);

  return jsonb_build_object('ok', true);
end;
$fn$;

-- ---------------------------------------------------------------------------
-- RPC: decisão de moderação (admin) — registra log PERMANENTE, aplica a ação
-- ao conteúdo e notifica o autor (food_notify_once, sem revelar denunciante).
-- Ações: aprovar (permanência/restaurar), ocultar (temporário), remover,
-- descartar (denúncia sem procedência). 'restaurar' é alias de 'aprovar'.
-- ---------------------------------------------------------------------------
create or replace function public.food_report_decide(
  p_report_id uuid,
  p_action text,
  p_justification text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_admin uuid := auth.uid();
  v_report public.food_reports;
  v_action text;
  v_justification text;
  v_author uuid := null;
  v_title text;
  v_msg text;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito à moderação.');
  end if;

  select * into v_report from public.food_reports
  where id = p_report_id and status in ('pendente','em_analise');

  if v_report.id is null then
    return jsonb_build_object('ok', false, 'error',
      'Denúncia não encontrada ou já decidida.');
  end if;

  if p_action not in ('aprovar','ocultar','remover','descartar','restaurar') then
    return jsonb_build_object('ok', false, 'error', 'Ação inválida.');
  end if;

  v_justification := nullif(trim(coalesce(p_justification, '')), '');
  if v_justification is null or char_length(v_justification) < 3 then
    return jsonb_build_object('ok', false, 'error',
      'Justificativa obrigatória (mín. 3 caracteres).');
  end if;

  -- Resolve a ação (restaurar = aprovar = volta ao publicado).
  if p_action in ('aprovar','restaurar') then
    v_action := 'aprovar';
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'publicado' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'publicado'
      where id = v_report.content_id;
    end if;
    v_title := 'Conteúdo aprovado na Food Sport';
    v_msg := 'Após análise da moderação, seu conteúdo permanece publicado na Food Sport.';
  elsif p_action = 'ocultar' then
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'em_analise' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'em_analise'
      where id = v_report.content_id;
    end if;
    v_title := 'Conteúdo ocultado na Food Sport';
    v_msg := 'Seu conteúdo foi ocultado temporariamente durante análise da moderação.';
  elsif p_action = 'remover' then
    if v_report.content_type = 'post' then
      update public.food_posts set status = 'removido' where id = v_report.content_id;
    elsif v_report.content_type = 'comment' then
      update public.food_post_comments set status = 'removido'
      where id = v_report.content_id;
    end if;
    v_title := 'Conteúdo removido na Food Sport';
    v_msg := 'Sua publicação foi removida após análise da moderação da Food Sport.';
  else
    v_action := 'descartar';
    v_title := null;
  end if;

  update public.food_reports
  set status = case when p_action = 'descartar' then 'descartada' else 'resolvida' end,
      resolved_at = now(),
      resolved_by = v_admin
  where id = v_report.id;

  -- Histórico PERMANENTE (append-only, retenção para investigação).
  insert into public.food_moderation_log
    (report_id, admin_id, content_id, content_type, action, justification)
  values
    (v_report.id, v_admin, v_report.content_id, v_report.content_type,
     v_action, v_justification);

  -- Notifica o autor pela fila única do Goplay (nunca revela o denunciante).
  -- Editorial não tem autor no app (fonte externa) — sem notificação.
  if v_title is not null and v_report.content_type in ('post','comment') then
    if v_report.content_type = 'post' then
      select author_id into v_author from public.food_posts
      where id = v_report.content_id;
    else
      select author_id into v_author from public.food_post_comments
      where id = v_report.content_id;
    end if;

    if v_author is not null and v_author <> v_admin then
      perform public.food_notify_once(
        p_user_id := v_author,
        p_actor_id := v_admin,
        p_type := 'food_moderation',
        p_title := v_title,
        p_message := v_msg,
        p_link := '/food-sport',
        p_source_id := 'food_report_decision:' || v_report.id::text,
        p_reason := 'food_report_decision'
      );
    end if;
  end if;

  return jsonb_build_object('ok', true);
end;
$fn$;

-- ---------------------------------------------------------------------------
-- RPC: detalhe do conteúdo vinculado à denúncia (somente admin) — evita que o
-- painel precise de SELECT direto em linhas ocultas/removidas via RLS.
-- ---------------------------------------------------------------------------
create or replace function public.food_report_content(
  p_content_id uuid,
  p_content_type text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito à moderação.');
  end if;

  if p_content_type = 'post' then
    return jsonb_build_object('ok', true, 'content', (
      select jsonb_build_object(
        'id', fp.id, 'content', fp.content, 'status', fp.status,
        'sport', fp.sport, 'category', fp.category, 'created_at', fp.created_at,
        'author_id', fp.author_id, 'author_name', coalesce(pp.full_name, 'Usuário')
      )
      from public.food_posts fp
      left join public.profiles pp on pp.id = fp.author_id
      where fp.id = p_content_id
    ));
  elsif p_content_type = 'comment' then
    return jsonb_build_object('ok', true, 'content', (
      select jsonb_build_object(
        'id', fc.id, 'content', fc.content, 'status', fc.status,
        'created_at', fc.created_at,
        'author_id', fc.author_id, 'author_name', coalesce(pp.full_name, 'Usuário')
      )
      from public.food_post_comments fc
      left join public.profiles pp on pp.id = fc.author_id
      where fc.id = p_content_id
    ));
  else
    return jsonb_build_object('ok', true, 'content', (
      select jsonb_build_object(
        'id', na.id, 'content', coalesce(na.summary, na.title), 'status', na.status,
        'created_at', na.published_at,
        'author_id', null, 'author_name', coalesce(na.source_name, 'Fonte editorial')
      )
      from public.news_articles na
      where na.id = p_content_id
    ));
  end if;
end;
$fn$;

grant execute on function public.food_report_create(uuid, text, text, text)
  to authenticated;
grant execute on function public.food_report_decide(uuid, text, text)
  to authenticated;
grant execute on function public.food_report_content(uuid, text)
  to authenticated;

-- ---------------------------------------------------------------------------
-- RPC: lista de denúncias + histórico para o painel admin (JOIN com profiles
-- do denunciante; nunca expõe a identidade para usuário comum — só admin).
-- ---------------------------------------------------------------------------
create or replace function public.food_reports_admin_list()
returns table (
  id uuid,
  content_id uuid,
  content_type text,
  reason text,
  description text,
  status text,
  created_at timestamptz,
  resolved_at timestamptz,
  reporter_name text,
  action text,
  justification text
)
language sql
security definer
set search_path to 'public'
stable
as $fn$
  select
    fr.id,
    fr.content_id,
    fr.content_type,
    fr.reason,
    fr.description,
    fr.status,
    fr.created_at,
    fr.resolved_at,
    coalesce(pp.full_name, 'Usuário') as reporter_name,
    ml.action,
    ml.justification
  from public.food_reports fr
  left join public.profiles pp on pp.id = fr.reporter_id
  left join lateral (
    select fml.action, fml.justification
    from public.food_moderation_log fml
    where fml.report_id = fr.id
    order by fml.created_at desc
    limit 1
  ) ml on true
  where public.is_current_user_admin()
  order by
    case when fr.status in ('pendente','em_analise') then 0 else 1 end,
    fr.created_at desc
  limit 300;
$fn$;

grant execute on function public.food_reports_admin_list() to authenticated;

-- ---------------------------------------------------------------------------
-- F6.5 — PROTEÇÃO DE CONTEÚDO NUTRICIONAL PERIGOSO (revisão HUMANA):
-- flags a denúncia para revisão manual — NUNCA remove/oculta automaticamente,
-- não classifica opinião como perigosa e preserva conteúdo científico legítimo.
-- Padrões objetivos (promessa garantida, medicamento/substância sem orientação,
-- alegação terapêutica) — não palavras neutras como "suplemento"/"emagrecer".
-- ---------------------------------------------------------------------------
create or replace function public.food_report_dangerous_content(
  p_content_id uuid,
  p_content_type text
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $fn$
declare
  v_user uuid := auth.uid();
  v_text text;
  v_patterns text[] := array[
    '(emagre[cç]a|perca|sec[aã])\s+[0-9]+\s*(kg|quilos?).*(garantid[oa]|sem\s+esfor[cç]o|de\s+vez)',
    '(garantid[oa]).*(emagrec|secar|perder\s+(peso|barriga))',
    '(ozempic|mounjaro|sibutramina|anfebutamona|clenbuterol|dinitrofenol|dnp)\b',
    '(anabolizante|esteroide|horm[oô]nio)\s+(sem\s+(receita|orienta[cç][aã]o)|caseiro|por\s+conta)',
    '(cura|trata|reverte)\s+(d[oã]es)?\s*(diabetes|c[aâ]ncer|hipertens[aã]o|obesidade)',
    'ch[aá]\s+detox.*limpa\s+o?\s*organismo'
  ];
  v_hits int := 0;
begin
  if v_user is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para denunciar.');
  end if;
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito.');
  end if;

  if p_content_type = 'post' then
    select fp.content into v_text from public.food_posts fp
    where fp.id = p_content_id and fp.status = 'publicado';
  elsif p_content_type = 'comment' then
    select fc.content into v_text from public.food_post_comments fc
    where fc.id = p_content_id and fc.status = 'publicado';
  else
    select coalesce(na.summary, '') || ' ' || na.title into v_text
    from public.news_articles na
    where na.id = p_content_id and na.status = 'published';
  end if;

  if v_text is null then
    return jsonb_build_object('ok', false, 'error', 'Conteúdo não encontrado.');
  end if;

  select count(*) into v_hits
  from unnest(v_patterns) as pat
  where v_text ~* pat;

  return jsonb_build_object('ok', true, 'dangerous', v_hits > 0, 'hits', v_hits);
end;
$fn$;

grant execute on function public.food_report_dangerous_content(uuid, text)
  to authenticated;

notify pgrst, 'reload schema';
