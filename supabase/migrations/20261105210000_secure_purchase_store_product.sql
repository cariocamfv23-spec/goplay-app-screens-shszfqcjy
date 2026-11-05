-- ============================================================
-- Goplay — Correção P1 de Segurança: purchase_store_product
--
-- CONTEXTO: Auditoria 3.2A identificou que a RPC purchase_store_product
-- aceitava modalidades de pagamento externas ('pix', 'credit_card'),
-- reservando pedido e decrementando estoque sem que exista gateway
-- de pagamento ativo ou webhook de confirmação.
--
-- OBJETIVO DESTE PATCH:
-- 1. Recusar imediatamente qualquer modalidade externa ('pix', 'credit_card',
--    ou qualquer valor não nulo em p_external_method), ANTES de:
--    - Inspecionar ou travar produto (FOR UPDATE);
--    - Reservar ou decrementar estoque;
--    - Criar linhas em store_orders ou store_order_events;
--    - Debitar carteira (goplay_wallets) ou MyPoints (point_transactions).
-- 2. Recusar compras em que os saldos internos válidos (Cartão Goplay +
--    MyPoints permitidos) não cubram o valor total do pedido (isto é,
--    qualquer necessidade de pagamento externo é rejeitada).
-- 3. Preservar integralmente as modalidades internas:
--    - Cartão Goplay (goplay_card) com split promo x purchased;
--    - MyPoints (quando configurado e permitido no produto);
--    - Ordem de prioridade em pagamentos combinados: MyPoints aplicados
--      primeiro para abater o valor, Cartão Goplay cobre o restante;
--    - Idempotência preservada;
--    - Validação de quantidade (1 a 10);
--    - Demais RPCs (redeem_reward, admin_refund, ledger, etc.) intocadas.
--
-- PLANO DE REVERSÃO:
-- Caso necessário reverter no futuro quando um gateway real (ex: Mercado Pago)
-- for conectado com webhooks, basta reaplicar a definição da migration
-- 20261105014500 que aceitava p_external_method.
-- ============================================================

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
  v_total INTEGER;
  v_order_id UUID;
  v_order_number TEXT;
  v_wallet_tx_id UUID;
  v_wallet_balance_after_promo INTEGER;
  v_wallet_balance_after_purchased INTEGER;
  v_idem_key TEXT;
  v_existing_order RECORD;
  v_remaining_after_points INTEGER;
  v_normalized_external TEXT;
BEGIN
  -- 1. Autenticação imediata
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'unauthenticated',
      'message', 'Faça login para comprar.'
    );
  END IF;

  -- 2. Recusa imediata de qualquer modalidade externa ANTES de qualquer lock,
  --    reserva de estoque, criação de pedido ou débito de saldos.
  v_normalized_external := NULLIF(TRIM(COALESCE(p_external_method, '')), '');
  IF v_normalized_external IS NOT NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'external_payment_disabled',
      'message', 'Pagamentos externos (Pix / Cartão de Crédito) ainda não estão habilitados na Loja Goplay. Utilize saldo do Cartão Goplay ou MyPoints quando disponível.'
    );
  END IF;

  -- 3. Validação de quantidade
  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 10 THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'invalid_quantity',
      'message', 'Quantidade inválida (1 a 10).'
    );
  END IF;

  -- 4. Idempotência (proteção contra cobrança duplicada)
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

  -- 5. Lock do produto (validação de estoque e disponibilidade)
  SELECT id, name, images, category, price_cents, stock, status,
         available_until, accepted_payment_methods, min_my_points,
         points_conversion_factor
  INTO v_product
  FROM public.store_products
  WHERE id = p_product_id
  FOR UPDATE;

  IF v_product.id IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'product_not_found',
      'message', 'Produto não encontrado.'
    );
  END IF;

  IF v_product.status <> 'ativo' THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'product_unavailable',
      'message', 'Este produto não está disponível.'
    );
  END IF;

  IF v_product.available_until IS NOT NULL AND v_product.available_until < now() THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'product_expired',
      'message', 'Prazo de disponibilidade expirado.'
    );
  END IF;

  IF v_product.stock < p_quantity THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'out_of_stock',
      'message', 'Estoque insuficiente.'
    );
  END IF;

  -- 6. Total recalculado no servidor
  v_total := v_product.price_cents * p_quantity;

  -- 7. Taxa de conversão de MyPoints (global ou sobrescrita pelo produto)
  v_rate := COALESCE(NULLIF(v_product.points_conversion_factor, '')::NUMERIC,
                     public.get_points_conversion_rate());
  IF v_rate IS NULL OR v_rate <= 0 THEN
    v_rate := 0;
  END IF;

  -- 8. Carteira: saldo real (zero se não existir)
  SELECT promo_balance_cents, purchased_balance_cents
  INTO v_balance_promo, v_balance_purchased
  FROM public.goplay_wallets
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    v_balance_promo := 0;
    v_balance_purchased := 0;
  END IF;

  -- 9. Saldo MyPoints real
  SELECT COALESCE(SUM(amount), 0) INTO v_my_points_balance
  FROM public.point_transactions
  WHERE user_id = v_uid;

  -- 10a. MyPoints (quando habilitado no produto e taxa configurada)
  -- Ordem de alocação consistente com a implementação original da migração 20261105014500:
  -- MyPoints abatem o total primeiro, Cartão Goplay cobre a diferença.
  IF p_use_my_points > 0
     AND v_product.accepted_payment_methods ? 'my_points' THEN
    IF v_rate <= 0 THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'points_conversion_not_configured',
        'message', 'Conversão de pontos ainda não configurada pela administração.'
      );
    END IF;
    IF v_my_points_balance < p_use_my_points THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'insufficient_points',
        'message', 'Saldo insuficiente de MyPoints.',
        'current_balance', v_my_points_balance
      );
    END IF;
    IF v_product.min_my_points > 0 AND p_use_my_points < v_product.min_my_points THEN
      RETURN jsonb_build_object(
        'success', false,
        'error', 'below_min_points',
        'message', 'Mínimo exigido de pontos para este produto.',
        'required_min_points', v_product.min_my_points
      );
    END IF;
    v_points_to_use := p_use_my_points;
    v_points_cents := FLOOR(v_points_to_use * v_rate)::INTEGER;

    -- Não debitar pontos além do total do pedido
    IF v_points_cents > v_total THEN
      v_points_to_use := FLOOR(v_total / v_rate)::INTEGER;
      v_points_cents := FLOOR(v_points_to_use * v_rate)::INTEGER;
    END IF;
    IF v_points_to_use < 1 THEN
      v_points_to_use := 0;
      v_points_cents := 0;
    END IF;
  END IF;

  -- 10b. Créditos Cartão Goplay (cobre o restante do pedido)
  v_remaining_after_points := v_total - v_points_cents;
  IF p_use_goplay_card
     AND v_product.accepted_payment_methods ? 'goplay_card'
     AND (v_balance_promo + v_balance_purchased) > 0
     AND v_remaining_after_points > 0 THEN
    v_goplay_card_cents := LEAST(v_remaining_after_points, v_balance_promo + v_balance_purchased);
  END IF;

  -- 11. Validação de cobertura integral pelos métodos internos.
  -- Se o total coberto por créditos da carteira + MyPoints for inferior ao total,
  -- recusa imediatamente sem decrementar estoque nem criar pedido pendente.
  IF v_goplay_card_cents + v_points_cents < v_total THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'insufficient_internal_balance',
      'message', 'Saldo insuficiente para cobrir o pedido integralmente com saldo do Cartão Goplay ou MyPoints. Pagamentos externos ainda não estão habilitados.',
      'missing_cents', v_total - (v_goplay_card_cents + v_points_cents)
    );
  END IF;

  -- Ajuste defensivo contra overpayment com cartão
  IF v_goplay_card_cents + v_points_cents > v_total THEN
    v_goplay_card_cents := v_total - v_points_cents;
  END IF;

  -- 12. Estoque decrementado atomicamente
  UPDATE public.store_products
  SET stock = stock - p_quantity,
      status = CASE WHEN stock - p_quantity <= 0 THEN 'esgotado' ELSE status END,
      updated_at = now()
  WHERE id = v_product.id;

  v_order_id := gen_random_uuid();
  v_order_number := public.generate_store_order_number();

  -- 13. Débito da carteira (split promo x purchased)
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

  -- 14. Débito MyPoints (ledger append-only real)
  IF v_points_to_use > 0 THEN
    INSERT INTO public.point_transactions (
      user_id, amount, reason, source_id
    ) VALUES (
      v_uid, -v_points_to_use, 'store_purchase_points',
      v_order_id::TEXT
    );
  END IF;

  -- 15. Insere o pedido como confirmado (já coberto 100% internamente)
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
    v_goplay_card_cents, v_points_to_use, 0,
    NULL,
    'not_required',
    v_rate, 'confirmado', v_idem_key
  );

  -- 16. Registra evento inicial
  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order_id, NULL, 'confirmado', v_uid, 'Pedido confirmado com saldo interno (Cartão Goplay / MyPoints).');

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_total,
    'paid_with_goplay_card_cents', v_goplay_card_cents,
    'paid_with_my_points', v_points_to_use,
    'paid_with_external_cents', 0,
    'external_payment_method', NULL,
    'external_payment_status', 'not_required',
    'status', 'confirmado',
    'message', 'Pedido confirmado com sucesso!'
  );
END;
$$;
