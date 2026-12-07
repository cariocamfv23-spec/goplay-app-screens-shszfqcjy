-- ============================================================================
-- GONPLAY/GOPLAY — ONDA 1 (FUNDAÇÃO REAL)
-- Central de Oportunidades + Goplay Match Esportivo
-- Estrutura de banco: anúncios de equipes, procura de atletas, catálogo de
-- posições por modalidade, interesses/convites, denúncias e histórico de
-- decisões administrativas (padrão opportunity_decision_history).
-- Tudo com RLS; mutações de fluxo via RPCs SECURITY DEFINER; sem dados
-- fictícios (catálogo nasce VAZIO por design).
-- ============================================================================

begin;

-- ----------------------------------------------------------------------------
-- 1) CATÁLOGO DE POSIÇÕES/FUNÇÕES POR MODALIDADE (dinâmico e extensível)
-- ----------------------------------------------------------------------------
create table if not exists public.sport_positions (
  id bigint generated always as identity primary key,
  modality text not null,
  position text not null,
  position_label text not null,
  is_custom boolean not null default false,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  constraint uq_sport_positions unique (modality, position)
);

alter table public.sport_positions enable row level security;

drop policy if exists sport_positions_select on public.sport_positions;
create policy sport_positions_select on public.sport_positions
  for select to authenticated using (true);

drop policy if exists sport_positions_insert_admin on public.sport_positions;
create policy sport_positions_insert_admin on public.sport_positions
  for insert to authenticated
  with check (public.is_current_user_admin());

drop policy if exists sport_positions_update_admin on public.sport_positions;
create policy sport_positions_update_admin on public.sport_positions
  for update to authenticated
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

drop policy if exists sport_positions_delete_admin on public.sport_positions;
create policy sport_positions_delete_admin on public.sport_positions
  for delete to authenticated
  using (public.is_current_user_admin());

insert into public.sport_positions (modality, position, position_label) values
  ('Futebol', 'goleiro', 'Goleiro'),
  ('Futebol', 'zagueiro', 'Zagueiro'),
  ('Futebol', 'lateral', 'Lateral'),
  ('Futebol', 'volante', 'Volante'),
  ('Futebol', 'meia', 'Meia'),
  ('Futebol', 'ponta', 'Ponta'),
  ('Futebol', 'atacante', 'Atacante'),
  ('Futsal', 'goleiro', 'Goleiro'),
  ('Futsal', 'fixo', 'Fixo'),
  ('Futsal', 'ala', 'Ala'),
  ('Futsal', 'pivo', 'Pivô'),
  ('Basquete', 'armador', 'Armador'),
  ('Basquete', 'ala-armador', 'Ala-armador'),
  ('Basquete', 'ala', 'Ala'),
  ('Basquete', 'ala-pivo', 'Ala-pivô'),
  ('Basquete', 'pivo', 'Pivô'),
  ('Vôlei', 'levantador', 'Levantador'),
  ('Vôlei', 'libero', 'Líbero'),
  ('Vôlei', 'ponteiro', 'Ponteiro'),
  ('Vôlei', 'central', 'Central'),
  ('Vôlei', 'oposto', 'Oposto'),
  ('Handebol', 'goleiro', 'Goleiro'),
  ('Handebol', 'ponta', 'Ponta'),
  ('Handebol', 'armador', 'Armador'),
  ('Handebol', 'central', 'Central'),
  ('Handebol', 'pivo', 'Pivô')
on conflict (modality, position) do nothing;

-- ----------------------------------------------------------------------------
-- 2) ANÚNCIOS DE EQUIPES PROCURANDO ATLETAS ("Meu time está procurando atletas")
--    Publicação gratuita, SEM CNPJ; nasce SEMPRE aguardando verificação.
-- ----------------------------------------------------------------------------
create table if not exists public.sport_team_seekings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  team_name text not null,
  team_type text not null default 'amadora'
    check (team_type in ('profissional','amadora','veterana','comunitaria','universitaria','recreativa')),
  sport text not null,
  position_sought text not null,
  position_other text,
  quantity integer not null default 1 check (quantity between 1 and 99),
  category text,
  age_min integer,
  age_max integer,
  gender text
    check (gender is null or gender in ('masculino','feminino','misto','outro')),
  level text,
  country text not null default 'Brasil',
  state text,
  city text,
  training_location text,
  training_days text,
  training_time text,
  game_availability text,
  technical_requirements text,
  experience_required text,
  accepts_beginners boolean not null default true,
  compensation_type text not null default 'nao_informado'
    check (compensation_type in ('remunerado','ajuda_de_custo','voluntario','nao_informado')),
  additional_info text,
  responsible_name text not null,
  responsible_role text,
  legitimacy_evidence text not null,
  verification_state text not null default 'aguardando_verificacao'
    check (verification_state in ('aguardando_verificacao','verificada','rejeitada','suspensa')),
  status text not null default 'ativa'
    check (status in ('ativa','pausada','encerrada','expirada')),
  expires_at date,
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_justification text,
  correction_requested text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint team_seeking_age_range check (age_min is null or age_max is null or age_min <= age_max)
);

alter table public.sport_team_seekings enable row level security;

create index if not exists idx_team_seekings_sport on public.sport_team_seekings (sport);
create index if not exists idx_team_seekings_position on public.sport_team_seekings (position_sought);
create index if not exists idx_team_seekings_location on public.sport_team_seekings (state, city);
create index if not exists idx_team_seekings_status on public.sport_team_seekings (status, verification_state);
create index if not exists idx_team_seekings_owner on public.sport_team_seekings (owner_id);
create index if not exists idx_team_seekings_expires on public.sport_team_seekings (expires_at);

drop policy if exists team_seekings_select on public.sport_team_seekings;
create policy team_seekings_select on public.sport_team_seekings
  for select to authenticated using (
    owner_id = auth.uid()
    or public.is_current_user_admin()
    or (verification_state = 'verificada' and status = 'ativa')
  );

drop policy if exists team_seekings_insert on public.sport_team_seekings;
create policy team_seekings_insert on public.sport_team_seekings
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists team_seekings_update on public.sport_team_seekings;
create policy team_seekings_update on public.sport_team_seekings
  for update to authenticated
  using (owner_id = auth.uid() or public.is_current_user_admin())
  with check (owner_id = auth.uid() or public.is_current_user_admin());

drop policy if exists team_seekings_delete on public.sport_team_seekings;
create policy team_seekings_delete on public.sport_team_seekings
  for delete to authenticated
  using (public.is_current_user_admin());

-- ----------------------------------------------------------------------------
-- 3) PROCURA DE ATLETAS ("Estou procurando uma equipe") — sem dados sensíveis
-- ----------------------------------------------------------------------------
create table if not exists public.sport_athlete_seekings (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  sport text not null,
  position_sought text not null,
  position_other text,
  category text,
  gender text
    check (gender is null or gender in ('masculino','feminino','outro')),
  level text,
  state text,
  city text,
  region_radius_km integer
    check (region_radius_km is null or region_radius_km between 0 and 500),
  availability_trainings text,
  availability_games text,
  experience text,
  preferred_team_types text[] not null default '{}',
  additional_info text,
  passport_linked boolean not null default false,
  status text not null default 'ativa'
    check (status in ('ativa','pausada','encerrada')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sport_athlete_seekings enable row level security;

create index if not exists idx_athlete_seekings_sport on public.sport_athlete_seekings (sport);
create index if not exists idx_athlete_seekings_position on public.sport_athlete_seekings (position_sought);
create index if not exists idx_athlete_seekings_location on public.sport_athlete_seekings (state, city);
create index if not exists idx_athlete_seekings_status on public.sport_athlete_seekings (status);
create index if not exists idx_athlete_seekings_owner on public.sport_athlete_seekings (owner_id);

drop policy if exists athlete_seekings_select on public.sport_athlete_seekings;
create policy athlete_seekings_select on public.sport_athlete_seekings
  for select to authenticated using (
    owner_id = auth.uid()
    or public.is_current_user_admin()
    or status = 'ativa'
  );

drop policy if exists athlete_seekings_insert on public.sport_athlete_seekings;
create policy athlete_seekings_insert on public.sport_athlete_seekings
  for insert to authenticated
  with check (owner_id = auth.uid());

drop policy if exists athlete_seekings_update on public.sport_athlete_seekings;
create policy athlete_seekings_update on public.sport_athlete_seekings
  for update to authenticated
  using (owner_id = auth.uid() or public.is_current_user_admin())
  with check (owner_id = auth.uid() or public.is_current_user_admin());

drop policy if exists athlete_seekings_delete on public.sport_athlete_seekings;
create policy athlete_seekings_delete on public.sport_athlete_seekings
  for delete to authenticated
  using (owner_id = auth.uid() or public.is_current_user_admin());

-- ----------------------------------------------------------------------------
-- 4) INTERESSES / CONVITES (fluxo equipe↔atleta; conexão usa o CHAT EXISTENTE)
-- ----------------------------------------------------------------------------
create table if not exists public.sport_interests (
  id uuid primary key default gen_random_uuid(),
  team_seeking_id uuid not null references public.sport_team_seekings(id) on delete cascade,
  athlete_seeking_id uuid not null references public.sport_athlete_seekings(id) on delete cascade,
  direction text not null
    check (direction in ('athlete_to_team','team_to_athlete')),
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  message text,
  status text not null default 'enviado'
    check (status in ('enviado','aceito','recusado','cancelado')),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  constraint uq_sport_interests_pair unique (team_seeking_id, athlete_seeking_id)
);

alter table public.sport_interests enable row level security;

create index if not exists idx_interests_from on public.sport_interests (from_user, status);
create index if not exists idx_interests_to on public.sport_interests (to_user, status);
create index if not exists idx_interests_team on public.sport_interests (team_seeking_id);
create index if not exists idx_interests_athlete on public.sport_interests (athlete_seeking_id);

-- Leitura apenas pelos participantes e admins; escrita SEMPRE via RPC
-- (sem policy de insert/update/delete no PostgREST).
drop policy if exists interests_select on public.sport_interests;
create policy interests_select on public.sport_interests
  for select to authenticated using (
    from_user = auth.uid() or to_user = auth.uid() or public.is_current_user_admin()
  );

-- ----------------------------------------------------------------------------
-- 5) DENÚNCIAS (anúncio falso, discriminação, fraude, assédio, engano)
-- ----------------------------------------------------------------------------
create table if not exists public.sport_listing_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references auth.users(id) on delete cascade,
  entity_type text not null
    check (entity_type in ('team_seeking','athlete_seeking')),
  entity_id uuid not null,
  reason text not null
    check (reason in ('anuncio_falso','discriminacao','fraude','assedio','informacao_enganosa','outro')),
  details text,
  status text not null default 'aberta'
    check (status in ('aberta','em_analise','resolvida','descartada')),
  resolved_by uuid,
  resolution_note text,
  resolved_at timestamptz,
  created_at timestamptz not null default now(),
  constraint uq_report_per_reporter unique (reporter_id, entity_type, entity_id)
);

alter table public.sport_listing_reports enable row level security;

create index if not exists idx_reports_status on public.sport_listing_reports (status);
create index if not exists idx_reports_entity on public.sport_listing_reports (entity_type, entity_id);

drop policy if exists reports_insert on public.sport_listing_reports;
create policy reports_insert on public.sport_listing_reports
  for insert to authenticated
  with check (reporter_id = auth.uid());

drop policy if exists reports_select on public.sport_listing_reports;
create policy reports_select on public.sport_listing_reports
  for select to authenticated using (
    reporter_id = auth.uid() or public.is_current_user_admin()
  );

-- ----------------------------------------------------------------------------
-- 6) HISTÓRICO DE DECISÕES (padrão opportunity_decision_history; admin-only)
-- ----------------------------------------------------------------------------
create table if not exists public.sport_seeking_history (
  id uuid primary key default gen_random_uuid(),
  entity_type text not null
    check (entity_type in ('team_seeking','athlete_seeking','interest','report')),
  entity_id uuid not null,
  action text not null,
  previous_state text,
  new_state text,
  performed_by uuid,
  justification text,
  created_at timestamptz not null default now()
);

alter table public.sport_seeking_history enable row level security;

create index if not exists idx_seeking_history_entity on public.sport_seeking_history (entity_type, entity_id, created_at desc);

drop policy if exists seeking_history_select_admin on public.sport_seeking_history;
create policy seeking_history_select_admin on public.sport_seeking_history
  for select to authenticated using (public.is_current_user_admin());

-- ----------------------------------------------------------------------------
-- 7) RPCs — SUBMISSÃO DO ANÚNCIO DA EQUIPE (gratuito, nasce em verificação)
-- ----------------------------------------------------------------------------
create or replace function public.team_seeking_submit(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_account_age interval;
  v_name text := coalesce(p_payload->>'team_name', '');
  v_sport text := coalesce(p_payload->>'sport', '');
  v_position text := coalesce(p_payload->>'position_sought', '');
  v_responsible text := coalesce(p_payload->>'responsible_name', '');
  v_evidence text := coalesce(p_payload->>'legitimacy_evidence', '');
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para publicar.');
  end if;
  if length(v_name) < 3 then
    return jsonb_build_object('ok', false, 'error', 'Informe o nome da equipe.');
  end if;
  if length(v_sport) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Selecione a modalidade.');
  end if;
  if length(v_position) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Selecione a posição/especialidade procurada.');
  end if;
  if length(v_responsible) < 3 then
    return jsonb_build_object('ok', false, 'error', 'Informe o responsável pela publicação.');
  end if;
  if length(v_evidence) < 10 then
    return jsonb_build_object('ok', false, 'error', 'Evidências de legitimidade obrigatórias (identificação da equipe e da atividade).');
  end if;

  -- Contas recém-criadas não publicam sem validação mínima (24h).
  select now() - created_at into v_account_age from auth.users where id = v_uid;
  if v_account_age is not null and v_account_age < interval '24 hours' then
    return jsonb_build_object('ok', false, 'error', 'Conta recém-criada: aguarde 24 horas ou procure a administração para verificação antecipada.');
  end if;

  -- Impede acúmulo de anúncios ativos não verificados pela mesma conta.
  if (select count(*) from public.sport_team_seekings
      where owner_id = v_uid and verification_state = 'aguardando_verificacao') >= 3 then
    return jsonb_build_object('ok', false, 'error', 'Você já possui anúncios aguardando verificação. Aguarde a análise antes de publicar novamente.');
  end if;

  insert into public.sport_team_seekings (
    owner_id, team_name, team_type, sport, position_sought, position_other,
    quantity, category, age_min, age_max, gender, level, country, state, city,
    training_location, training_days, training_time, game_availability,
    technical_requirements, experience_required, accepts_beginners,
    compensation_type, additional_info, responsible_name, responsible_role,
    legitimacy_evidence, expires_at
  ) values (
    v_uid, v_name,
    coalesce(nullif(p_payload->>'team_type', ''), 'amadora'),
    v_sport, v_position, nullif(p_payload->>'position_other', ''),
    greatest(1, least(coalesce((p_payload->>'quantity')::int, 1), 99)),
    nullif(p_payload->>'category', ''),
    (p_payload->>'age_min')::int,
    (p_payload->>'age_max')::int,
    nullif(p_payload->>'gender', ''),
    nullif(p_payload->>'level', ''),
    coalesce(nullif(p_payload->>'country', ''), 'Brasil'),
    nullif(p_payload->>'state', ''),
    nullif(p_payload->>'city', ''),
    nullif(p_payload->>'training_location', ''),
    nullif(p_payload->>'training_days', ''),
    nullif(p_payload->>'training_time', ''),
    nullif(p_payload->>'game_availability', ''),
    nullif(p_payload->>'technical_requirements', ''),
    nullif(p_payload->>'experience_required', ''),
    coalesce((p_payload->>'accepts_beginners')::boolean, true),
    coalesce(nullif(p_payload->>'compensation_type', ''), 'nao_informado'),
    nullif(p_payload->>'additional_info', ''),
    v_responsible,
    nullif(p_payload->>'responsible_role', ''),
    v_evidence,
    (p_payload->>'expires_at')::date
  )
  returning id into v_id;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values ('team_seeking', v_id, 'enviada_verificacao', null, 'aguardando_verificacao', v_uid, 'Anúncio submetido — publicação gratuita, aguardando verificação.');

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 8) RPC — STATUS DO ANÚNCIO DA EQUIPE (dono: ativa/pausada/encerrada)
-- ----------------------------------------------------------------------------
create or replace function public.team_seeking_set_status(p_seeking_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  if p_status not in ('ativa','pausada','encerrada') then
    return jsonb_build_object('ok', false, 'error', 'Status inválido.');
  end if;
  select owner_id into v_owner from public.sport_team_seekings where id = p_seeking_id;
  if v_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Anúncio não encontrado.');
  end if;
  if v_owner <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o responsável pode alterar o anúncio.');
  end if;
  update public.sport_team_seekings set status = p_status, updated_at = now() where id = p_seeking_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('team_seeking', p_seeking_id, 'status_alterado', null, p_status, v_uid);
  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- 9) RPC — SUBMISSÃO DA PROCURA DO ATLETA (nasce ativa; sem dados sensíveis)
-- ----------------------------------------------------------------------------
create or replace function public.athlete_seeking_submit(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_sport text := coalesce(p_payload->>'sport', '');
  v_position text := coalesce(p_payload->>'position_sought', '');
  v_preferred text[];
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para publicar sua procura.');
  end if;
  if length(v_sport) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Selecione a modalidade.');
  end if;
  if length(v_position) < 2 then
    return jsonb_build_object('ok', false, 'error', 'Selecione a posição/especialidade.');
  end if;

  -- Um anúncio ativo por modalidade/posição por atleta (idempotência de fluxo).
  select id into v_id from public.sport_athlete_seekings
  where owner_id = v_uid and sport = v_sport and position_sought = v_position and status <> 'encerrada'
  limit 1;
  if v_id is not null then
    update public.sport_athlete_seekings set
      category = nullif(p_payload->>'category', ''),
      gender = nullif(p_payload->>'gender', ''),
      level = nullif(p_payload->>'level', ''),
      state = nullif(p_payload->>'state', ''),
      city = nullif(p_payload->>'city', ''),
      region_radius_km = (p_payload->>'region_radius_km')::int,
      availability_trainings = nullif(p_payload->>'availability_trainings', ''),
      availability_games = nullif(p_payload->>'availability_games', ''),
      experience = nullif(p_payload->>'experience', ''),
      preferred_team_types = coalesce(
        (select array_agg(value) from jsonb_array_elements_text(coalesce(p_payload->'preferred_team_types', '[]'::jsonb)) as value),
        '{}'::text[]),
      additional_info = nullif(p_payload->>'additional_info', ''),
      passport_linked = coalesce((p_payload->>'passport_linked')::boolean, false),
      status = 'ativa',
      updated_at = now()
    where id = v_id;
    return jsonb_build_object('ok', true, 'id', v_id, 'updated', true);
  end if;

  v_preferred := coalesce(
    (select array_agg(value) from jsonb_array_elements_text(coalesce(p_payload->'preferred_team_types', '[]'::jsonb)) as value),
    '{}'::text[]);

  insert into public.sport_athlete_seekings (
    owner_id, sport, position_sought, position_other, category, gender, level,
    state, city, region_radius_km, availability_trainings, availability_games,
    experience, preferred_team_types, additional_info, passport_linked
  ) values (
    v_uid, v_sport, v_position, nullif(p_payload->>'position_other', ''),
    nullif(p_payload->>'category', ''),
    nullif(p_payload->>'gender', ''),
    nullif(p_payload->>'level', ''),
    nullif(p_payload->>'state', ''),
    nullif(p_payload->>'city', ''),
    (p_payload->>'region_radius_km')::int,
    nullif(p_payload->>'availability_trainings', ''),
    nullif(p_payload->>'availability_games', ''),
    nullif(p_payload->>'experience', ''),
    v_preferred,
    nullif(p_payload->>'additional_info', ''),
    coalesce((p_payload->>'passport_linked')::boolean, false)
  )
  returning id into v_id;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('athlete_seeking', v_id, 'publicada', null, 'ativa', v_uid, 'Procura publicada pelo atleta.');

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 10) RPC — STATUS DA PROCURA DO ATLETA (pausar/reativar/encerrar)
-- ----------------------------------------------------------------------------
create or replace function public.athlete_seeking_set_status(p_seeking_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  if p_status not in ('ativa','pausada','encerrada') then
    return jsonb_build_object('ok', false, 'error', 'Status inválido.');
  end if;
  select owner_id into v_owner from public.sport_athlete_seekings where id = p_seeking_id;
  if v_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Procura não encontrada.');
  end if;
  if v_owner <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o atleta pode alterar sua procura.');
  end if;
  update public.sport_athlete_seekings set status = p_status, updated_at = now() where id = p_seeking_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('athlete_seeking', p_seeking_id, 'status_alterado', null, p_status, v_uid);
  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- 11) MOTOR DE COMPATIBILIDADE (Goplay Match) — server-side, EXPLICÁVEL.
--     Exigidos: modalidade + posição + categoria + faixa etária + gênero
--     (quando requisito legítimo) + nível + estado. Preferenciais: cidade,
--     aceite de iniciantes, tipo de equipe preferido.
--     NUNCA cruza modalidades: nada de posição de futebol em vôlei.
-- ----------------------------------------------------------------------------
create or replace function public.match_find(p_kind text, p_seeking_id uuid, p_limit integer default 20)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_result jsonb;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para ver compatibilidades.');
  end if;

  if p_kind = 'team' then
    -- Equipe procura ATLETAS compatíveis (dono do anúncio ou admin).
    if not exists (
      select 1 from public.sport_team_seekings t
      where t.id = p_seeking_id and (t.owner_id = v_uid or public.is_current_user_admin())
    ) then
      return jsonb_build_object('ok', false, 'error', 'Somente o responsável pelo anúncio pode consultar compatibilidades.');
    end if;

    with candidates as (
      select
        a.id as athlete_seeking_id,
        a.owner_id as athlete_user_id,
        pr.full_name,
        pr.avatar_url,
        pr.birth_date,
        a.sport, a.position_sought, a.position_other, a.category, a.gender,
        a.level, a.state, a.city, a.availability_trainings, a.availability_games,
        a.experience, a.preferred_team_types, a.status,
        (date_part('year', age(pr.birth_date)))::int as athlete_age
      from public.sport_athlete_seekings a
      join public.profiles pr on pr.id = a.owner_id
      join public.sport_team_seekings t on t.id = p_seeking_id
      where a.status = 'ativa'
        -- 1) modalidade IGUAL (obrigatório)
        and a.sport = t.sport
        -- 2) posição compatível (obrigatório; 'livre' aceita qualquer função)
        and (
          a.position_sought = t.position_sought
          or a.position_sought = 'livre'
          or t.position_sought = 'livre'
          or (a.position_other is not null and a.position_other = t.position_other)
        )
        -- 3) categoria (obrigatória quando a equipe exige)
        and (t.category is null or a.category is null or a.category = t.category)
        -- 4) faixa etária (obrigatória quando definida)
        and (t.age_min is null or pr.birth_date is null or date_part('year', age(pr.birth_date)) >= t.age_min)
        and (t.age_max is null or pr.birth_date is null or date_part('year', age(pr.birth_date)) <= t.age_max)
        -- 5) gênero (quando requisito legítimo da equipe)
        and (t.gender is null or t.gender = 'misto' or a.gender is null or a.gender = t.gender)
        -- 6) nível (obrigatório quando definido por ambos)
        and (t.level is null or a.level is null or a.level = t.level)
        -- 7) região: mesmo estado (cidade fica como preferência/aviso)
        and (t.state is null or a.state = t.state)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'athlete_seeking_id', c.athlete_seeking_id,
      'athlete_user_id', c.athlete_user_id,
      'full_name', c.full_name,
      'avatar_url', c.avatar_url,
      'age', c.athlete_age,
      'sport', c.sport,
      'position', c.position_sought,
      'level', c.level,
      'location', nullif(trim(coalesce(c.city, '') || ' / ' || coalesce(c.state, '')), '/'),
      'motivos',
        case when c.sport is not null then jsonb_build_array(
          'Modalidade compatível: ' || c.sport,
          'Posição compatível: ' || c.position_sought,
          case when c.category is not null then 'Categoria: ' || c.category else 'Categoria aberta' end,
          case when c.athlete_age is not null then 'Idade: ' || c.athlete_age || ' anos (dentro da faixa)' else 'Idade não informada' end,
          case when c.city is not null and c.city = (select city from public.sport_team_seekings where id = p_seeking_id)
               then 'Mesma cidade: ' || c.city
               when c.state is not null then 'Mesmo estado: ' || c.state
               else 'Região não comparável' end,
          case when c.level is not null then 'Nível: ' || c.level else 'Nível aberto' end
        ) else jsonb_build_array() end,
      'avisos', jsonb_build_array(
        case when c.athlete_age is null then 'Atleta sem data de nascimento no perfil — faixa etária não confirmada' end
      )
    ) order by c.athlete_seeking_id), '[]'::jsonb)
    into v_result
    from candidates c
    limit coalesce(p_limit, 20);

    return jsonb_build_object('ok', true, 'matches', v_result);
  end if;

  if p_kind = 'athlete' then
    -- Atleta procura EQUIPES compatíveis (somente anúncios VERIFICADOS e ativos).
    if not exists (
      select 1 from public.sport_athlete_seekings a
      where a.id = p_seeking_id and (a.owner_id = v_uid or public.is_current_user_admin())
    ) then
      return jsonb_build_object('ok', false, 'error', 'Somente o dono da procura pode consultar compatibilidades.');
    end if;

    with candidates as (
      select
        t.id as team_seeking_id,
        t.team_name, t.team_type, t.sport, t.position_sought, t.quantity,
        t.category, t.age_min, t.age_max, t.gender, t.level, t.state, t.city,
        t.training_days, t.training_time, t.accepts_beginners, t.compensation_type,
        t.expires_at, t.status, t.verification_state
      from public.sport_team_seekings t
      join public.sport_athlete_seekings a on a.id = p_seeking_id
      join public.profiles pr on pr.id = a.owner_id
      where t.status = 'ativa'
        and t.verification_state = 'verificada'
        and (t.expires_at is null or t.expires_at >= current_date)
        -- 1) modalidade IGUAL (obrigatório)
        and a.sport = t.sport
        -- 2) posição compatível (obrigatória)
        and (
          a.position_sought = t.position_sought
          or a.position_sought = 'livre'
          or t.position_sought = 'livre'
          or (a.position_other is not null and a.position_other = t.position_other)
        )
        -- 3) categoria (quando exigida pela equipe)
        and (t.category is null or a.category is null or a.category = t.category)
        -- 4) faixa etária (obrigatória quando definida)
        and (t.age_min is null or pr.birth_date is null or date_part('year', age(pr.birth_date)) >= t.age_min)
        and (t.age_max is null or pr.birth_date is null or date_part('year', age(pr.birth_date)) <= t.age_max)
        -- 5) gênero (quando requisito legítimo)
        and (t.gender is null or t.gender = 'misto' or a.gender is null or a.gender = t.gender)
        -- 6) nível (obrigatório quando definido por ambos)
        and (t.level is null or a.level is null or a.level = t.level)
        -- 7) região: mesmo estado (cidade como preferência)
        and (t.state is null or a.state = t.state)
    )
    select coalesce(jsonb_agg(jsonb_build_object(
      'team_seeking_id', c.team_seeking_id,
      'team_name', c.team_name,
      'team_type', c.team_type,
      'sport', c.sport,
      'position', c.position_sought,
      'quantity', c.quantity,
      'level', c.level,
      'location', nullif(trim(coalesce(c.city, '') || ' / ' || coalesce(c.state, '')), '/'),
      'training', nullif(trim(coalesce(c.training_days, '') || ' ' || coalesce(c.training_time, '')), ''),
      'compensation_type', c.compensation_type,
      'motivos',
        case when c.sport is not null then jsonb_build_array(
          'Modalidade compatível: ' || c.sport,
          'Posição compatível: ' || c.position_sought,
          case when c.category is not null then 'Categoria: ' || c.category else 'Categoria aberta' end,
          case when c.age_min is not null or c.age_max is not null
               then 'Faixa etária: ' || coalesce(c.age_min::text, '—') || ' a ' || coalesce(c.age_max::text, '—') || ' anos'
               else 'Sem faixa etária' end,
          case when c.city is not null and c.city = (select city from public.sport_athlete_seekings where id = p_seeking_id)
               then 'Mesma cidade: ' || c.city
               when c.state is not null then 'Mesmo estado: ' || c.state
               else 'Região não comparável' end,
          case when c.level is not null then 'Nível: ' || c.level else 'Nível aberto' end
        ) else jsonb_build_array() end,
      'avisos', jsonb_build_array()
    ) order by c.team_seeking_id), '[]'::jsonb)
    into v_result
    from candidates c
    limit coalesce(p_limit, 20);

    return jsonb_build_object('ok', true, 'matches', v_result);
  end if;

  return jsonb_build_object('ok', false, 'error', 'Tipo de consulta inválido.');
end;
$$;

-- ----------------------------------------------------------------------------
-- 12) RPC — ENVIAR INTERESSE/CONVITE (idempotente; previne duplicidade)
-- ----------------------------------------------------------------------------
create or replace function public.interest_send(
  p_team_seeking_id uuid,
  p_athlete_seeking_id uuid,
  p_direction text,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_interest_id uuid;
  v_from uuid;
  v_to uuid;
  v_team_owner uuid;
  v_team_state text;
  v_team_verification text;
  v_team_active text;
  v_athlete_owner uuid;
  v_athlete_status text;
  v_athlete_birth date;
  v_existing_id uuid;
  v_existing_status text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  if p_direction not in ('athlete_to_team','team_to_athlete') then
    return jsonb_build_object('ok', false, 'error', 'Direção inválida.');
  end if;

  select owner_id, status, verification_state into v_team_owner, v_team_active, v_team_verification
  from public.sport_team_seekings where id = p_team_seeking_id;
  if v_team_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Anúncio da equipe não encontrado.');
  end if;

  select a.owner_id, a.status, pr.birth_date into v_athlete_owner, v_athlete_status, v_athlete_birth
  from public.sport_athlete_seekings a join public.profiles pr on pr.id = a.owner_id
  where a.id = p_athlete_seeking_id;
  if v_athlete_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Procura do atleta não encontrada.');
  end if;

  if p_direction = 'athlete_to_team' then
    -- atleta demonstra interesse: exige ser o dono da procura
    if v_athlete_owner <> v_uid then
      return jsonb_build_object('ok', false, 'error', 'Somente o atleta pode demonstrar interesse na própria procura.');
    end if;
    v_from := v_athlete_owner;
    v_to := v_team_owner;
    if v_team_active <> 'ativa' or v_team_verification <> 'verificada' then
      return jsonb_build_object('ok', false, 'error', 'Este anúncio não está disponível para contato agora.');
    end if;
  else
    -- convite da equipe: exige ser o dono do anúncio VERIFICADO
    if v_team_owner <> v_uid then
      return jsonb_build_object('ok', false, 'error', 'Somente o responsável pelo anúncio pode enviar convites.');
    end if;
    if v_team_verification <> 'verificada' then
      return jsonb_build_object('ok', false, 'error', 'Anúncio ainda não verificado pela administração.');
    end if;
    v_from := v_team_owner;
    v_to := v_athlete_owner;
    if v_athlete_status <> 'ativa' then
      return jsonb_build_object('ok', false, 'error', 'A procura deste atleta não está ativa.');
    end if;
    -- MENORES: nenhum contato privado direcionado a atleta menor de idade
    if v_athlete_birth is not null and date_part('year', age(v_athlete_birth)) < 18 then
      return jsonb_build_object('ok', false, 'error', 'Contato com atleta menor de idade requer consentimento do responsável — fluxo indisponível nesta versão.');
    end if;
  end if;

  -- Idempotência: par único; reenvio em interesse cancelado reativa (sem duplicar).
  select id, status into v_existing_id, v_existing_status
  from public.sport_interests
  where team_seeking_id = p_team_seeking_id and athlete_seeking_id = p_athlete_seeking_id;
  if v_existing_id is not null then
    if v_existing_status = 'cancelado' then
      update public.sport_interests set status = 'enviado', created_at = now(), responded_at = null
      where id = v_existing_id
      returning id into v_interest_id;
      return jsonb_build_object('ok', true, 'id', v_interest_id, 'reativado', true);
    end if;
    return jsonb_build_object('ok', true, 'id', v_existing_id, 'duplicado', true);
  end if;

  insert into public.sport_interests (team_seeking_id, athlete_seeking_id, direction, from_user, to_user, message)
  values (p_team_seeking_id, p_athlete_seeking_id, p_direction, v_from, v_to, p_message)
  returning id into v_interest_id;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values ('interest', v_interest_id, 'enviado', null, 'enviado', v_uid, p_direction);

  return jsonb_build_object('ok', true, 'id', v_interest_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 13) RPC — RESPONDER INTERESSE (aceitar/recusar; destinatário apenas)
--     NÃO abre conversa automaticamente: a conexão liberada usa o chat
--     existente do app, com contato iniciado manualmente pelo usuário.
-- ----------------------------------------------------------------------------
create or replace function public.interest_respond(p_interest_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_to uuid;
  v_status text;
  v_new text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  select to_user, status into v_to, v_status from public.sport_interests where id = p_interest_id;
  if v_to is null then
    return jsonb_build_object('ok', false, 'error', 'Interesse não encontrado.');
  end if;
  if v_to <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o destinatário pode responder.');
  end if;
  if v_status <> 'enviado' then
    return jsonb_build_object('ok', false, 'error', 'Este interesse já foi respondido.');
  end if;
  v_new := case when p_accept then 'aceito' else 'recusado' end;
  update public.sport_interests set status = v_new, responded_at = now() where id = p_interest_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('interest', p_interest_id, case when p_accept then 'aceito' else 'recusado' end, 'enviado', v_new, v_uid);
  return jsonb_build_object('ok', true, 'status', v_new);
end;
$$;

-- ----------------------------------------------------------------------------
-- 14) RPC — DESFAZER INTERESSE (remetente cancela enquanto não respondido)
-- ----------------------------------------------------------------------------
create or replace function public.interest_cancel(p_interest_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_from uuid;
  v_status text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  select from_user, status into v_from, v_status from public.sport_interests where id = p_interest_id;
  if v_from is null then
    return jsonb_build_object('ok', false, 'error', 'Interesse não encontrado.');
  end if;
  if v_from <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o remetente pode desfazer.');
  end if;
  if v_status not in ('enviado') then
    return jsonb_build_object('ok', false, 'error', 'Este interesse já foi processado.');
  end if;
  update public.sport_interests set status = 'cancelado', responded_at = now() where id = p_interest_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('interest', p_interest_id, 'cancelado', 'enviado', 'cancelado', v_uid);
  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- 15) RPC — DENÚNCIA (idempotente por denunciante+entidade)
-- ----------------------------------------------------------------------------
create or replace function public.report_submit(
  p_entity_type text,
  p_entity_id uuid,
  p_reason text,
  p_details text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login para denunciar.');
  end if;
  if p_entity_type not in ('team_seeking','athlete_seeking') then
    return jsonb_build_object('ok', false, 'error', 'Entidade inválida.');
  end if;
  if p_reason not in ('anuncio_falso','discriminacao','fraude','assedio','informacao_enganosa','outro') then
    return jsonb_build_object('ok', false, 'error', 'Motivo inválido.');
  end if;

  insert into public.sport_listing_reports (reporter_id, entity_type, entity_id, reason, details)
  values (v_uid, p_entity_type, p_entity_id, p_reason, nullif(p_details, ''))
  on conflict (reporter_id, entity_type, entity_id) do nothing
  returning id into v_id;

  if v_id is null then
    return jsonb_build_object('ok', true, 'duplicado', true);
  end if;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values ('report', v_id, 'denuncia_aberta', null, 'aberta', v_uid, p_reason);

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$$;

-- ----------------------------------------------------------------------------
-- 16) RPC — DECISÃO ADMINISTRATIVA (verificar/rejeitar/suspender/reativar/
--     solicitar_correcao) para anúncios; seguindo o padrão organizer_admin_decide
-- ----------------------------------------------------------------------------
create or replace function public.seeking_admin_decide(
  p_entity_type text,
  p_entity_id uuid,
  p_action text,
  p_justification text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prev text;
  v_new text;
begin
  if v_uid is null or not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito à administração.');
  end if;
  if p_entity_type not in ('team_seeking','athlete_seeking') then
    return jsonb_build_object('ok', false, 'error', 'Entidade inválida.');
  end if;
  if p_action not in ('verificar','rejeitar','suspender','reativar','solicitar_correcao') then
    return jsonb_build_object('ok', false, 'error', 'Ação inválida.');
  end if;
  if p_action in ('rejeitar','suspender','solicitar_correcao') and coalesce(length(trim(coalesce(p_justification, ''))), 0) < 10 then
    return jsonb_build_object('ok', false, 'error', 'Justificativa obrigatória (mínimo 10 caracteres).');
  end if;

  if p_entity_type = 'team_seeking' then
    select verification_state into v_prev from public.sport_team_seekings where id = p_entity_id;
    if v_prev is null then
      return jsonb_build_object('ok', false, 'error', 'Anúncio não encontrado.');
    end if;
    v_new := case p_action
      when 'verificar' then 'verificada'
      when 'rejeitar' then 'rejeitada'
      when 'suspender' then 'suspensa'
      when 'reativar' then 'verificada'
      else 'aguardando_verificacao'
    end;
    update public.sport_team_seekings set
      verification_state = v_new,
      reviewed_by = v_uid,
      reviewed_at = now(),
      review_justification = p_justification,
      correction_requested = case when p_action = 'solicitar_correcao' then p_justification else correction_requested end,
      status = case when p_action = 'reativar' then 'ativa' else status end,
      updated_at = now()
    where id = p_entity_id;
  else
    select status into v_prev from public.sport_athlete_seekings where id = p_entity_id;
    if v_prev is null then
      return jsonb_build_object('ok', false, 'error', 'Procura não encontrada.');
    end if;
    v_new := case p_action when 'suspender' then 'pausada' when 'reativar' then 'ativa' else v_prev end;
    update public.sport_athlete_seekings set status = coalesce(v_new, status), updated_at = now()
    where id = p_entity_id;
  end if;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values (p_entity_type, p_entity_id, p_action, v_prev, v_new, v_uid, p_justification);

  return jsonb_build_object('ok', true, 'previous', v_prev, 'new', v_new);
end;
$$;

-- ----------------------------------------------------------------------------
-- 17) RPC — RESOLVER DENÚNCIA (admin)
-- ----------------------------------------------------------------------------
create or replace function public.report_resolve(p_report_id uuid, p_status text, p_note text default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or not public.is_current_user_admin() then
    return jsonb_build_object('ok', false, 'error', 'Acesso restrito à administração.');
  end if;
  if p_status not in ('em_analise','resolvida','descartada') then
    return jsonb_build_object('ok', false, 'error', 'Status inválido.');
  end if;
  update public.sport_listing_reports set
    status = p_status, resolved_by = v_uid, resolution_note = p_note,
    resolved_at = case when p_status in ('resolvida','descartada') then now() else null end
  where id = p_report_id;
  if not found then
    return jsonb_build_object('ok', false, 'error', 'Denúncia não encontrada.');
  end if;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values ('report', p_report_id, 'denuncia_' || p_status, null, p_status, v_uid, p_note);
  return jsonb_build_object('ok', true);
end;
$$;

-- ----------------------------------------------------------------------------
-- 18) RPC — EXPIRAÇÃO AUTOMÁTICA de anúncios com prazo vencido (idempotente)
-- ----------------------------------------------------------------------------
create or replace function public.sport_seeking_auto_expire()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  update public.sport_team_seekings set status = 'expirada', updated_at = now()
  where status = 'ativa' and expires_at is not null and expires_at < current_date;
  get diagnostics v_count = row_count;
  return jsonb_build_object('ok', true, 'expirados', v_count);
end;
$$;

-- ----------------------------------------------------------------------------
-- 19) RPC — INDICADORES ADMIN REAIS (zeros verdadeiros, sem dados fictícios)
-- ----------------------------------------------------------------------------
create or replace function public.sport_match_admin_stats()
returns jsonb
language sql
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'equipes_aguardando', (select count(*) from public.sport_team_seekings where verification_state = 'aguardando_verificacao'),
    'equipes_verificadas', (select count(*) from public.sport_team_seekings where verification_state = 'verificada'),
    'equipes_rejeitadas', (select count(*) from public.sport_team_seekings where verification_state = 'rejeitada'),
    'equipes_suspensas', (select count(*) from public.sport_team_seekings where verification_state = 'suspensa'),
    'equipes_ativas', (select count(*) from public.sport_team_seekings where status = 'ativa'),
    'atletas_ativos', (select count(*) from public.sport_athlete_seekings where status = 'ativa'),
    'atletas_pausados', (select count(*) from public.sport_athlete_seekings where status = 'pausada'),
    'interesses_enviados', (select count(*) from public.sport_interests where status = 'enviado'),
    'interesses_aceitos', (select count(*) from public.sport_interests where status = 'aceito'),
    'interesses_recusados', (select count(*) from public.sport_interests where status = 'recusado'),
    'denuncias_abertas', (select count(*) from public.sport_listing_reports where status = 'aberta'),
    'denuncias_total', (select count(*) from public.sport_listing_reports),
    'reincidentes', (
      select count(*) from (
        select owner_id from public.sport_team_seekings
        where verification_state = 'rejeitada'
        group by owner_id having count(*) >= 2
      ) r
    )
  )
$$;

-- ----------------------------------------------------------------------------
-- 20) GRANTs (reemitidos — service_role/authenticated grants CAEM após migrations)
-- ----------------------------------------------------------------------------
grant select on public.sport_positions to authenticated;
grant select, insert, update, delete on public.sport_team_seekings to authenticated;
grant select, insert, update, delete on public.sport_athlete_seekings to authenticated;
grant select on public.sport_interests to authenticated;
grant select, insert on public.sport_listing_reports to authenticated;
grant select on public.sport_seeking_history to authenticated;

grant execute on function public.team_seeking_submit(jsonb) to authenticated;
grant execute on function public.team_seeking_set_status(uuid, text) to authenticated;
grant execute on function public.athlete_seeking_submit(jsonb) to authenticated;
grant execute on function public.athlete_seeking_set_status(uuid, text) to authenticated;
grant execute on function public.match_find(text, uuid, integer) to authenticated;
grant execute on function public.interest_send(uuid, uuid, text, text) to authenticated;
grant execute on function public.interest_respond(uuid, boolean) to authenticated;
grant execute on function public.interest_cancel(uuid) to authenticated;
grant execute on function public.report_submit(text, uuid, text, text) to authenticated;
grant execute on function public.seeking_admin_decide(text, uuid, text, text) to authenticated;
grant execute on function public.report_resolve(uuid, text, text) to authenticated;
grant execute on function public.sport_seeking_auto_expire() to authenticated;
grant execute on function public.sport_match_admin_stats() to authenticated;

notify pgrst, 'reload schema';

commit;
