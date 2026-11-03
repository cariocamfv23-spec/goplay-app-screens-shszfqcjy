-- ============================================================================
-- MIGRATION: 20261103050500_fix_notification_unique_constraint.sql
-- Adiciona UNIQUE CONSTRAINT completa para (reason, source_id) em notifications
-- e atualiza a RPC award_referral_points para funcionar perfeitamente com ON CONFLICT
-- ============================================================================

-- Remove o índice parcial anterior se existir
DROP INDEX IF EXISTS public.uq_notifications_reason_source;

-- Adiciona a UNIQUE CONSTRAINT real (reason, source_id)
ALTER TABLE public.notifications
  DROP CONSTRAINT IF EXISTS uq_notifications_reason_source;

ALTER TABLE public.notifications
  ADD CONSTRAINT uq_notifications_reason_source UNIQUE (reason, source_id);

-- Atualiza a RPC award_referral_points
CREATE OR REPLACE FUNCTION public.award_referral_points(
  p_referred_id UUID,
  p_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_code TEXT;
  v_referrer_id UUID;
  v_points_amount INTEGER;
  v_referral_id UUID;
  v_point_tx_id UUID;
  v_email_confirmed_at TIMESTAMPTZ;
  v_notification_id UUID;
  v_notif_title TEXT;
  v_notif_message TEXT;
BEGIN
  IF p_referred_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'referred_id_required');
  END IF;

  v_clean_code := UPPER(TRIM(COALESCE(p_code, '')));
  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'code_required');
  END IF;

  -- 1. Verifica se este usuário já foi indicado anteriormente
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_id = p_referred_id) THEN
    RETURN jsonb_build_object(
      'success', true,
      'status', 'already_processed',
      'message', 'Usuário já recebeu indicação anteriormente.'
    );
  END IF;

  -- 2. Localiza o referrer pelo referral_code
  SELECT id INTO v_referrer_id
  FROM public.profiles
  WHERE UPPER(TRIM(referral_code)) = v_clean_code
  LIMIT 1;

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_referral_code');
  END IF;

  -- 3. Bloqueia autoindicação
  IF v_referrer_id = p_referred_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'self_referral_not_allowed');
  END IF;

  -- 4. Verifica se a conta do indicado está confirmada em auth.users
  SELECT email_confirmed_at INTO v_email_confirmed_at
  FROM auth.users
  WHERE id = p_referred_id;

  IF v_email_confirmed_at IS NULL THEN
    -- Se ainda não confirmou o e-mail, não concede nem notifica
    RETURN jsonb_build_object(
      'success', false,
      'error', 'email_not_confirmed',
      'message', 'Conta do indicado ainda aguarda confirmação de e-mail.'
    );
  END IF;

  -- 5. Obtém a pontuação configurada no servidor (fallback seguro = 200)
  SELECT COALESCE(value_int, 200) INTO v_points_amount
  FROM public.app_configs
  WHERE key = 'referral_points_reward'
  LIMIT 1;

  IF v_points_amount IS NULL OR v_points_amount <= 0 THEN
    v_points_amount := 200;
  END IF;

  -- 6. Registra na tabela referrals
  INSERT INTO public.referrals (
    referrer_id,
    referred_id,
    code,
    status,
    points_awarded,
    registered_at
  ) VALUES (
    v_referrer_id,
    p_referred_id,
    v_clean_code,
    'completed',
    v_points_amount,
    NOW()
  )
  RETURNING id INTO v_referral_id;

  -- 7. Registra movimentação no ledger point_transactions para o referrer
  -- Unique constraint (reason, source_id) garante idempotência estrita
  INSERT INTO public.point_transactions (
    user_id,
    amount,
    reason,
    source_id
  ) VALUES (
    v_referrer_id,
    v_points_amount,
    'referral_reward',
    v_referral_id::TEXT
  )
  ON CONFLICT (reason, source_id) DO NOTHING
  RETURNING id INTO v_point_tx_id;

  -- Se por algum motivo o RETURNING foi nulo (conflito prévio), busca o id do crédito existente
  IF v_point_tx_id IS NULL THEN
    SELECT id INTO v_point_tx_id
    FROM public.point_transactions
    WHERE reason = 'referral_reward' AND source_id = v_referral_id::TEXT
    LIMIT 1;
  END IF;

  -- 8. Criação atômica da notificação automática para o indicador (v_referrer_id)
  -- Somente após confirmação do cadastro e crédito gravado no ledger
  -- Textos exatos solicitados pelo usuário:
  -- Título: "Você ganhou pontos! 🎉"
  -- Mensagem com indicação, valor real registrado e identificação
  v_notif_title := 'Você ganhou pontos! 🎉';
  v_notif_message := 'Seu convite foi aceito! Um novo atleta entrou para o Goplay através do seu convite. +' || v_points_amount || ' pontos • Crédito confirmado • Indicar Amigos';

  INSERT INTO public.notifications (
    user_id,
    actor_id,
    type,
    title,
    message,
    link,
    read,
    source_id,
    reason,
    created_at
  ) VALUES (
    v_referrer_id,
    p_referred_id,
    'referral_reward',
    v_notif_title,
    v_notif_message,
    '/my-points',
    false,
    v_point_tx_id::TEXT,
    'referral_reward',
    NOW()
  )
  ON CONFLICT (reason, source_id) DO NOTHING
  RETURNING id INTO v_notification_id;

  RETURN jsonb_build_object(
    'success', true,
    'status', 'completed',
    'referral_id', v_referral_id,
    'point_transaction_id', v_point_tx_id,
    'notification_id', v_notification_id,
    'referrer_id', v_referrer_id,
    'referred_id', p_referred_id,
    'points_awarded', v_points_amount
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;
