-- Configuração server-side para cálculo de níveis no MyPoints
-- Intervalo padrão de 100 pontos por nível (0-99 = Nível 1, 100-199 = Nível 2, etc.)
-- app_configs já possui RLS app_configs_select_all para SELECT público/autenticado

INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
VALUES (
  'points_level_step',
  100,
  '100',
  'Intervalo de pontos por nível no MyPoints (ex: 100 significa 0-99=nível 1, 100-199=nível 2).',
  NOW()
)
ON CONFLICT (key) DO UPDATE
SET
  value_int = EXCLUDED.value_int,
  value_text = EXCLUDED.value_text,
  description = EXCLUDED.description,
  updated_at = NOW();

-- Atualiza get_my_points_summary() para incluir o level_step e os campos calculados de nível server-side
CREATE OR REPLACE FUNCTION public.get_my_points_summary()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_code TEXT;
  v_balance BIGINT := 0;
  v_referral_count BIGINT := 0;
  v_points_from_referrals BIGINT := 0;
  v_level_step INTEGER := 100;
  v_current_level INTEGER := 1;
  v_progress_pct INTEGER := 0;
  v_points_remaining INTEGER := 100;
  v_current_level_min BIGINT := 0;
  v_next_level_min BIGINT := 100;
  v_in_level_points BIGINT := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated');
  END IF;

  -- 1. Busca código de convite do usuário
  SELECT referral_code INTO v_code
  FROM public.profiles
  WHERE id = v_uid;

  -- Se por algum motivo o usuário não tiver código, gera um
  IF v_code IS NULL OR v_code = '' THEN
    v_code := public.generate_unique_referral_code();
    UPDATE public.profiles
    SET referral_code = v_code
    WHERE id = v_uid;
  END IF;

  -- 2. Soma real do ledger de transações
  SELECT COALESCE(SUM(amount), 0) INTO v_balance
  FROM public.point_transactions
  WHERE user_id = v_uid;

  -- 3. Contagem de indicações confirmadas feitas pelo usuário
  SELECT COUNT(*), COALESCE(SUM(points_awarded), 0)
  INTO v_referral_count, v_points_from_referrals
  FROM public.referrals
  WHERE referrer_id = v_uid AND status = 'completed';

  -- 4. Leitura da configuração server-side do degrau de nível
  SELECT COALESCE(value_int, 100) INTO v_level_step
  FROM public.app_configs
  WHERE key = 'points_level_step'
  LIMIT 1;

  IF v_level_step IS NULL OR v_level_step <= 0 THEN
    v_level_step := 100;
  END IF;

  -- 5. Cálculo dos dados de nível e progressão a partir do saldo real
  -- Regra: 0-99 = Nível 1; 100-199 = Nível 2; etc.
  IF v_balance < 0 THEN
    v_current_level := 1;
    v_progress_pct := 0;
    v_points_remaining := v_level_step;
    v_current_level_min := 0;
    v_next_level_min := v_level_step;
  ELSE
    v_current_level := (FLOOR(v_balance / v_level_step))::INTEGER + 1;
    v_current_level_min := (v_current_level - 1) * v_level_step;
    v_next_level_min := v_current_level * v_level_step;
    v_in_level_points := v_balance - v_current_level_min;
    v_progress_pct := FLOOR((v_in_level_points::NUMERIC / v_level_step::NUMERIC) * 100)::INTEGER;
    v_points_remaining := (v_next_level_min - v_balance)::INTEGER;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_uid,
    'referral_code', v_code,
    'balance', v_balance,
    'referral_count', v_referral_count,
    'points_from_referrals', v_points_from_referrals,
    'level_step', v_level_step,
    'current_level', v_current_level,
    'progress_pct', v_progress_pct,
    'points_remaining', v_points_remaining,
    'current_level_min', v_current_level_min,
    'next_level_min', v_next_level_min
  );
END;
$$;
