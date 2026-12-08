-- ============================================================================
-- C2.1 — CONEXÃO REAL + EXPIRAÇÃO AUTOMÁTICA (Central de Oportunidades)
-- ============================================================================
-- Mudanças INCREMENTAIS sobre 20261207000000_goplay_match_onda1.sql:
--   1) interest_respond: ao ACEITAR, cria (ou reutiliza, sem duplicar) a
--      conversa privada canônica entre os dois participantes usando a
--      arquitetura de chat REAL do projeto — tabela public.conversations com
--      participant1_id/participant2_id e ordenação canônica
--      (participant1_id < participant2_id, UNIQUE, 20261022020000).
--      NADA de conversa antes do aceite válido; recusa segue idêntica.
--   2) Notificações no SISTEMA EXISTENTE (tabela public.notifications,
--      mesma usada por chatService/connections/events/feed/stories):
--      interesse recebido (interest_send), interesse aceito e conexão
--      estabelecida (interest_respond). Idempotente (checagem por user_id +
--      type + link antes de inserir) — sem duplicatas, só os 2 participantes.
--   3) pg_cron a cada hora para opportunity_auto_expire e
--      sport_seeking_auto_expire (funções já existentes, PRESERVADAS — elas
--      já só tocam status 'publicada'/'ativa' com prazo vencido, preservam
--      histórico e não tocam cancelado/encerrado/sem prazo).
-- Convenção do projeto: reemitir GRANTs de service_role após migrations.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1) interest_respond — CREATE OR REPLACE (fluxo de recusa intocado)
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
  v_from uuid;
  v_status text;
  v_new text;
  v_conv_id uuid;
begin
  if v_uid is null then
    return jsonb_build_object('ok', false, 'error', 'Faça login.');
  end if;
  select to_user, from_user, status into v_to, v_from, v_status
    from public.sport_interests where id = p_interest_id;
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
$$;

-- ----------------------------------------------------------------------------
-- 2) interest_send — notificação "interesse recebido" (idempotente)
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
    if v_athlete_owner <> v_uid then
      return jsonb_build_object('ok', false, 'error', 'Somente o atleta pode demonstrar interesse na própria procura.');
    end if;
    v_from := v_athlete_owner;
    v_to := v_team_owner;
    if v_team_active <> 'ativa' or v_team_verification <> 'verificada' then
      return jsonb_build_object('ok', false, 'error', 'Este anúncio não está disponível para contato agora.');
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
    -- MENORES: nenhum contato privado direcionado a atleta menor de idade (MANTIDO)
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
$$;

-- ----------------------------------------------------------------------------
-- 3) EXPIRAÇÃO AUTOMÁTICA — pg_cron a cada hora (idempotente por jobname)
--    As funções já existentes são PRESERVADAS: opportunity_auto_expire só
--    toca status='publicada' com application_deadline vencido e registra em
--    opportunity_decision_history; sport_seeking_auto_expire só toca
--    status='ativa' com expires_at vencido. Canceladas/encerradas/sem prazo
--    e o histórico permanecem intactos.
-- ----------------------------------------------------------------------------
DO $do$
BEGIN
  BEGIN
    PERFORM cron.unschedule('goplay-match-expire-hourly');
  EXCEPTION WHEN OTHERS THEN
    NULL; -- job ainda não existia
  END;

  PERFORM cron.schedule(
    'goplay-match-expire-hourly',
    '0 * * * *',
    $job$
      SELECT public.opportunity_auto_expire();
      SELECT public.sport_seeking_auto_expire();
    $job$
  );
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'pg_cron indisponível — agendamento não criado: %', SQLERRM;
END;
$do$;

-- ----------------------------------------------------------------------------
-- 4) GRANTs (convenção do projeto: reemitir após migrations)
-- ----------------------------------------------------------------------------
grant execute on function public.interest_send(uuid, uuid, text, text) to authenticated;
grant execute on function public.interest_respond(uuid, boolean) to authenticated;
grant execute on function public.interest_cancel(uuid) to authenticated;
grant execute on function public.opportunity_auto_expire() to service_role;
grant execute on function public.sport_seeking_auto_expire() to service_role;
grant select, insert, update on public.notifications to authenticated;

notify pgrst, 'reload schema';
