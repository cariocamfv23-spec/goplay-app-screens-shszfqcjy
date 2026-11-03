-- ============================================================================
-- MIGRATION: 20261104010000_admin_referral_test_center.sql
-- ETAPA 2.3 — CENTRAL ADMIN DE TESTES DAS NOTIFICAÇÕES DE CRÉDITO POR INDICAÇÃO
-- Base: 0.0.1211 (QA verde)
--
-- Conteúdo:
--   1. Tabela de auditoria admin_referral_test_runs (quem executou, quando, o quê).
--   2. RPC SECURITY DEFINER (search_path fixado) admin_get_referral_notification_payload():
--      devolve o payload EXATO da notificação real (título/mensagem/formato) lendo
--      app_configs.referral_points_reward — modo A (prévia visual, SEM gravar nada).
--   3. RPC admin_dispatch_referral_test_notification(): modo B — registra auditoria e
--      devolve o payload do push TESTE que a Edge Function enviará SÓ para o admin
--      autenticado. SEM pontos, SEM ledger, SEM indicação, SEM INSERT de notificação.
--   4. RPCs de auditoria/limpeza do fluxo real A→B (modo C): admin_referral_flow_status()
--      e admin_cleanup_referral_test_artifacts() — a concessão real continua sendo
--      feita exclusivamente pela RPC existente award_referral_points (intacta).
--   5. Permissões: EXECUTE revogado de anon/public e concedido a authenticated;
--      checagem de is_admin DENTRO das funções (usuário comum recebe erro mesmo
--      chamando a RPC direto).
--   6. NENHUMA alteração em RLS existente, nem em award_referral_points,
--      handle_user_referral_claim ou nos triggers de auth.users.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1) TABELA DE AUDITORIA (isolada, RLS própria: só o próprio admin lê a sua)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.admin_referral_test_runs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('preview','dispatch_test','flow_start','flow_cleanup')),
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_referral_test_runs_admin
  ON public.admin_referral_test_runs (admin_user_id, created_at DESC);

ALTER TABLE public.admin_referral_test_runs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS admin_referral_test_runs_select_own ON public.admin_referral_test_runs;
CREATE POLICY admin_referral_test_runs_select_own
  ON public.admin_referral_test_runs
  FOR SELECT TO authenticated
  USING (admin_user_id = auth.uid());

DROP POLICY IF EXISTS admin_referral_test_runs_insert_own ON public.admin_referral_test_runs;
CREATE POLICY admin_referral_test_runs_insert_own
  ON public.admin_referral_test_runs
  FOR INSERT TO authenticated
  WITH CHECK (admin_user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 2) HELPERS INTERNOS (SECURITY DEFINER, search_path fixado)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_referral_tests_assert_admin()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: autenticação necessária (P0001)';
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = v_uid AND is_admin = true
  ) THEN
    RAISE EXCEPTION 'PERMISSION_DENIED: somente administradores podem executar testes de notificação de indicação';
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_referral_test_center_enabled()
RETURNS boolean
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;
  RETURN EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND is_admin = true
  );
END;
$$;

-- Monta o payload canônico da notificação real (mesmos textos da award_referral_points)
CREATE OR REPLACE FUNCTION public.admin_referral_notification_payload()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_points integer;
BEGIN
  SELECT COALESCE(NULLIF(value_int, 0), 200) INTO v_points
  FROM public.app_configs
  WHERE key = 'referral_points_reward'
  LIMIT 1;
  IF v_points IS NULL OR v_points <= 0 THEN
    v_points := 200;
  END IF;

  RETURN jsonb_build_object(
    'title', 'Você ganhou pontos! 🎉',
    'message', 'Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite. +' || v_points::text || ' pontos • Crédito confirmado',
    'points', v_points,
    'icon', 'gift',
    'link', '/my-points'
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 3) MODO A — PRÉVIA VISUAL (0 escrita; apenas leitura de configs + auditoria)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_get_referral_notification_payload()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_payload jsonb;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();

  v_payload := public.admin_referral_notification_payload();

  INSERT INTO public.admin_referral_test_runs (admin_user_id, mode, payload)
  VALUES (auth.uid(), 'preview', v_payload);

  RETURN jsonb_build_object(
    'success', true,
    'notification', v_payload,
    'pointsSource', 'app_configs.referral_points_reward',
    'writes', 'none'
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 4) MODO B — SIMULAÇÃO CONTROLADA (push TESTE só para o admin; 0 escrita em
--    notifications / point_transactions / referrals). A Edge Function send-push
--    (isTest: true) entrega o push apenas para os aparelhos do próprio admin.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_dispatch_referral_test_notification()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_payload jsonb;
  v_subs integer;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();

  v_payload := public.admin_referral_notification_payload();

  SELECT COUNT(*) INTO v_subs
  FROM public.push_subscriptions
  WHERE user_id = v_uid;

  -- Auditoria local (tabela própria; não toca em notificações reais)
  INSERT INTO public.admin_referral_test_runs (admin_user_id, mode, payload)
  VALUES (
    v_uid,
    'dispatch_test',
    jsonb_build_object(
      'notification', v_payload,
      'isTest', true,
      'target_user_id', v_uid,
      'push_subscriptions', v_subs
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'notification', v_payload,
    'isTest', true,
    'target_user_id', v_uid,
    'push_subscriptions', v_subs
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 5) MODO C — FLUXO REAL A→B: STATUS + LIMPEZA (award_referral_points intacta)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.admin_referral_flow_status(
  p_referrer_id uuid,
  p_referred_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_referral_id uuid;
  v_points integer;
  v_tx_count integer;
  v_notif_count integer;
  v_referred_confirmed boolean;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();

  SELECT id, points_awarded INTO v_referral_id, v_points
  FROM public.referrals
  WHERE referrer_id = p_referrer_id
    AND referred_id = p_referred_id
  ORDER BY created_at DESC
  LIMIT 1;

  SELECT COALESCE(
    (SELECT email_confirmed_at IS NOT NULL FROM auth.users WHERE id = p_referred_id),
    false
  ) INTO v_referred_confirmed;

  IF v_referral_id IS NULL THEN
    RETURN jsonb_build_object(
      'success', true,
      'referral_exists', false,
      'referred_email_confirmed', v_referred_confirmed,
      'ledger_transactions', 0,
      'notifications', 0
    );
  END IF;

  SELECT COUNT(*) INTO v_tx_count
  FROM public.point_transactions
  WHERE reason = 'referral_reward' AND source_id = v_referral_id::text;

  SELECT COUNT(*) INTO v_notif_count
  FROM public.notifications
  WHERE reason = 'referral_reward' AND source_id IN (
    SELECT id::text FROM public.point_transactions
    WHERE reason = 'referral_reward' AND source_id = v_referral_id::text
  )
  AND user_id = p_referrer_id;

  RETURN jsonb_build_object(
    'success', true,
    'referral_exists', true,
    'referral_id', v_referral_id,
    'points_awarded', v_points,
    'referred_email_confirmed', v_referred_confirmed,
    'ledger_transactions', v_tx_count,
    'notifications', v_notif_count,
    'duplicate_credit', (v_tx_count > 1)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.admin_cleanup_referral_test_artifacts(
  p_referrer_id uuid,
  p_referred_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_referral_ids uuid[];
  v_tx_ids text[];
  v_deleted_notifs integer := 0;
  v_deleted_tx integer := 0;
  v_deleted_referrals integer := 0;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();

  -- Indicações de teste criadas no fluxo A→B (par exato referrer/referred)
  SELECT ARRAY(
    SELECT id FROM public.referrals
    WHERE referrer_id = p_referrer_id AND referred_id = p_referred_id
  ) INTO v_referral_ids;

  IF COALESCE(array_length(v_referral_ids, 1), 0) > 0 THEN
    -- Transações do ledger geradas por essas indicações
    SELECT ARRAY(
      SELECT id::text FROM public.point_transactions
      WHERE reason = 'referral_reward'
        AND source_id IN (SELECT unnest(v_referral_ids)::text)
    ) INTO v_tx_ids;

    IF COALESCE(array_length(v_tx_ids, 1), 0) > 0 THEN
      -- Notificações reais geradas por essas transações (reason/source_id casados)
      DELETE FROM public.notifications
      WHERE reason = 'referral_reward'
        AND source_id IN (SELECT unnest(v_tx_ids));
      GET DIAGNOSTICS v_deleted_notifs = ROW_COUNT;

      DELETE FROM public.point_transactions
      WHERE reason = 'referral_reward'
        AND source_id IN (SELECT unnest(v_tx_ids));
      GET DIAGNOSTICS v_deleted_tx = ROW_COUNT;
    END IF;

    DELETE FROM public.referrals
    WHERE id IN (SELECT unnest(v_referral_ids));
    GET DIAGNOSTICS v_deleted_referrals = ROW_COUNT;
  END IF;

  INSERT INTO public.admin_referral_test_runs (admin_user_id, mode, payload)
  VALUES (
    auth.uid(),
    'flow_cleanup',
    jsonb_build_object(
      'referrer_id', p_referrer_id,
      'referred_id', p_referred_id,
      'deleted_notifications', v_deleted_notifs,
      'deleted_transactions', v_deleted_tx,
      'deleted_referrals', v_deleted_referrals
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'deleted_notifications', v_deleted_notifs,
    'deleted_transactions', v_deleted_tx,
    'deleted_referrals', v_deleted_referrals
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 6) PERMISSÕES: EXECUTE só para authenticated (bloqueia anon), is_admin checado
--    dentro de cada função (bloqueia usuário comum autenticado)
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.admin_referral_tests_assert_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_referral_notification_payload() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_referral_test_center_enabled() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_get_referral_notification_payload() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_dispatch_referral_test_notification() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_referral_flow_status(uuid, uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.admin_cleanup_referral_test_artifacts(uuid, uuid) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.admin_referral_tests_assert_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_referral_notification_payload() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_referral_test_center_enabled() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_get_referral_notification_payload() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_dispatch_referral_test_notification() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_referral_flow_status(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cleanup_referral_test_artifacts(uuid, uuid) TO authenticated;
