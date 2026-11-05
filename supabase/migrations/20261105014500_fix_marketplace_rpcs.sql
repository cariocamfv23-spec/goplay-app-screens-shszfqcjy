-- ============================================================
-- Goplay — Marketplace Unificado 1.0: correção das RPCs
-- A migration 20261104120000 gravou as funções com
-- "RETURNING id INTO v_wallet_tx_ids[1]" (subscript em variável
-- escalar → erro 42804 "cannot subscript type uuid because it
-- does not support subscripting") — o INSERT nem executava.
-- Também regrava admin_grant_wallet_credit para descrever a
-- carteira antes do UPDATE (saldo pós-movimento correto no extrato).
-- Nenhuma tabela, coluna, policy ou trigger é alterado.
-- Idempotente: CREATE OR REPLACE FUNCTION.
-- ============================================================

-- 1. RPC de aquisição: INSERT da carteira com variável escalar
CREATE OR REPLACE FUNCTION public.purchase_store_product(
  p_product_id UUID,
  p_quantity INTEGER DEFAULT 1,
  p_use_goplay_card BOOLEAN DEFAULT false,
  p_use_my_points INTEGER DEFAULT 0,
  p_external_method TEXT DEFAULT NULL,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_product RECORD;
  v_balance_promo INTEGER := 0;
  v_balance_purchased INTEGER := 0;
  v_my_points_balance BIGINT := 0;
  v_rate NUMERIC := 0;
  v_goplay_card_cents INTEGER := 0;
  v_points_to_use INTEGER := 0;
  v_points_cents INTEGER := 0;
  v_external_cents INTEGER := 0;
  v_external_method TEXT;
  v_total INTEGER;
  v_order_id UUID;
  v_order_number TEXT;
  v_wallet_tx_id UUID;
  v_wallet_balance_after_promo INTEGER;
  v_wallet_balance_after_purchased INTEGER;
  v_idem_key TEXT;
  v_existing_order RECORD;
  v_remaining_after_goplay INTEGER;
BEGIN
  -- 1. Autenticação
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated',
      'message', 'Faça login para comprar.');
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 10 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_quantity',
      'message', 'Quantidade inválida (1 a 10).');
  END IF;

  -- 2. Idempotência (proteção contra cobrança duplicada)
  v_idem_key := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  IF v_idem_key IS NOT NULL THEN
    SELECT id, order_number, status, created_at
    INTO v_existing_order
    FROM public.store_orders
    WHERE idempotency_key = v_idem_key AND user_id = v_uid;
    IF v_existing_order.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'order_id', v_existing_order.id,
        'order_number', v_existing_order.order_number,
        'status', v_existing_order.status,
        'created_at', v_existing_order.created_at,
        'message', 'Pedido já processado anteriormente.'
      );
    END IF;
  END IF;

  -- 3. Lock do produto (reserva de estoque)
  SELECT id, name, images, category, price_cents, stock, status,
         available_until, accepted_payment_methods, min_my_points,
         points_conversion_factor
  INTO v_product
  FROM public.store_products
  WHERE id = p_product_id
  FOR UPDATE;

  IF v_product.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'product_not_found',
      'message', 'Produto não encontrado.');
  END IF;

  IF v_product.status <> 'ativo' THEN
    RETURN jsonb_build_object('success', false, 'error', 'product_unavailable',
      'message', 'Este produto não está disponível.');
  END IF;

  IF v_product.available_until IS NOT NULL AND v_product.available_until < now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'product_expired',
      'message', 'Prazo de disponibilidade expirado.');
  END IF;

  IF v_product.stock < p_quantity THEN
    RETURN jsonb_build_object('success', false, 'error', 'out_of_stock',
      'message', 'Estoque insuficiente.');
  END IF;

  -- 4. Total recalculado no servidor
  v_total := v_product.price_cents * p_quantity;

  -- 5. Taxa de conversão (global ou sobrescrita por item)
  v_rate := COALESCE(NULLIF(v_product.points_conversion_factor, '')::NUMERIC,
                     public.get_points_conversion_rate());
  IF v_rate IS NULL OR v_rate <= 0 THEN
    v_rate := 0;
  END IF;

  -- 6. Carteira: saldo real (zero se não existir)
  SELECT promo_balance_cents, purchased_balance_cents
  INTO v_balance_promo, v_balance_purchased
  FROM public.goplay_wallets
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    v_balance_promo := 0;
    v_balance_purchased := 0;
  END IF;

  -- 7. Saldo MyPoints real
  SELECT COALESCE(SUM(amount), 0) INTO v_my_points_balance
  FROM public.point_transactions
  WHERE user_id = v_uid;

  -- 8a. Créditos Cartão Goplay
  IF p_use_goplay_card
     AND v_product.accepted_payment_methods ? 'goplay_card'
     AND (v_balance_promo + v_balance_purchased) > 0 THEN
    v_goplay_card_cents := LEAST(v_total,
                                 v_balance_promo + v_balance_purchased);
  END IF;

  -- 8b. MyPoints (nunca mistura com créditos da carteira)
  IF p_use_my_points > 0
     AND v_product.accepted_payment_methods ? 'my_points'
     AND NOT (v_product.accepted_payment_methods ? 'goplay_card') THEN
    IF v_rate <= 0 THEN
      RETURN jsonb_build_object('success', false, 'error', 'points_conversion_not_configured',
        'message', 'Conversão de pontos ainda não configurada pela administração.');
    END IF;
    IF v_my_points_balance < p_use_my_points THEN
      RETURN jsonb_build_object('success', false, 'error', 'insufficient_points',
        'message', 'Saldo insuficiente de MyPoints.',
        'current_balance', v_my_points_balance);
    END IF;
    IF v_product.min_my_points > 0 AND p_use_my_points < v_product.min_my_points THEN
      RETURN jsonb_build_object('success', false, 'error', 'below_min_points',
        'message', 'Mínimo exigido de pontos para este produto.',
        'required_min_points', v_product.min_my_points);
    END IF;
    v_points_to_use := p_use_my_points;
    v_points_cents := FLOOR(v_points_to_use * v_rate)::INTEGER;
    -- Nunca debitar pontos acima do restante do pedido (evita overpayment)
    v_remaining_after_goplay := v_total - v_goplay_card_cents;
    IF v_points_cents > v_remaining_after_goplay THEN
      v_points_to_use := FLOOR(v_remaining_after_goplay / v_rate)::INTEGER;
      v_points_cents := FLOOR(v_points_to_use * v_rate)::INTEGER;
    END IF;
    IF v_points_to_use < 1 THEN
      v_points_to_use := 0;
      v_points_cents := 0;
    END IF;
  END IF;

  -- 8c. Pagamento externo (preparado, mas sem cobrança real)
  v_external_method := CASE
    WHEN p_external_method IN ('credit_card', 'pix') THEN p_external_method
    ELSE NULL
  END;

  -- 9. Soma das modalidades TEM que cobrir o total
  IF v_goplay_card_cents + v_points_cents + v_external_cents < v_total THEN
    v_external_cents := v_total - v_goplay_card_cents - v_points_cents;
  ELSE
    v_external_cents := 0;
  END IF;

  IF v_external_cents > 0 AND v_external_method IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'external_payment_required',
      'message', 'Saldo insuficiente para cobrir o pedido sem pagamento externo.',
      'missing_cents', v_external_cents);
  END IF;

  IF v_external_cents > 0 THEN
    IF NOT (v_product.accepted_payment_methods ? v_external_method) THEN
      RETURN jsonb_build_object('success', false, 'error', 'method_not_accepted',
        'message', 'Forma de pagamento não aceita por este produto.');
    END IF;
    IF v_balance_promo + v_balance_purchased < v_goplay_card_cents THEN
      RETURN jsonb_build_object('success', false, 'error', 'insufficient_balance',
        'message', 'Saldo de créditos insuficiente.');
    END IF;
  END IF;

  IF v_goplay_card_cents + v_points_cents + v_external_cents > v_total THEN
    v_goplay_card_cents := v_total - v_points_cents;
  END IF;

  -- 10. Estoque decrementado atomicamente
  UPDATE public.store_products
  SET stock = stock - p_quantity,
      status = CASE WHEN stock - p_quantity <= 0 THEN 'esgotado' ELSE status END,
      updated_at = now()
  WHERE id = v_product.id;

  v_order_id := gen_random_uuid();
  v_order_number := public.generate_store_order_number();

  -- 11. Débito da carteira (split promo × purchased)
  IF v_goplay_card_cents > 0 THEN
    INSERT INTO public.goplay_wallets (user_id)
    VALUES (v_uid)
    ON CONFLICT (user_id) DO NOTHING;

    -- Regra: consome primeiro o saldo promocional
    v_wallet_balance_after_promo := v_balance_promo
      - LEAST(v_goplay_card_cents, v_balance_promo);
    v_wallet_balance_after_purchased := v_balance_purchased
      - GREATEST(0, v_goplay_card_cents - v_balance_promo);

    UPDATE public.goplay_wallets
    SET promo_balance_cents = v_wallet_balance_after_promo,
        purchased_balance_cents = v_wallet_balance_after_purchased
    WHERE user_id = v_uid;

    INSERT INTO public.wallet_transactions (
      user_id, wallet_kind, amount_cents, entry_kind, origin,
      reference_id, reference_table, description,
      balance_after_promo_cents, balance_after_purchased_cents
    ) VALUES (
      v_uid,
      CASE
        WHEN v_balance_promo >= v_goplay_card_cents THEN 'promo'
        ELSE 'purchased'
      END,
      -v_goplay_card_cents,
      'spend',
      'store_order',
      v_order_id::TEXT,
      'store_orders',
      'Compra na loja: ' || v_product.name,
      v_wallet_balance_after_promo,
      v_wallet_balance_after_purchased
    ) RETURNING id INTO v_wallet_tx_id;
  END IF;

  -- 12. Débito MyPoints (ledger append-only real)
  IF v_points_to_use > 0 THEN
    INSERT INTO public.point_transactions (
      user_id, amount, reason, source_id
    ) VALUES (
      v_uid, -v_points_to_use, 'store_purchase_points',
      v_order_id::TEXT
    );
  END IF;

  -- 13. Insere o pedido com detalhamento por modalidade
  INSERT INTO public.store_orders (
    id, order_number, user_id, product_id, product_name, product_image,
    product_category, quantity, unit_price_cents, total_cents,
    paid_with_goplay_card_cents, paid_with_my_points, paid_with_external_cents,
    external_payment_method, external_payment_status,
    points_to_cents_rate, status, idempotency_key
  ) VALUES (
    v_order_id, v_order_number, v_uid, v_product.id, v_product.name,
    COALESCE(v_product.images->>0, ''),
    v_product.category,
    p_quantity, v_product.price_cents, v_total,
    v_goplay_card_cents, v_points_to_use, v_external_cents,
    v_external_method,
    CASE WHEN v_external_cents > 0 THEN 'pending' ELSE 'not_required' END,
    v_rate, 'reservado', v_idem_key
  );

  -- 14. Registra evento inicial
  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order_id, NULL, 'reservado', v_uid, 'Pedido criado (reservado).');

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_total,
    'paid_with_goplay_card_cents', v_goplay_card_cents,
    'paid_with_my_points', v_points_to_use,
    'paid_with_external_cents', v_external_cents,
    'external_payment_method', v_external_method,
    'external_payment_status',
      CASE WHEN v_external_cents > 0 THEN 'pending' ELSE 'not_required' END,
    'status', 'reservado',
    'message', 'Pedido registrado. Aguardando confirmação de pagamento externo.'
  );
END;
$$;

-- 2. Estorno admin: mesmo defeito de subscript + saldo pós-estorno correto
CREATE OR REPLACE FUNCTION public.admin_refund_store_order(
  p_order_id UUID,
  p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_order RECORD;
  v_wallet_before RECORD;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'permission_denied',
      'message', 'Acesso restrito a administradores.');
  END IF;

  SELECT * INTO v_order FROM public.store_orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_found',
      'message', 'Pedido não encontrado.');
  END IF;

  IF v_order.status NOT IN ('reservado', 'confirmado') THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_refundable',
      'message', 'Pedido não pode ser estornado neste status.');
  END IF;

  -- Devolve estoque
  UPDATE public.store_products
  SET stock = stock + v_order.quantity,
      status = CASE WHEN status = 'esgotado' AND stock + v_order.quantity > 0
                    THEN 'ativo' ELSE status END,
      updated_at = now()
  WHERE id = v_order.product_id;

  -- Estorno dos créditos (para o mesmo wallet_kind debitado)
  IF v_order.paid_with_goplay_card_cents > 0 THEN
    SELECT promo_balance_cents, purchased_balance_cents
    INTO v_wallet_before
    FROM public.goplay_wallets WHERE user_id = v_order.user_id FOR UPDATE;

    UPDATE public.goplay_wallets
    SET promo_balance_cents = promo_balance_cents + v_order.paid_with_goplay_card_cents
    WHERE user_id = v_order.user_id;

    INSERT INTO public.wallet_transactions (
      user_id, wallet_kind, amount_cents, entry_kind, origin,
      reference_id, reference_table, description,
      balance_after_promo_cents, balance_after_purchased_cents
    ) VALUES (
      v_order.user_id, 'promo', v_order.paid_with_goplay_card_cents,
      'refund', 'store_order', v_order.id::TEXT, 'store_orders',
      'Estorno: ' || v_order.order_number,
      v_wallet_before.promo_balance_cents + v_order.paid_with_goplay_card_cents,
      v_wallet_before.purchased_balance_cents
    );
  END IF;

  -- Estorno dos MyPoints (ledger real)
  IF v_order.paid_with_my_points > 0 THEN
    INSERT INTO public.point_transactions (
      user_id, amount, reason, source_id
    ) VALUES (
      v_order.user_id, v_order.paid_with_my_points,
      'store_purchase_points_refund', v_order.id::TEXT
    );
  END IF;

  UPDATE public.store_orders
  SET status = 'estornado',
      external_payment_status = CASE
        WHEN external_payment_method IS NOT NULL THEN 'refunded'
        ELSE external_payment_status END,
      updated_at = now()
  WHERE id = v_order.id;

  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order.id, v_order.status, 'estornado', v_admin_id, p_note);

  RETURN jsonb_build_object('success', true, 'order_id', v_order.id,
    'order_number', v_order.order_number, 'status', 'estornado',
    'message', 'Pedido estornado com sucesso.');
END;
$$;

-- 3. Concessão admin: extrato com saldo DEPOIS da concessão
CREATE OR REPLACE FUNCTION public.admin_grant_wallet_credit(
  p_target_user_id UUID,
  p_amount_cents INTEGER,
  p_description TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_wallet RECORD;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'permission_denied',
      'message', 'Acesso restrito a administradores.');
  END IF;

  IF p_amount_cents IS NULL OR p_amount_cents <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_amount',
      'message', 'Valor deve ser positivo.');
  END IF;

  INSERT INTO public.goplay_wallets (user_id) VALUES (p_target_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  UPDATE public.goplay_wallets
  SET promo_balance_cents = promo_balance_cents + p_amount_cents
  WHERE user_id = p_target_user_id
  RETURNING * INTO v_wallet;

  INSERT INTO public.wallet_transactions (
    user_id, wallet_kind, amount_cents, entry_kind, origin,
    reference_id, reference_table, description,
    balance_after_promo_cents, balance_after_purchased_cents
  ) VALUES (
    p_target_user_id, 'promo', p_amount_cents, 'grant_promo', 'admin_grant',
    gen_random_uuid()::TEXT, 'admin_grants',
    COALESCE(NULLIF(p_description, ''), 'Concessão de crédito promocional'),
    v_wallet.promo_balance_cents, v_wallet.purchased_balance_cents
  );

  RETURN jsonb_build_object('success', true,
    'user_id', p_target_user_id,
    'promo_balance_cents', v_wallet.promo_balance_cents,
    'message', 'Crédito promocional concedido.');
END;
$$;
