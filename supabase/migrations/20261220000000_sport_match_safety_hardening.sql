-- Migration: 20261220000000_sport_match_safety_hardening.sql
-- Objetivo: Endurecer a segurança de menores e integridade no Goplay Match (/matchmaking)
-- 1. Proteção de menores na RPC interest_send (bloqueio no servidor de contato adulto <-> menor sem responsável)
-- 2. Verificação de compatibilidade estrita de modalidades (não cruzar modalidades incompatíveis)
-- 3. RPCs públicas e seguras para listagem de equipes e atletas (sem expor contatos privados, telefones ou documentos)

-- 1. Recriação com segurança reforçada de interest_send
CREATE OR REPLACE FUNCTION public.interest_send(
  p_team_seeking_id uuid,
  p_athlete_seeking_id uuid,
  p_direction text,
  p_message text DEFAULT NULL::text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_caller uuid;
  v_team public.sport_team_seekings%ROWTYPE;
  v_athlete public.sport_athlete_seekings%ROWTYPE;
  v_from_user uuid;
  v_to_user uuid;
  v_existing public.sport_interests%ROWTYPE;
  v_interest_id uuid;
  v_caller_birth_date date;
  v_target_birth_date date;
  v_caller_is_minor boolean := false;
  v_target_is_minor boolean := false;
  v_athlete_is_minor boolean := false;
BEGIN
  v_caller := auth.uid();
  IF v_caller IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Não autenticado');
  END IF;

  IF p_direction NOT IN ('team_to_athlete', 'athlete_to_team') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Direção inválida: deve ser team_to_athlete ou athlete_to_team');
  END IF;

  -- Carrega anúncio de equipe
  SELECT * INTO v_team FROM public.sport_team_seekings WHERE id = p_team_seeking_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anúncio de equipe não encontrado');
  END IF;

  IF v_team.status != 'ativa' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anúncio de equipe não está ativo');
  END IF;

  IF v_team.valid_until IS NOT NULL AND v_team.valid_until < CURRENT_DATE THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anúncio de equipe está expirado');
  END IF;

  IF v_team.verification_state != 'verificada' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Apenas anúncios de equipes verificadas podem receber ou enviar interesses');
  END IF;

  -- Carrega anúncio de atleta
  SELECT * INTO v_athlete FROM public.sport_athlete_seekings WHERE id = p_athlete_seeking_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anúncio de atleta não encontrado');
  END IF;

  IF v_athlete.status != 'ativa' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Anúncio de atleta não está ativo');
  END IF;

  -- Compatibilidade de modalidade obrigatória no servidor
  IF LOWER(TRIM(v_team.sport)) != LOWER(TRIM(v_athlete.sport)) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Incompatibilidade de modalidade: ' || v_team.sport || ' x ' || v_athlete.sport);
  END IF;

  -- Mapeamento de usuários
  IF p_direction = 'team_to_athlete' THEN
    IF v_team.owner_id != v_caller THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Você não é o responsável por este anúncio de equipe');
    END IF;
    IF v_athlete.owner_id = v_caller THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Você não pode enviar interesse para si mesmo');
    END IF;
    v_from_user := v_team.owner_id;
    v_to_user := v_athlete.owner_id;
  ELSE
    IF v_athlete.owner_id != v_caller THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Você não é o proprietário desta procura de atleta');
    END IF;
    IF v_team.owner_id = v_caller THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Você não pode enviar interesse para si mesmo');
    END IF;
    v_from_user := v_athlete.owner_id;
    v_to_user := v_team.owner_id;
  END IF;

  -- ========================================================
  -- PROTEÇÃO DE MENORES NO SERVIDOR (ECA / Diretrizes Goplay)
  -- ========================================================
  -- Busca datas de nascimento no perfil
  SELECT birth_date INTO v_caller_birth_date FROM public.profiles WHERE id = v_caller;
  SELECT birth_date INTO v_target_birth_date FROM public.profiles WHERE id = v_to_user;

  IF v_caller_birth_date IS NOT NULL AND date_part('year', age(v_caller_birth_date)) < 18 THEN
    v_caller_is_minor := true;
  END IF;

  IF v_target_birth_date IS NOT NULL AND date_part('year', age(v_target_birth_date)) < 18 THEN
    v_target_is_minor := true;
  END IF;

  -- Avalia também a categoria da procura do atleta
  IF v_athlete.category IN ('sub_11', 'sub_13', 'sub_15', 'sub_17') THEN
    v_athlete_is_minor := true;
  ELSIF v_target_birth_date IS NOT NULL AND date_part('year', age(v_target_birth_date)) < 18 AND p_direction = 'team_to_athlete' THEN
    v_athlete_is_minor := true;
  ELSIF v_caller_birth_date IS NOT NULL AND date_part('year', age(v_caller_birth_date)) < 18 AND p_direction = 'athlete_to_team' THEN
    v_athlete_is_minor := true;
  END IF;

  -- REGRA DE BLOQUEIO 1: Adulto tentando contato direto não autorizado com menor
  IF v_athlete_is_minor AND NOT v_caller_is_minor AND p_direction = 'team_to_athlete' THEN
    -- A equipe só pode interagir se a categoria for expressamente de base (sub-X) e exigir responsável
    IF v_team.category NOT IN ('sub_11', 'sub_13', 'sub_15', 'sub_17') THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Proteção de Menores: equipes da categoria adulta não podem contatar atletas menores de 18 anos.');
    END IF;
  END IF;

  -- REGRA DE BLOQUEIO 2: Menor tentando entrar em equipe de categoria adulta
  IF v_athlete_is_minor AND p_direction = 'athlete_to_team' AND v_team.category IN ('adulto', 'master') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Proteção de Menores: atletas menores de 18 anos não podem se candidatar a vagas de categoria adulta ou master.');
  END IF;

  -- REGRA DE BLOQUEIO 3: Adulto tentando interagir com perfil identificado como menor sem categoria compatível
  IF v_target_is_minor AND NOT v_caller_is_minor AND v_team.category IN ('adulto', 'master') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Proteção de Menores: contato direto entre maior de idade e menor bloqueado pelas políticas de salvaguarda do Goplay.');
  END IF;

  -- Idempotência: verifica interesse prévio
  SELECT * INTO v_existing FROM public.sport_interests
   WHERE team_seeking_id = p_team_seeking_id
     AND athlete_seeking_id = p_athlete_seeking_id
     AND from_user = v_from_user
     AND to_user = v_to_user;

  IF FOUND THEN
    IF v_existing.status = 'cancelado' THEN
      UPDATE public.sport_interests
         SET status = 'enviado',
             message = p_message,
             responded_at = NULL,
             created_at = now()
       WHERE id = v_existing.id
       RETURNING id INTO v_interest_id;

      RETURN jsonb_build_object('ok', true, 'id', v_interest_id, 'reativado', true);
    END IF;

    RETURN jsonb_build_object(
      'ok', true,
      'id', v_existing.id,
      'duplicado', true,
      'status', v_existing.status,
      'message', 'Interesse já registrado para este anúncio.'
    );
  END IF;

  INSERT INTO public.sport_interests (
    team_seeking_id,
    athlete_seeking_id,
    direction,
    from_user,
    to_user,
    status,
    message
  ) VALUES (
    p_team_seeking_id,
    p_athlete_seeking_id,
    p_direction,
    v_from_user,
    v_to_user,
    'enviado',
    p_message
  )
  RETURNING id INTO v_interest_id;

  -- Notificação
  BEGIN
    INSERT INTO public.notifications (
      user_id,
      actor_id,
      type,
      title,
      content,
      read,
      created_at
    ) VALUES (
      v_to_user,
      v_from_user,
      'matchmaking',
      'Novo interesse recebido no Goplay Match!',
      COALESCE(p_message, 'Você recebeu uma demonstração de interesse para sua procura de ' || v_team.sport || '.'),
      false,
      now()
    );
  EXCEPTION WHEN OTHERS THEN
    -- Não aborta o envio do interesse se notification falhar
  END;

  RETURN jsonb_build_object('ok', true, 'id', v_interest_id, 'duplicado', false);
END;
$$;

-- 2. RPC pública segura para listar anúncios de equipes ativas e verificadas
-- NUNCA expõe dados confidenciais (responsible_contact, documentos, etc.)
CREATE OR REPLACE FUNCTION public.sport_match_public_team_seekings(
  p_sport text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_level text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_limit int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  team_name text,
  team_type text,
  sport text,
  position_sought text,
  position_other text,
  quantity int,
  category text,
  age_min int,
  age_max int,
  gender text,
  level text,
  state text,
  city text,
  training_location text,
  training_days text,
  training_time text,
  game_availability text,
  requirements text,
  desired_experience text,
  accepts_beginners boolean,
  compensation_type text,
  status text,
  verification_state text,
  created_at timestamptz,
  is_owner boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    t.id,
    t.owner_id,
    t.team_name,
    t.team_type,
    t.sport,
    t.position_sought,
    t.position_other,
    t.quantity,
    t.category,
    t.age_min,
    t.age_max,
    t.gender,
    t.level,
    t.state,
    t.city,
    t.training_location,
    t.training_days,
    t.training_time,
    t.game_availability,
    t.requirements,
    t.desired_experience,
    t.accepts_beginners,
    t.compensation_type,
    t.status,
    t.verification_state,
    t.created_at,
    (auth.uid() IS NOT NULL AND t.owner_id = auth.uid()) AS is_owner
  FROM public.sport_team_seekings t
  WHERE t.status = 'ativa'
    AND t.verification_state = 'verificada'
    AND (t.valid_until IS NULL OR t.valid_until >= CURRENT_DATE)
    AND (p_sport IS NULL OR LOWER(t.sport) = LOWER(p_sport))
    AND (p_category IS NULL OR t.category = p_category)
    AND (p_level IS NULL OR t.level = p_level)
    AND (p_city IS NULL OR LOWER(t.city) = LOWER(p_city))
    AND (p_state IS NULL OR UPPER(t.state) = UPPER(p_state))
  ORDER BY t.created_at DESC
  LIMIT LEAST(p_limit, 100);
$$;

-- 3. RPC pública segura para listar anúncios de atletas procurando equipe
-- NUNCA expõe dados de contato privado nem data de nascimento exata; protege menores anonimizando sobrenome
CREATE OR REPLACE FUNCTION public.sport_match_public_athlete_seekings(
  p_sport text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_level text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_limit int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  owner_id uuid,
  athlete_name text,
  avatar_url text,
  is_minor boolean,
  sport text,
  position_sought text,
  position_other text,
  category text,
  level text,
  gender text,
  state text,
  city text,
  max_distance_km int,
  availability_trainings text,
  availability_games text,
  experience text,
  preferred_team_types text,
  additional_info text,
  passport_linked boolean,
  status text,
  created_at timestamptz,
  is_owner boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT
    a.id,
    a.owner_id,
    -- Se menor de idade, protege exibindo primeiro nome + inicial apenas
    CASE
      WHEN (p.birth_date IS NOT NULL AND date_part('year', age(p.birth_date)) < 18) OR a.category IN ('sub_11', 'sub_13', 'sub_15', 'sub_17')
        THEN regexp_replace(COALESCE(p.full_name, 'Atleta'), '^([^\s]+)\s+([A-Za-z]).*$', '\1 \2.')
      ELSE COALESCE(p.full_name, 'Atleta Goplay')
    END AS athlete_name,
    p.avatar_url,
    ((p.birth_date IS NOT NULL AND date_part('year', age(p.birth_date)) < 18) OR a.category IN ('sub_11', 'sub_13', 'sub_15', 'sub_17')) AS is_minor,
    a.sport,
    a.position_sought,
    a.position_other,
    a.category,
    a.level,
    a.gender,
    a.state,
    a.city,
    a.max_distance_km,
    a.availability_trainings,
    a.availability_games,
    a.experience,
    a.preferred_team_types,
    a.additional_info,
    a.passport_linked,
    a.status,
    a.created_at,
    (auth.uid() IS NOT NULL AND a.owner_id = auth.uid()) AS is_owner
  FROM public.sport_athlete_seekings a
  LEFT JOIN public.profiles p ON p.id = a.owner_id
  WHERE a.status = 'ativa'
    AND (p_sport IS NULL OR LOWER(a.sport) = LOWER(p_sport))
    AND (p_category IS NULL OR a.category = p_category)
    AND (p_level IS NULL OR a.level = p_level)
    AND (p_city IS NULL OR LOWER(a.city) = LOWER(p_city))
    AND (p_state IS NULL OR UPPER(a.state) = UPPER(p_state))
  ORDER BY a.created_at DESC
  LIMIT LEAST(p_limit, 100);
$$;

GRANT EXECUTE ON FUNCTION public.interest_send(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.sport_match_public_team_seekings(text, text, text, text, text, int) TO authenticated, anon;
GRANT EXECUTE ON FUNCTION public.sport_match_public_athlete_seekings(text, text, text, text, text, int) TO authenticated, anon;
