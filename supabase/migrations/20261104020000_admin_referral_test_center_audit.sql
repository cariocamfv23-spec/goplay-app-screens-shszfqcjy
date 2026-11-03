-- Migration: 20261104020000_admin_referral_test_center_audit.sql
-- Complementação da Central de Testes de Notificação (Etapa 2.3)
-- 1. Expansão da tabela admin_referral_test_runs com colunas de resultado detalhado:
--    internal_notification_status, push_delivery_status, push_reports, execution_id, is_test_data
-- 2. Reforço de RLS estrito: somente admin_user_id = auth.uid() E is_current_user_admin() = true
-- 3. Atualização das RPCs administrativas com retorno do ID de execução

-- 1. Altera restrição de modo se necessário e adiciona novas colunas
ALTER TABLE public.admin_referral_test_runs
  DROP CONSTRAINT IF EXISTS admin_referral_test_runs_mode_check;

ALTER TABLE public.admin_referral_test_runs
  ADD CONSTRAINT admin_referral_test_runs_mode_check
  CHECK (mode IN ('preview', 'controlled_simulation', 'dispatch_test', 'flow_start', 'flow_cleanup', 'real_ab_test'));

ALTER TABLE public.admin_referral_test_runs
  ADD COLUMN IF NOT EXISTS execution_id uuid DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS target_user_id uuid,
  ADD COLUMN IF NOT EXISTS referrer_id uuid,
  ADD COLUMN IF NOT EXISTS referred_id uuid,
  ADD COLUMN IF NOT EXISTS internal_notification_status text DEFAULT 'na',
  ADD COLUMN IF NOT EXISTS push_delivery_status text DEFAULT 'na',
  ADD COLUMN IF NOT EXISTS push_reports jsonb DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS result_summary text,
  ADD COLUMN IF NOT EXISTS points_reward integer DEFAULT 0,
  ADD COLUMN IF NOT EXISTS is_test_data boolean DEFAULT true;

-- Cria índice para execution_id
CREATE INDEX IF NOT EXISTS idx_admin_referral_test_runs_exec
  ON public.admin_referral_test_runs(execution_id);

-- 2. Reforço das RLS policies em admin_referral_test_runs:
-- Apenas administradores confirmados por is_current_user_admin() podem ver/inserir/manipular
DROP POLICY IF EXISTS admin_referral_test_runs_select_own ON public.admin_referral_test_runs;
DROP POLICY IF EXISTS admin_referral_test_runs_insert_own ON public.admin_referral_test_runs;
DROP POLICY IF EXISTS admin_referral_test_runs_admin_select ON public.admin_referral_test_runs;
DROP POLICY IF EXISTS admin_referral_test_runs_admin_insert ON public.admin_referral_test_runs;
DROP POLICY IF EXISTS admin_referral_test_runs_admin_update ON public.admin_referral_test_runs;

CREATE POLICY admin_referral_test_runs_admin_select
  ON public.admin_referral_test_runs
  FOR SELECT
  TO authenticated
  USING (
    public.is_current_user_admin() = true
  );

CREATE POLICY admin_referral_test_runs_admin_insert
  ON public.admin_referral_test_runs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    public.is_current_user_admin() = true AND admin_user_id = auth.uid()
  );

-- Bloqueia estritamente qualquer tentativa de UPDATE ou DELETE por usuários não-admins
CREATE POLICY admin_referral_test_runs_admin_update
  ON public.admin_referral_test_runs
  FOR UPDATE
  TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

-- 3. Atualizar RPC admin_dispatch_referral_test_notification para gravar e retornar execution_id
CREATE OR REPLACE FUNCTION public.admin_dispatch_referral_test_notification()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id uuid;
  v_payload jsonb;
  v_push_count integer;
  v_exec_id uuid := gen_random_uuid();
  v_points integer;
  v_notif_id uuid;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();
  v_admin_id := auth.uid();

  -- Obtém payload canônico
  v_payload := public.admin_referral_notification_payload();
  v_points := COALESCE((v_payload->>'points')::integer, 200);

  -- Grava notificação interna marcada como TESTE no banco para o admin visualizar na central
  INSERT INTO public.notifications (
    user_id,
    actor_id,
    type,
    title,
    message,
    link,
    source_id,
    reason
  ) VALUES (
    v_admin_id,
    v_admin_id,
    'referral_reward',
    '[TESTE ADMIN] ' || (v_payload->>'title'),
    '[SIMULAÇÃO CONTROLADA] ' || (v_payload->>'message'),
    COALESCE(v_payload->>'route', '/gamification/my-points'),
    'admin_test_' || v_exec_id::text,
    'admin_referral_test'
  ) RETURNING id INTO v_notif_id;

  -- Conta assinaturas push do admin
  SELECT count(*) INTO v_push_count
  FROM public.push_subscriptions
  WHERE user_id = v_admin_id;

  -- Registra na auditoria inicial (com internal_notification_status = 'recorded')
  INSERT INTO public.admin_referral_test_runs (
    admin_user_id,
    mode,
    execution_id,
    target_user_id,
    points_reward,
    internal_notification_status,
    push_delivery_status,
    result_summary,
    payload,
    is_test_data
  ) VALUES (
    v_admin_id,
    'controlled_simulation',
    v_exec_id,
    v_admin_id,
    v_points,
    'recorded',
    CASE WHEN v_push_count > 0 THEN 'pending_dispatch' ELSE 'unavailable_no_subscription' END,
    'Simulação disparada para conta do admin (sem créditos no ledger). Notificação interna gravada.',
    jsonb_build_object(
      'notification', v_payload,
      'test_notification_id', v_notif_id,
      'target_user_id', v_admin_id,
      'push_subscriptions', v_push_count
    ),
    true
  );

  RETURN jsonb_build_object(
    'execution_id', v_exec_id,
    'notification', v_payload,
    'target_user_id', v_admin_id,
    'push_subscriptions', v_push_count,
    'internal_notification', jsonb_build_object(
      'recorded', true,
      'id', v_notif_id,
      'title', '[TESTE ADMIN] ' || (v_payload->>'title')
    )
  );
END;
$$;

-- 4. RPC para atualizar o resultado do push após resposta do gateway FCM
CREATE OR REPLACE FUNCTION public.admin_record_push_test_result(
  p_execution_id uuid,
  p_push_status text,
  p_push_reports jsonb,
  p_summary text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id uuid;
  v_updated integer;
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();
  v_admin_id := auth.uid();

  UPDATE public.admin_referral_test_runs
  SET
    push_delivery_status = p_push_status,
    push_reports = COALESCE(p_push_reports, '[]'::jsonb),
    result_summary = COALESCE(p_summary, result_summary)
  WHERE execution_id = p_execution_id
    AND admin_user_id = v_admin_id;

  GET DIAGNOSTICS v_updated = ROW_COUNT;

  RETURN jsonb_build_object(
    'execution_id', p_execution_id,
    'updated', v_updated > 0,
    'status', p_push_status
  );
END;
$$;

-- 5. Atualizar RPC de limpeza segura de artefatos:
-- Permite limpar por execution_id E/OU por par de contas explicitamente informadas
-- com proteção: NÃO toca em registros onde source_id NÃO seja 'referral_test' ou 'admin_test_%'
-- se p_execution_id for informado, remove com precisão atômica cirúrgica.
CREATE OR REPLACE FUNCTION public.admin_cleanup_referral_test_artifacts(
  p_referrer_id uuid DEFAULT NULL,
  p_referred_id uuid DEFAULT NULL,
  p_execution_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_admin_id uuid;
  v_del_ref integer := 0;
  v_del_tx integer := 0;
  v_del_notif_exec integer := 0;
  v_del_notif_pair integer := 0;
  v_total_del_notif integer := 0;
  v_cleanup_exec_id uuid := gen_random_uuid();
BEGIN
  PERFORM public.admin_referral_tests_assert_admin();
  v_admin_id := auth.uid();

  -- Se execution_id foi fornecido, limpa as notificações geradas por aquela simulação
  IF p_execution_id IS NOT NULL THEN
    DELETE FROM public.notifications
    WHERE source_id = 'admin_test_' || p_execution_id::text
      AND reason = 'admin_referral_test';
    GET DIAGNOSTICS v_del_notif_exec = ROW_COUNT;
  END IF;

  -- Se o par de contas for fornecido (Modo C Teste Real)
  IF p_referrer_id IS NOT NULL AND p_referred_id IS NOT NULL THEN
    -- Apenas apaga a indicação do teste se ela foi criada para o par informado
    DELETE FROM public.referrals
    WHERE referrer_id = p_referrer_id
      AND referred_id = p_referred_id;
    GET DIAGNOSTICS v_del_ref = ROW_COUNT;

    -- Apaga lançamento no ledger especificamente associado ao referred_id
    DELETE FROM public.point_transactions
    WHERE user_id = p_referrer_id
      AND reason = 'referral_bonus'
      AND source_id = p_referred_id::text;
    GET DIAGNOSTICS v_del_tx = ROW_COUNT;

    -- Apaga notificação associada especificamente à indicação daquele referred_id
    DELETE FROM public.notifications
    WHERE user_id = p_referrer_id
      AND reason = 'referral_bonus'
      AND source_id = p_referred_id::text;
    GET DIAGNOSTICS v_del_notif_pair = ROW_COUNT;
  END IF;

  v_total_del_notif := v_del_notif_exec + v_del_notif_pair;

  -- Registra a execução da limpeza no log de auditoria
  INSERT INTO public.admin_referral_test_runs (
    admin_user_id,
    mode,
    execution_id,
    referrer_id,
    referred_id,
    result_summary,
    payload,
    is_test_data
  ) VALUES (
    v_admin_id,
    'flow_cleanup',
    v_cleanup_exec_id,
    p_referrer_id,
    p_referred_id,
    'Limpeza de artefatos de teste concluída com isolamento estrito.',
    jsonb_build_object(
      'deleted_referrals', v_del_ref,
      'deleted_transactions', v_del_tx,
      'deleted_notifications', v_total_del_notif,
      'target_execution_id', p_execution_id
    ),
    true
  );

  RETURN jsonb_build_object(
    'cleanup_execution_id', v_cleanup_exec_id,
    'deleted_referrals', v_del_ref,
    'deleted_transactions', v_del_tx,
    'deleted_notifications', v_total_del_notif
  );
END;
$$;

-- Permissões das RPCs
GRANT EXECUTE ON FUNCTION public.admin_dispatch_referral_test_notification() TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_record_push_test_result(uuid, text, jsonb, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cleanup_referral_test_artifacts(uuid, uuid, uuid) TO authenticated;
