-- ============================================================================
-- FASE C1 — CENTRAL DE OPORTUNIDADES — fundação real
-- Idempotente no padrão da 20261204130000 (organizer_profiles).
-- Não altera nenhuma tabela/fluxo existente.
-- ============================================================================
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- Enums
-- ---------------------------------------------------------------------------
do $$ begin
  create type public.opportunity_type as enum (
    'peneira', 'bolsa_esportiva', 'recrutamento_atletas', 'vaga_profissional',
    'patrocinio', 'projeto_esportivo', 'outra'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.opportunity_level as enum (
    'profissional', 'semiprofissional', 'amador', 'recreativo',
    'escolar', 'universitario'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.opportunity_status as enum (
    'rascunho', 'aguardando_verificacao', 'em_analise', 'verificada',
    'publicada', 'rejeitada', 'expirada', 'suspensa'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.opportunity_action as enum (
    'enviada_verificacao', 'iniciada_analise', 'verificada', 'publicada',
    'rejeitada', 'solicitada_correcao', 'suspensa', 'reativada',
    'atualizada', 'expirada', 'corrigida'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.application_status as enum (
    'rascunho', 'enviada', 'em_analise', 'aprovada', 'reprovada', 'cancelada'
  );
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------------
-- Tabela de oportunidades
-- ---------------------------------------------------------------------------
create table if not exists public.sport_opportunities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  opportunity_type public.opportunity_type not null
    default 'outra',
  opportunity_type_other text,
  sport text not null,
  category text,
  age_min int,
  age_max int check (age_min is null or age_min >= 0),
  check (age_max is null or age_min is null or age_max >= age_min),
  gender text check (gender in ('masculino','feminino','misto','outro') or gender is null),
  level public.opportunity_level not null default 'amador',
  country text default 'Brasil',
  state text,
  city text,
  organization_name text not null,
  organizer_profile_id uuid references public.organizer_profiles(id) on delete set null,
  requirements text,
  application_deadline date,
  application_url text,
  application_instructions text,
  image_urls text[] default '{}'::text[],
  document_urls text[] default '{}'::text[],
  submitted_by uuid not null references public.profiles(id) on delete cascade,
  source text,
  legitimacy_evidence text not null,
  status public.opportunity_status not null default 'rascunho',
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  review_justification text,
  correction_requested text,
  expires_at date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_sport_opportunities_status
  on public.sport_opportunities (status);
create index if not exists idx_sport_opportunities_sport
  on public.sport_opportunities (sport);
create index if not exists idx_sport_opportunities_submitted_by
  on public.sport_opportunities (submitted_by);
create index if not exists idx_sport_opportunities_deadline
  on public.sport_opportunities (application_deadline);

-- ---------------------------------------------------------------------------
-- Histórico de decisões (imutável para o usuário)
-- ---------------------------------------------------------------------------
create table if not exists public.opportunity_decision_history (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.sport_opportunities(id) on delete cascade,
  action public.opportunity_action not null,
  previous_status public.opportunity_status,
  new_status public.opportunity_status,
  admin_id uuid references public.profiles(id) on delete set null,
  actor_id uuid references public.profiles(id) on delete set null,
  justification text,
  created_at timestamptz not null default now()
);

create index if not exists idx_opportunity_history_opp
  on public.opportunity_decision_history (opportunity_id, created_at);

-- ---------------------------------------------------------------------------
-- Candidaturas (fase futura C3 — fundação apenas, dados pessoais protegidos)
-- ---------------------------------------------------------------------------
create table if not exists public.opportunity_applications (
  id uuid primary key default gen_random_uuid(),
  opportunity_id uuid not null references public.sport_opportunities(id) on delete cascade,
  applicant_id uuid not null references public.profiles(id) on delete cascade,
  status public.application_status not null default 'rascunho',
  message text,
  -- Dados pessoais NUNCA públicos (LGPD):
  contact_phone text,
  contact_email text,
  document_urls text[] default '{}'::text[],
  -- Integração futura com o Passaporte Esportivo — consentimento explícito:
  passport_share_consent boolean not null default false,
  passport_share_consent_at timestamptz,
  guardian_consent boolean not null default false,
  guardian_name text,
  guardian_contact text,
  minor boolean not null default false,
  reviewed_by uuid references public.profiles(id) on delete set null,
  reviewed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (opportunity_id, applicant_id)
);

create index if not exists idx_opportunity_applications_opp
  on public.opportunity_applications (opportunity_id);
create index if not exists idx_opportunity_applications_applicant
  on public.opportunity_applications (applicant_id);

-- ---------------------------------------------------------------------------
-- updated_at
-- ---------------------------------------------------------------------------
create or replace function public.sport_opportunities_touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

drop trigger if exists trg_sport_opportunities_touch on public.sport_opportunities;
create trigger trg_sport_opportunities_touch
  before update on public.sport_opportunities
  for each row execute function public.sport_opportunities_touch_updated_at();

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table public.sport_opportunities enable row level security;
alter table public.opportunity_decision_history enable row level security;
alter table public.opportunity_applications enable row level security;

-- Oportunidades: qualquer um lê APENAS publicadas e não expiradas;
-- o dono lê os próprios envios (qualquer estado); admin lê tudo.
drop policy if exists "sport_opportunities_select" on public.sport_opportunities;
create policy "sport_opportunities_select"
  on public.sport_opportunities for select
  using (
    (status = 'publicada'
      and (expires_at is null or expires_at >= current_date))
    or submitted_by = auth.uid()
    or public.is_current_user_admin()
  );

drop policy if exists "sport_opportunities_insert" on public.sport_opportunities;
create policy "sport_opportunities_insert"
  on public.sport_opportunities for insert
  with check (submitted_by = auth.uid());

drop policy if exists "sport_opportunities_update" on public.sport_opportunities;
create policy "sport_opportunities_update"
  on public.sport_opportunities for update
  using (
    submitted_by = auth.uid()
    or public.is_current_user_admin()
  )
  with check (
    (submitted_by = auth.uid() and status in ('rascunho','rejeitada') )
    or public.is_current_user_admin()
  );

drop policy if exists "sport_opportunities_delete" on public.sport_opportunities;
create policy "sport_opportunities_delete"
  on public.sport_opportunities for delete
  using (submitted_by = auth.uid() and status = 'rascunho');

-- Histórico: leitura admin-only (imutável pelo usuário — sem INSERT/UPDATE/DELETE por RLS para não-admins)
drop policy if exists "opportunity_history_select" on public.opportunity_decision_history;
create policy "opportunity_history_select"
  on public.opportunity_decision_history for select
  using (public.is_current_user_admin());

-- Candidaturas: o candidato vê as próprias; admin vê todas; remetente vê quem se candidatou à sua oportunidade (sem dados de contato — colunas são nulladas na leitura pública? Não — RLS libera a linha; contato protegido por view/rpc futura)
drop policy if exists "opportunity_applications_select" on public.opportunity_applications;
create policy "opportunity_applications_select"
  on public.opportunity_applications for select
  using (
    applicant_id = auth.uid()
    or public.is_current_user_admin()
  );

drop policy if exists "opportunity_applications_insert" on public.opportunity_applications;
create policy "opportunity_applications_insert"
  on public.opportunity_applications for insert
  with check (applicant_id = auth.uid() and passport_share_consent in (true, false));

drop policy if exists "opportunity_applications_update" on public.opportunity_applications;
create policy "opportunity_applications_update"
  on public.opportunity_applications for update
  using (applicant_id = auth.uid() or public.is_current_user_admin())
  with check (applicant_id = auth.uid() or public.is_current_user_admin());

-- GRANTs (convenção do projeto — reemitidos após migrations)
grant select, insert, update, delete on public.sport_opportunities to authenticated;
grant select on public.opportunity_decision_history to authenticated;
grant select, insert, update on public.opportunity_applications to authenticated;
grant usage on all sequences in schema public to authenticated;
grant all on public.sport_opportunities to service_role;
grant all on public.opportunity_decision_history to service_role;
grant all on public.opportunity_applications to service_role;

-- ---------------------------------------------------------------------------
-- RPCs — SECURITY DEFINER, padrão da Fase 1 (organizer_submit_for_validation)
-- ---------------------------------------------------------------------------

-- Enviar para verificação (autor: dono do rascunho/rejeitada).
-- Validações mínimas NO SERVIDOR — publicação nunca automática.
create or replace function public.opportunity_submit_for_validation(
  p_opportunity_id uuid,
  p_justification text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_opp public.sport_opportunities;
  v_new_status public.opportunity_status;
begin
  if auth.uid() is null then
    return jsonb_build_object('ok', false, 'error', 'Autenticação necessária.');
  end if;

  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then
    return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.');
  end if;
  if v_opp.submitted_by <> auth.uid() then
    return jsonb_build_object('ok', false, 'error', 'Somente o remetente pode enviar a oportunidade para verificação.');
  end if;
  if v_opp.status not in ('rascunho','rejeitada') then
    return jsonb_build_object('ok', false, 'error', 'Estado atual não permite envio para verificação.');
  end if;

  -- Informações mínimas + evidências de legitimidade obrigatórias
  if coalesce(trim(v_opp.title), '') = '' or coalesce(trim(v_opp.description), '') = ''
     or v_opp.organization_name is null or trim(v_opp.organization_name) = ''
     or coalesce(trim(v_opp.legitimacy_evidence), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Preencha título, descrição, organização responsável e evidências de legitimidade antes de enviar.');
  end if;

  if v_opp.opportunity_type = 'outra' and (v_opp.opportunity_type_other is null or trim(v_opp.opportunity_type_other) = '') then
    return jsonb_build_object('ok', false, 'error', 'Especifique a categoria "outra".');
  end if;

  v_new_status := 'aguardando_verificacao';

  update public.sport_opportunities
    set status = v_new_status,
        review_justification = null,
        correction_requested = null
    where id = v_opp.id;

  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, actor_id, justification)
  values
    (v_opp.id, 'enviada_verificacao', v_opp.status, v_new_status, auth.uid(), p_justification);

  return jsonb_build_object('ok', true, 'status', v_new_status);
end $$;

-- Iniciar análise (admin)
create or replace function public.opportunity_start_review(p_opportunity_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  if v_opp.status not in ('aguardando_verificacao','verificada','suspensa','rejeitada') then
    return jsonb_build_object('ok', false, 'error', 'Estado atual não permite iniciar análise.');
  end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'em_analise', reviewed_by = auth.uid(), reviewed_at = now()
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id, justification)
  values (v_opp.id, 'iniciada_analise', v_prev, 'em_analise', auth.uid(), null);
  return jsonb_build_object('ok', true, 'status', 'em_analise');
end $$;

-- Marcar como verificada (admin)
create or replace function public.opportunity_mark_verified(p_opportunity_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  if v_opp.status not in ('em_analise','aguardando_verificacao') then
    return jsonb_build_object('ok', false, 'error', 'Estado atual não permite marcar como verificada.');
  end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'verificada', reviewed_by = auth.uid(), reviewed_at = now()
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id)
  values (v_opp.id, 'verificada', v_prev, 'verificada', auth.uid());
  return jsonb_build_object('ok', true, 'status', 'verificada');
end $$;

-- Publicar (admin) — exige verificação prévia e informações mínimas
create or replace function public.opportunity_publish(p_opportunity_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  if v_opp.status not in ('verificada','em_analise','suspensa','expirada') then
    return jsonb_build_object('ok', false, 'error', 'Publique somente após verificação. Estado atual: ' || v_opp.status || '.');
  end if;
  if coalesce(trim(v_opp.title), '') = '' or coalesce(trim(v_opp.description), '') = ''
     or coalesce(trim(v_opp.legitimacy_evidence), '') = '' then
    return jsonb_build_object('ok', false, 'error', 'Publicação exige título, descrição e evidências suficientes.');
  end if;
  update public.sport_opportunities
    set status = 'publicada',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        review_justification = null,
        correction_requested = null
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id)
  values (v_opp.id, 'publicada', v_opp.status, 'publicada', auth.uid());
  return jsonb_build_object('ok', true, 'status', 'publicada');
end $$;

-- Rejeitar (admin) — justificativa OBRIGATÓRIA
create or replace function public.opportunity_reject(
  p_opportunity_id uuid,
  p_justification text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  if p_justification is null or trim(p_justification) = '' then
    return jsonb_build_object('ok', false, 'error', 'Justificativa obrigatória para rejeitar.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'rejeitada',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        review_justification = trim(p_justification)
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id, justification)
  values (v_opp.id, 'rejeitada', v_prev, 'rejeitada', auth.uid(), trim(p_justification));
  return jsonb_build_object('ok', true, 'status', 'rejeitada');
end $$;

-- Suspender (admin) — justificativa OBRIGATÓRIA
create or replace function public.opportunity_suspend(
  p_opportunity_id uuid,
  p_justification text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  if p_justification is null or trim(p_justification) = '' then
    return jsonb_build_object('ok', false, 'error', 'Justificativa obrigatória para suspender.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'suspensa',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        review_justification = trim(p_justification)
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id, justification)
  values (v_opp.id, 'suspensa', v_prev, 'suspensa', auth.uid(), trim(p_justification));
  return jsonb_build_object('ok', true, 'status', 'suspensa');
end $$;

-- Solicitar correção (admin) — justificativa OBRIGATÓRIA
create or replace function public.opportunity_request_correction(
  p_opportunity_id uuid,
  p_justification text
)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  if p_justification is null or trim(p_justification) = '' then
    return jsonb_build_object('ok', false, 'error', 'Justificativa obrigatória para solicitar correção.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'rascunho',
        reviewed_by = auth.uid(),
        reviewed_at = now(),
        correction_requested = trim(p_justification)
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id, justification)
  values (v_opp.id, 'solicitada_correcao', v_prev, 'rascunho', auth.uid(), trim(p_justification));
  return jsonb_build_object('ok', true, 'status', 'rascunho');
end $$;

-- Expirar (admin) — usado por painel e por job futuro
create or replace function public.opportunity_expire(p_opportunity_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev public.opportunity_status; v_opp public.sport_opportunities;
begin
  if not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  end if;
  select * into v_opp from public.sport_opportunities where id = p_opportunity_id;
  if v_opp.id is null then return jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.'); end if;
  v_prev := v_opp.status;
  update public.sport_opportunities
    set status = 'expirada',
        reviewed_by = auth.uid(),
        reviewed_at = now()
    where id = v_opp.id;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status, admin_id)
  values (v_opp.id, 'expirada', v_prev, 'expirada', auth.uid());
  return jsonb_build_object('ok', true, 'status', 'expirada');
end $$;

-- Expiração automática (idempotente): publica→expirada quando o prazo passou
create or replace function public.opportunity_auto_expire()
returns int language plpgsql security definer set search_path = public as $$
declare v_count int;
begin
  update public.sport_opportunities
    set status = 'expirada'
    where status = 'publicada'
      and application_deadline is not null
      and application_deadline < current_date;
  get diagnostics v_count = row_count;
  insert into public.opportunity_decision_history
    (opportunity_id, action, previous_status, new_status)
  select id, 'expirada'::public.opportunity_action, 'publicada'::public.opportunity_status, 'expirada'::public.opportunity_status
    from public.sport_opportunities
    where status = 'expirada' and application_deadline < current_date
      and id not in (
        select opportunity_id from public.opportunity_decision_history
        where action = 'expirada' and new_status = 'expirada'
      );
  return v_count;
end $$;

-- Indicadores reais do painel admin (zeros verdadeiros)
create or replace function public.opportunity_admin_stats()
returns jsonb language sql security definer set search_path = public as $$
  select jsonb_build_object(
    'rascunho', (select count(*) from public.sport_opportunities where status = 'rascunho'),
    'aguardando_verificacao', (select count(*) from public.sport_opportunities where status = 'aguardando_verificacao'),
    'em_analise', (select count(*) from public.sport_opportunities where status = 'em_analise'),
    'verificada', (select count(*) from public.sport_opportunities where status = 'verificada'),
    'publicada', (select count(*) from public.sport_opportunities where status = 'publicada'),
    'rejeitada', (select count(*) from public.sport_opportunities where status = 'rejeitada'),
    'expirada', (select count(*) from public.sport_opportunities where status = 'expirada'),
    'suspensa', (select count(*) from public.sport_opportunities where status = 'suspensa'),
    'total', (select count(*) from public.sport_opportunities)
  );
$$;

--grant execute on all functions in schema public to authenticated;
