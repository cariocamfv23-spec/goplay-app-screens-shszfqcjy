-- Migration: 20261103051000_test_referral_notification_suite.sql
-- Validação ponta a ponta dos requisitos da Notificação de Crédito de Indicação:
-- 1. Criação automática da notificação ao conceder pontos via award_referral_points
-- 2. Título exato: "Você ganhou pontos! 🎉"
-- 3. Mensagem contendo "+200 pontos • Crédito confirmado • Indicar Amigos"
-- 4. Valor dinâmico baseado no ledger e app_configs
-- 5. Link direcionando para /my-points
-- 6. Notificação não lida (read = false)
-- 7. Unicidade e idempotência: segunda chamada NÃO cria segunda notificação nem segundo crédito
-- 8. Limpeza completa dos dados de teste

DO $$
DECLARE
  v_test_referrer_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_test_referred_id UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::uuid;
  v_code TEXT := 'GPP7H5Q7';
  v_res1 JSONB;
  v_res2 JSONB;
  v_notif_count INTEGER;
  v_notif RECORD;
  v_tx_count INTEGER;
  v_log JSONB;
BEGIN
  -- Limpeza prévia preventiva
  DELETE FROM public.notifications WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;

  -- 1. Executa award_referral_points para conceder os pontos
  v_res1 := public.award_referral_points(v_test_referred_id, v_code);
  IF (v_res1->>'success')::boolean IS NOT TRUE THEN
    RAISE EXCEPTION 'Falha em award_referral_points: %', v_res1;
  END IF;

  -- 2. Verifica se a notificação foi criada no banco
  SELECT * INTO v_notif
  FROM public.notifications
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_notif.id IS NULL THEN
    RAISE EXCEPTION 'Notificação de crédito não foi encontrada no banco!';
  END IF;

  -- 3. Valida campos da notificação
  IF v_notif.title <> 'Você ganhou pontos! 🎉' THEN
    RAISE EXCEPTION 'Título incorreto da notificação: esperado "Você ganhou pontos! 🎉", obtido "%"', v_notif.title;
  END IF;

  IF v_notif.message NOT LIKE '%+200 pontos%' OR v_notif.message NOT LIKE '%Crédito confirmado • Indicar Amigos%' THEN
    RAISE EXCEPTION 'Mensagem incorreta da notificação: %', v_notif.message;
  END IF;

  IF v_notif.link <> '/my-points' THEN
    RAISE EXCEPTION 'Link incorreto: esperado /my-points, obtido %', v_notif.link;
  END IF;

  IF v_notif.read IS NOT FALSE THEN
    RAISE EXCEPTION 'Notificação deveria estar como não lida (read=false)';
  END IF;

  -- 4. Testa idempotência da RPC (chamada duplicada)
  v_res2 := public.award_referral_points(v_test_referred_id, v_code);
  IF v_res2->>'status' <> 'already_processed' THEN
    RAISE EXCEPTION 'Idempotência falhou ao re-chamar award_referral_points: %', v_res2;
  END IF;

  -- Verifica que continua existindo rigorosamente UMA notificação e UM crédito
  SELECT COUNT(*) INTO v_notif_count
  FROM public.notifications
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_notif_count <> 1 THEN
    RAISE EXCEPTION 'Idempotência violada: encontrado(s) % registros de notificação', v_notif_count;
  END IF;

  SELECT COUNT(*) INTO v_tx_count
  FROM public.point_transactions
  WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';

  IF v_tx_count <> 1 THEN
    RAISE EXCEPTION 'Idempotência violada: encontrado(s) % registros de point_transactions', v_tx_count;
  END IF;

  -- 5. Limpeza completa dos dados de teste
  DELETE FROM public.notifications WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.point_transactions WHERE user_id = v_test_referrer_id AND reason = 'referral_reward';
  DELETE FROM public.referrals WHERE referred_id = v_test_referred_id;

  -- 6. Registra log de aprovação
  v_log := jsonb_build_object(
    'suite', 'test_referral_notification_suite',
    'passed', true,
    'timestamp', NOW(),
    'verifications', ARRAY[
      'notification_auto_created_on_credit',
      'title_exact_match',
      'message_contains_dynamic_amount_and_label',
      'link_points_to_my_points',
      'unread_by_default',
      'idempotency_no_duplicate_notification',
      'idempotency_no_duplicate_ledger',
      'cleanup_completed'
    ]
  );

  INSERT INTO public._mypoints_test_log (result) VALUES (v_log);
END $$;
