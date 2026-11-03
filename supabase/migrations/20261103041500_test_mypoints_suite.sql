-- Migration: 20261103041500_test_mypoints_suite.sql
-- Function to run the full verification test suite for MyPoints
CREATE OR REPLACE FUNCTION public.run_mypoints_test_suite()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_test_referrer_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_test_referred_id UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::uuid;
  v_code TEXT := 'GPP7H5Q7';
  v_res1 JSONB;
  v_res2 JSONB;
  v_res_self JSONB;
  v_res_invalid JSONB;
  v_balance_before BIGINT;
  v_balance_after BIGINT;
  v_tx_count INTEGER;
  v_summary JSONB;
  v_inviter JSONB;
BEGIN
  -- 1. Teste de código inválido
  v_res_invalid := public.award_referral_points(v_test_referred_id, 'CODIGO_FAKE_999');
  IF (v_res_invalid->>'success')::boolean IS TRUE OR v_res_invalid->>'error' <> 'invalid_referral_code' THEN
    RETURN jsonb_build_object('passed', false, 'step', 'invalid_code', 'details', v_res_invalid);
  END IF;

  -- 2. Teste de autoindicação
  v_res_self := public.award_referral_points(v_test_referrer_id, v_code);
  IF (v_res_self->>'success')::boolean IS TRUE OR v_res_self->>'error' <> 'self_referral_not_allowed' THEN
    RETURN jsonb_build_object('passed', false, 'step', 'self_referral', 'details', v_res_self);
  END IF;

  -- 3. Teste de get_inviter_info
  v_inviter := public.get_inviter_info(v_code);
  IF (v_inviter->>'success')::boolean IS NOT TRUE OR v_inviter->>'inviter_name' IS NULL THEN
    RETURN jsonb_build_object('passed', false, 'step', 'inviter_info', 'details', v_inviter);
  END IF;

  -- 4. Teste de concessão inicial com verificação de ledger e saldo
  SELECT COALESCE(SUM(amount), 0) INTO v_balance_before
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id;

  v_res1 := public.award_referral_points(v_test_referred_id, v_code);
  IF (v_res1->>'success')::boolean IS NOT TRUE OR (v_res1->>'points_awarded')::int <> 200 THEN
    RETURN jsonb_build_object('passed', false, 'step', 'award_initial', 'details', v_res1);
  END IF;

  SELECT COALESCE(SUM(amount), 0) INTO v_balance_after
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id;

  IF v_balance_after <> v_balance_before + 200 THEN
    -- Cleanup on failure
    DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
    DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;
    RETURN jsonb_build_object('passed', false, 'step', 'balance_check', 'before', v_balance_before, 'after', v_balance_after);
  END IF;

  -- 5. Teste de idempotência (repetição para o mesmo indicado)
  v_res2 := public.award_referral_points(v_test_referred_id, v_code);
  IF v_res2->>'status' <> 'already_processed' THEN
    DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
    DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;
    RETURN jsonb_build_object('passed', false, 'step', 'idempotency_repeat', 'details', v_res2);
  END IF;

  -- Verifica que o ledger NÃO foi duplicado
  SELECT COUNT(*) INTO v_tx_count
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_tx_count <> 1 THEN
    DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
    DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;
    RETURN jsonb_build_object('passed', false, 'step', 'ledger_count_not_1', 'count', v_tx_count);
  END IF;

  -- 6. Limpeza completa dos dados de teste para deixar o banco impecável
  DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;

  RETURN jsonb_build_object(
    'passed', true,
    'tests_run', ARRAY[
      'invalid_code_rejected',
      'self_referral_blocked',
      'inviter_info_verified',
      'award_points_verified',
      'ledger_append_verified',
      'balance_calculated_correctly',
      'idempotency_verified',
      'cleanup_completed'
    ]
  );
END;
$$;
