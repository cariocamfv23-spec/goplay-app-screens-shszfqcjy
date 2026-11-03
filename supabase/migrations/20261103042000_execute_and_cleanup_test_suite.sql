-- Migration: 20261103042000_execute_and_cleanup_test_suite.sql
-- Create audit table to store verification run
CREATE TABLE IF NOT EXISTS public._mypoints_test_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  result JSONB NOT NULL,
  executed_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Execute the test suite inside the migration transaction (read-write context)
DO $$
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
  v_inviter JSONB;
  v_log JSONB;
BEGIN
  -- 1. Teste de código inválido
  v_res_invalid := public.award_referral_points(v_test_referred_id, 'CODIGO_FAKE_999');
  IF (v_res_invalid->>'success')::boolean IS TRUE OR v_res_invalid->>'error' <> 'invalid_referral_code' THEN
    RAISE EXCEPTION 'Teste invalid_code falhou: %', v_res_invalid;
  END IF;

  -- 2. Teste de autoindicação
  v_res_self := public.award_referral_points(v_test_referrer_id, v_code);
  IF (v_res_self->>'success')::boolean IS TRUE OR v_res_self->>'error' <> 'self_referral_not_allowed' THEN
    RAISE EXCEPTION 'Teste self_referral falhou: %', v_res_self;
  END IF;

  -- 3. Teste de get_inviter_info
  v_inviter := public.get_inviter_info(v_code);
  IF (v_inviter->>'success')::boolean IS NOT TRUE OR v_inviter->>'inviter_name' IS NULL THEN
    RAISE EXCEPTION 'Teste inviter_info falhou: %', v_inviter;
  END IF;

  -- 4. Teste de concessão inicial com verificação de ledger e saldo
  SELECT COALESCE(SUM(amount), 0) INTO v_balance_before
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id;

  v_res1 := public.award_referral_points(v_test_referred_id, v_code);
  IF (v_res1->>'success')::boolean IS NOT TRUE OR (v_res1->>'points_awarded')::int <> 200 THEN
    RAISE EXCEPTION 'Teste award_initial falhou: %', v_res1;
  END IF;

  SELECT COALESCE(SUM(amount), 0) INTO v_balance_after
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id;

  IF v_balance_after <> v_balance_before + 200 THEN
    RAISE EXCEPTION 'Teste balance_check falhou: antes=%, depois=%', v_balance_before, v_balance_after;
  END IF;

  -- 5. Teste de idempotência (repetição para o mesmo indicado)
  v_res2 := public.award_referral_points(v_test_referred_id, v_code);
  IF v_res2->>'status' <> 'already_processed' THEN
    RAISE EXCEPTION 'Teste idempotency falhou: %', v_res2;
  END IF;

  -- Verifica que o ledger NÃO foi duplicado (exatamente 1 crédito)
  SELECT COUNT(*) INTO v_tx_count
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_tx_count <> 1 THEN
    RAISE EXCEPTION 'Teste ledger_count falhou: esperado 1, obtido %', v_tx_count;
  END IF;

  -- 6. Limpeza completa dos dados de teste
  DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;

  -- Grava o resultado aprovado no log
  v_log := jsonb_build_object(
    'passed', true,
    'timestamp', NOW(),
    'tests', ARRAY[
      'invalid_code_rejected',
      'self_referral_blocked',
      'inviter_info_verified',
      'award_points_verified_200',
      'ledger_append_verified',
      'balance_calculated_correctly',
      'idempotency_verified',
      'cleanup_completed_clean'
    ]
  );

  INSERT INTO public._mypoints_test_log (result) VALUES (v_log);
END $$;

-- Drop test suite function and keep log
DROP FUNCTION IF EXISTS public.run_mypoints_test_suite();
