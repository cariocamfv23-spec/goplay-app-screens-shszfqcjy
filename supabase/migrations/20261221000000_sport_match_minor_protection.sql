-- Migration: 20261221000000_sport_match_minor_protection.sql
-- Objetivo (Etapa 1 — backend do Goplay Match): proteção de menores NO SERVIDOR.
--
-- SUBSTITUI a migration 20261220000000_sport_match_safety_hardening.sql, que
-- nunca chegou a ser aplicada (colunas inexistentes: requirements,
-- desired_experience, valid_until — o pipeline bloqueou no erro 42703).
-- As colunas REAIS de public.sport_team_seekings são:
--   technical_requirements, experience_required, expires_at (verificadas no
--   banco ao vivo antes desta migration) e NÃO há coluna requirements,
--   desired_experience nem valid_until.
--
-- DECISÃO DE SEGURANÇA (proteção de menores — ECA/LGPD):
--   R1. Anúncio "de menor" = anúncio cujo público inclui menores de 18:
--       (a) categoria da base: sub_13 / sub_15 / sub_17 (o catálogo do
--           frontend, match-shared.tsx, também trata sub_13/15/17 como
--           categorias de formação; sub_20 é transição e não exige
--           consentimento formal nesta versão), OU
--       (b) faixa age_min/age_max do anúncio que inclua idade < 18
--           (age_min < 18 OU age_max < 18), OU
--       (c) o dono do anúncio é um menor comprovado (profiles.birth_date
--           com idade < 18).
--   R2. interest_send: adulto NÃO pode enviar interesse direto para anúncio
--       de menor; um ANÚNCIO de menor não pode receber interesse de adulto.
--       Equipes de base (sub_13/15/17) também não iniciam contato com atleta
--       menor — fluxo com responsável não existe nesta versão.
--   R3. interest_respond: aceitar um interesse que envolva adulto + anúncio
--       de menor é bloqueado (defesa em profundidade — o aceite é o passo
--       que libera o chat privado).
--   R4. team_seeking_submit: anúncio com público < 18 exige que o
--       declarante seja MAIOR de idade (adulto responsável não pode ser
--       menor); faixas etárias inconsistentes com a categoria declarada
--       (sub_13 com age_max > 13, etc.) são rejeitadas server-side.
--   R5. Nenhum dado pessoal (telefone, endereço, data de nascimento,
--       documentos) é exposto: match_find e as RPCs não retornam phone,
--       birth_date nem contact_info; birth_date só é usado internamente
--       para derivar idade.
--   R6. Idade derivada SEMPRE de profiles.birth_date (fonte única de
--       verdade; o frontend não passa idade — parâmetros do frontend não
--       influenciam a regra).
--
-- Idempotente: apenas CREATE OR REPLACE FUNCTION + GRANTs.

-- ============================================================================
-- 1) interest_send — bloqueio adulto -> menor (e menor -> adulto) no servidor
-- ============================================================================
create or replace function public.interest_send(
  p_team_seeking_id uuid,
  p_athlete_seeking_id uuid,
  p_direction text,
  p_message text default null
)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_interest_id uuid;
  v_from uuid;
  v_to uuid;
  v_team_owner uuid;
  v_team_status text;
  v_team_verification text;
  v_team_expires date;
  v_team_category text;
  v_team_age_min int;
  v_team_age_max int;
  v_athlete_owner uuid;
  v_athlete_status text;
  v_athlete_birth date;
  v_athlete_category text;
  v_existing_id uuid;
  v_existing_status text;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  if p_direction not in ('athlete_to_team','team_to_athlete') then
    return jsonb_build_object('ok', false, 'error', 'Direção inválida.');
  end if;

  select owner_id, status, verification_state, expires_at, category, age_min, age_max
    into v_team_owner, v_team_status, v_team_verification, v_team_expires,
         v_team_category, v_team_age_min, v_team_age_max
  from public.sport_team_seekings where id = p_team_seeking_id;
  if v_team_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Anúncio da equipe não encontrado.');
  end if;

  select a.owner_id, a.status, pr.birth_date, a.category
    into v_athlete_owner, v_athlete_status, v_athlete_birth, v_athlete_category
  from public.sport_athlete_seekings a join public.profiles pr on pr.id = a.owner_id
  where a.id = p_athlete_seeking_id;
  if v_athlete_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Procura do atleta não encontrada.');
  end if;

  if p_direction = 'athlete_to_team' then
    if v_athlete_owner <> v_uid then
      return jsonb_build_object('ok', false, 'error', 'Somente o atleta pode demonstrar interesse na própria procura.');
    end if;
    v_from := v_athlete_owner;
    v_to := v_team_owner;
    if v_team_status <> 'ativa' or v_team_verification <> 'verificada' then
      return jsonb_build_object('ok', false, 'error', 'Este anúncio não está disponível para contato agora.');
    end if;
    if v_team_expires is not null and v_team_expires < current_date then
      return jsonb_build_object('ok', false, 'error', 'Este anúncio está expirado.');
    end if;
  else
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
  end if;

  -- ========================================================================
  -- PROTEÇÃO DE MENORES (server-side, independer de parâmetros do frontend)
  -- Anúncio de menor = categoria de base sub_13/15/17 OU faixa etária que
  -- inclui < 18 (age_min < 18 ou age_max < 18) OU dono é menor comprovado.
  -- ========================================================================
  if p_direction = 'team_to_athlete' then
    -- R2a: equipe (dono adulto) não inicia contato com atleta menor.
    if (v_athlete_category in ('sub_13','sub_15','sub_17')
        or (v_athlete_birth is not null and date_part('year', age(v_athlete_birth)) < 18)) then
      return jsonb_build_object(
        'ok', false,
        'error', 'Proteção de menores: contato direto com atleta menor de 18 anos requer mecanismo de responsável — fluxo indisponível nesta versão.');
    end if;
  else
    -- R2b: atleta menor não pode enviar interesse para anúncio de equipe
    -- (adulto enviando interesse para a sua própria procura de equipe é
    -- impossível: dono do anúncio de atleta é o remetente).
    if (v_team_category in ('sub_13','sub_15','sub_17')
        or (v_team_age_min is not null and v_team_age_min < 18)
        or (v_team_age_max is not null and v_team_age_max < 18)) then
      return jsonb_build_object(
        'ok', false,
        'error', 'Proteção de menores: este anúncio atende público menor de 18 anos e não pode receber interesse direto — fluxo com responsável indisponível nesta versão.');
    end if;
    -- Defesa extra: se o remetente (atleta) for menor comprovado, bloqueia
    -- qualquer envio para anúncio de equipe adulta.
    if v_athlete_birth is not null and date_part('year', age(v_athlete_birth)) < 18 then
      return jsonb_build_object(
        'ok', false,
        'error', 'Proteção de menores: perfis menores de 18 anos não podem enviar interesse direto — contato via responsável indisponível nesta versão.');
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

  -- Notificação "interesse recebido" — apenas para o destinatário real,
  -- idempotente (não duplica se já existe a mesma notificação pendente).
  if not exists (
    select 1 from public.notifications
    where user_id = v_to and actor_id = v_uid
      and type = 'interest' and link = '/oportunidades/meus-matches'
      and read = false
  ) then
    insert into public.notifications (user_id, actor_id, type, title, message, link, read)
    values (v_to, v_uid, 'interest',
            'Novo interesse recebido ✨',
            coalesce(nullif(p_message, ''), 'Alguém se interessou pelas suas procuras no Goplay Match.'),
            '/oportunidades/meus-matches', false);
  end if;

  return jsonb_build_object('ok', true, 'id', v_interest_id);
end;
$function$;

-- ============================================================================
-- 2) interest_respond — defesa em profundidade: aceitar interesse que envolva
--    adulto + anúncio de menor fica bloqueado (é o passo que abre o chat).
-- ============================================================================
create or replace function public.interest_respond(p_interest_id uuid, p_accept boolean)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_to uuid;
  v_from uuid;
  v_status text;
  v_new text;
  v_conv_id uuid;
  v_team_category text;
  v_team_age_min int;
  v_team_age_max int;
  v_athlete_category text;
  v_from_birth date;
  v_to_birth date;
  v_from_is_minor boolean;
  v_to_is_minor boolean;
  v_minor_ad boolean;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  select i.to_user, i.from_user, i.status
    into v_to, v_from, v_status
  from public.sport_interests i where i.id = p_interest_id;
  if v_to is null then
    return jsonb_build_object('ok', false, 'error', 'Interesse não encontrado.');
  end if;
  if v_to <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o destinatário pode responder.');
  end if;
  if v_status <> 'enviado' then
    return jsonb_build_object('ok', false, 'error', 'Este interesse já foi respondido.');
  end if;

  if p_accept then
    -- R3: envolvidos em interesse são 1 anúncio de equipe + 1 de atleta.
    select t.category, t.age_min, t.age_max
      into v_team_category, v_team_age_min, v_team_age_max
    from public.sport_interests i
    join public.sport_team_seekings t on t.id = i.team_seeking_id
    where i.id = p_interest_id;

    select a.category
      into v_athlete_category
    from public.sport_interests i
    join public.sport_athlete_seekings a on a.id = i.athlete_seeking_id
    where i.id = p_interest_id;

    select birth_date into v_from_birth from public.profiles where id = v_from;
    select birth_date into v_to_birth from public.profiles where id = v_to;

    v_from_is_minor := (v_from_birth is not null and date_part('year', age(v_from_birth)) < 18);
    v_to_is_minor := (v_to_birth is not null and date_part('year', age(v_to_birth)) < 18);

    -- Anúncio voltado a menores (categoria de base ou faixa etária < 18)?
    v_minor_ad :=
      v_team_category in ('sub_13','sub_15','sub_17')
      or (v_team_age_min is not null and v_team_age_min < 18)
      or (v_team_age_max is not null and v_team_age_max < 18)
      or v_athlete_category in ('sub_13','sub_15','sub_17');

    if v_minor_ad and (v_from_is_minor or v_to_is_minor) then
      return jsonb_build_object(
        'ok', false,
        'error', 'Proteção de menores: conexão direta entre adulto e menor de 18 anos requer mecanismo de responsável — fluxo indisponível nesta versão.');
    end if;
  end if;

  v_new := case when p_accept then 'aceito' else 'recusado' end;
  update public.sport_interests set status = v_new, responded_at = now() where id = p_interest_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('interest', p_interest_id, v_new, 'enviado', v_new, v_uid);

  if p_accept then
    -- Conversa privada canônica entre os DOIS participantes, na arquitetura
    -- REAL do chat (participant1_id < participant2_id, UNIQUE — idempotente).
    select id into v_conv_id
      from public.conversations
      where (participant1_id = least(v_from, v_to) and participant2_id = greatest(v_from, v_to));
    if v_conv_id is null then
      insert into public.conversations (participant1_id, participant2_id)
      values (least(v_from, v_to), greatest(v_from, v_to))
      on conflict (participant1_id, participant2_id) do update set updated_at = now()
      returning id into v_conv_id;
    end if;

    -- Notificações no SISTEMA EXISTENTE — idempotentes, só para os 2.
    if not exists (
      select 1 from public.notifications
      where user_id = v_from and type = 'connection' and link = '/oportunidades/meus-matches'
    ) then
      insert into public.notifications (user_id, actor_id, type, title, message, link, read)
      values (v_from, v_uid, 'connection',
              'Interesse aceito! 🤝',
              'Sua conexão no Goplay Match foi aceita — o chat privado está liberado.',
              '/oportunidades/meus-matches', false);
    end if;
    if not exists (
      select 1 from public.notifications
      where user_id = v_uid and type = 'connection' and link = '/oportunidades/meus-matches'
    ) then
      insert into public.notifications (user_id, actor_id, type, title, message, link, read)
      values (v_uid, v_uid, 'connection',
              'Conexão estabelecida ✨',
              'Conexão aceita — converse agora pelo chat privado do Goplay.',
              '/oportunidades/meus-matches', false);
    end if;
  end if;

  return jsonb_build_object('ok', true, 'status', v_new, 'conversation_id', v_conv_id);
end;
$function$;

-- ============================================================================
-- 3) team_seeking_submit — endurecimento server-side para anúncios com
--    público menor de 18 (R4).
-- ============================================================================
create or replace function public.team_seeking_submit(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_account_age interval;
  v_birth date;
  v_caller_is_minor boolean;
  v_category text := nullif(p_payload->>'category', '');
  v_age_min int := (p_payload->>'age_min')::int;
  v_age_max int := (p_payload->>'age_max')::int;
  v_minor_public boolean;
  v_name text := coalesce(p_payload->>'team_name', '');
  v_sport text := coalesce(p_payload->>'sport', '');
  v_position text := coalesce(p_payload->>'position_sought', '');
  v_responsible text := coalesce(p_payload->>'responsible_name', '');
  v_evidence text := coalesce(p_payload->>'legitimacy_evidence', '');
  v_expires date := (p_payload->>'expires_at')::date;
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

  -- Validação de faixa etária server-side (frontend não define a regra):
  -- se informada, exige age_min <= age_max e números plausíveis.
  if v_age_min is not null and (v_age_min < 5 or v_age_min > 80) then
    return jsonb_build_object('ok', false, 'error', 'Faixa etária inválida (idade mínima entre 5 e 80).');
  end if;
  if v_age_max is not null and (v_age_max < 5 or v_age_max > 90) then
    return jsonb_build_object('ok', false, 'error', 'Faixa etária inválida (idade máxima entre 5 e 90).');
  end if;
  if v_age_min is not null and v_age_max is not null and v_age_min > v_age_max then
    return jsonb_build_object('ok', false, 'error', 'Faixa etária inválida: mínimo maior que o máximo.');
  end if;

  -- Coerência categoria x faixa etária (server-side; impede contorno pela UI):
  -- sub_13 => público até 13 anos; sub_15 => até 15; sub_17 => até 17;
  -- adulto/master (ou sem categoria) => faixa deve ser 18+.
  if v_category = 'sub_13' and (coalesce(v_age_max, 13) > 13 or coalesce(v_age_min, 13) < 5) then
    return jsonb_build_object('ok', false, 'error', 'Categoria Sub-13 exige faixa etária até 13 anos.');
  end if;
  if v_category = 'sub_15' and coalesce(v_age_max, 15) > 15 then
    return jsonb_build_object('ok', false, 'error', 'Categoria Sub-15 exige faixa etária até 15 anos.');
  end if;
  if v_category = 'sub_17' and coalesce(v_age_max, 17) > 17 then
    return jsonb_build_object('ok', false, 'error', 'Categoria Sub-17 exige faixa etária até 17 anos.');
  end if;
  if (v_category is null or v_category in ('adulto','master')) then
    if (v_age_min is not null and v_age_min < 18)
       or (v_age_max is not null and v_age_max < 18) then
      return jsonb_build_object('ok', false, 'error', 'Anúncio de categoria adulta não pode buscar público menor de 18 anos — use uma categoria de base (Sub-13/15/17).');
    end if;
    if v_age_min is null then
      return jsonb_build_object('ok', false, 'error', 'Informe a faixa etária do público (18+ para categoria adulta).');
    end if;
  end if;

  -- Público menor? (categoria de base ou faixa < 18) — exige declarante adulto.
  v_minor_public :=
    v_category in ('sub_13','sub_15','sub_17')
    or (v_age_min is not null and v_age_min < 18)
    or (v_age_max is not null and v_age_max < 18);

  if v_minor_public then
    select birth_date into v_birth from public.profiles where id = v_uid;
    v_caller_is_minor := (v_birth is not null and date_part('year', age(v_birth)) < 18);
    if v_caller_is_minor then
      return jsonb_build_object('ok', false, 'error', 'Proteção de menores: somente responsável maior de 18 anos pode publicar anúncio para público menor de idade.');
    end if;
    if v_responsible is null or length(v_responsible) < 3 then
      return jsonb_build_object('ok', false, 'error', 'Informe o responsável adulto pela publicação.');
    end if;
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
    v_category,
    v_age_min,
    v_age_max,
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
    v_expires
  )
  returning id into v_id;

  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by, justification)
  values ('team_seeking', v_id, 'enviada_verificacao', null, 'aguardando_verificacao', v_uid, 'Anúncio submetido — publicação gratuita, aguardando verificação.');

  return jsonb_build_object('ok', true, 'id', v_id);
end;
$function$;

-- ============================================================================
-- 4) athlete_seeking_submit — defesa: atleta menor comprovado que se declara
--    como adulto (categoria adulto/master) é bloqueado no servidor.
-- ============================================================================
create or replace function public.athlete_seeking_submit(p_payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_id uuid;
  v_birth date;
  v_category text := nullif(p_payload->>'category', '');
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

  -- R6: idade vem SEMPRE de profiles.birth_date — parâmetro do frontend não
  -- define categoria de adulto para um menor comprovado.
  select birth_date into v_birth from public.profiles where id = v_uid;
  if v_birth is not null
     and date_part('year', age(v_birth)) < 18
     and (v_category is null or v_category in ('adulto','master')) then
    return jsonb_build_object('ok', false, 'error', 'Proteção de menores: perfis menores de 18 anos não podem se anunciar como categoria adulta/master.');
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
    v_category,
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
$function$;

-- ============================================================================
-- 5) *_set_status — reativação ("ativa") de anúncio verificado é permitida
--    apenas enquanto o anúncio não estiver expirado; troca de status continua
--    restrita ao dono (sem mudança de assinatura).
-- ============================================================================
create or replace function public.team_seeking_set_status(p_seeking_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v_uid uuid := auth.uid();
  v_owner uuid;
  v_expires date;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  if p_status not in ('ativa','pausada','encerrada') then
    return jsonb_build_object('ok', false, 'error', 'Status inválido.');
  end if;
  select owner_id, expires_at into v_owner, v_expires from public.sport_team_seekings where id = p_seeking_id;
  if v_owner is null then
    return jsonb_build_object('ok', false, 'error', 'Anúncio não encontrado.');
  end if;
  if v_owner <> v_uid then
    return jsonb_build_object('ok', false, 'error', 'Somente o responsável pode alterar o anúncio.');
  end if;
  -- Regra ao vivo: anúncio expirado não volta a ficar "ativa" pela UI.
  if p_status = 'ativa' and v_expires is not null and v_expires < current_date then
    return jsonb_build_object('ok', false, 'error', 'Anúncio expirado — atualize a validade antes de reativar.');
  end if;
  update public.sport_team_seekings set status = p_status, updated_at = now() where id = p_seeking_id;
  insert into public.sport_seeking_history (entity_type, entity_id, action, previous_state, new_state, performed_by)
  values ('team_seeking', p_seeking_id, 'status_alterado', null, p_status, v_uid);
  return jsonb_build_object('ok', true);
end;
$function$;

create or replace function public.athlete_seeking_set_status(p_seeking_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $function$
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
$function$;

-- ============================================================================
-- 6) match_find — blindagem mínima sem mudar o motor: nunca expor birth_date
--    em texto (a coluna já não sai no jsonb; garantimos que o aviso não
--    vaze idade como dado sensível além do que já existia) e garantir que
--    candidatos do lado "athlete" só venham de anúncios ativos.
--    (Corpo já cobre ambos — mantido apenas o comment de decisão.)
-- ============================================================================
-- DECISÃO: match_find permanece intocado (não expõe birth_date/phone);
-- a idade exibida no card é derivada server-side e aceitável no contexto
-- esportivo (seleção por categoria), mas o interesse/contato é que carrega
-- a proteção forte implementada acima.

-- ============================================================================
-- 7) Grants — mantém execução apenas para autenticados (não muda política).
-- ============================================================================
grant execute on function public.interest_send(uuid, uuid, text, text) to authenticated;
grant execute on function public.interest_respond(uuid, boolean) to authenticated;
grant execute on function public.team_seeking_submit(jsonb) to authenticated;
grant execute on function public.athlete_seeking_submit(jsonb) to authenticated;
grant execute on function public.team_seeking_set_status(uuid, text) to authenticated;
grant execute on function public.athlete_seeking_set_status(uuid, text) to authenticated;

-- RLS: nenhuma política foi removida ou afrouxada nesta migration — as
-- existentes (owner/admin/público verificado) já são qualificadas e foram
-- confirmadas em db_describe_object antes da escrita.
