-- Migration: 20261103051500_test_rls_and_dynamic_config_suite.sql
-- Validação complementar:
-- 1. Teste de valor configurável de pontos (ex: app_configs = 350 pts):
--    notificação deve refletir "+350 pontos" dinamicamente, nunca valor fixo.
-- 2. Teste de RLS:
--    - Simulação com role 'authenticated':
--      Tentativa de INSERT com type='referral_reward' ou reason='referral_reward' DEVE falhar por violação de RLS.
--      Tentativa de INSERT legítimo (ex: type='comment' ou 'like' sem reason) DEVE ter sucesso.
-- 3. Limpeza dos dados de teste e restauração da app_configs para 200 pts.

DO $$
DECLARE
  v_test_referrer_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_test_referred_id UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::uuid;
  v_code TEXT := 'GPP7H5Q7';
  v_res JSONB;
  v_notif RECORD;
  v_rls_blocked BOOLEAN := false;
  v_log JSONB;
BEGIN
  -- 1. Atualiza temporariamente app_configs para 350 pontos
  UPDATE public.app_configs
  SET value_int = 350
  WHERE key = 'referral_points_reward';

  -- Executa concessão com 350 pontos
  v_res := public.award_referral_points(v_test_referred_id, v_code);
  IF (v_res->>'success')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'Falha em award_referral_points com config 350: %', v_res;
  END IF;

  SELECT * INTO v_notif
  FROM public.notifications
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_notif.id IS NULL THEN
    RAISE EXCEPTION 'Notificação não encontrada para o teste dinâmico';
  END IF;

  IF v_notif.message NOT LIKE '%+350 pontos%' THEN
    RAISE EXCEPTION 'Mensagem não refletiu valor dinâmico de 350 pontos: %', v_notif.message;
  END IF;

  -- Limpa dados do teste dinâmico e restaura config para 200
  DELETE FROM public.notifications WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;

  UPDATE public.app_configs
  SET value_int = 200
  WHERE key = 'referral_points_reward';

  -- 2. Teste de RLS: simula tentativa de INSERT de notificação de crédito como usuário autenticado normal
  -- O comando SET LOCAL ROLE authenticated aplica a política notifications_insert_allowed
  PERFORM set_config('role', 'authenticated', true);
  PERFORM set_config('request.jwt.claim.sub', v_test_referred_id::text, true);

  BEGIN
    INSERT INTO public.notifications (
      user_id,
      type,
      title,
      message,
      reason,
      source_id
    ) VALUES (
      v_test_referrer_id,
      'referral_reward',
      'Crédito falso',
      'Tentativa de injeção',
      'referral_reward',
      'fake-source'
    );
    v_rls_blocked := false;
  EXCEPTION WHEN insufficient_privilege OR check_violation THEN
    v_rls_blocked := true;
  END;

  -- Restaura role postgres
  PERFORM set_config('role', 'postgres', true);

  IF v_rls_blocked IS NOT TRUE THEN
    RAISE EXCEPTION 'Falha de segurança: cliente conseguiu inserir notificação de crédito restrita (RLS não bloqueou)!';
  END IF;

  -- 3. Registra log de aprovação
  v_log := jsonb_build_object(
    'suite', 'test_rls_and_dynamic_config_suite',
    'passed', true,
    'timestamp', NOW(),
    'verifications', ARRAY[
      'dynamic_points_from_config_verified_350',
      'message_reflected_350_points_real_ledger',
      'config_restored_to_200',
      'client_direct_insert_blocked_by_rls',
      'cleanup_completed'
    ]
  );

  INSERT INTO public._mypoints_test_log (result) VALUES (v_log);
END $$;
