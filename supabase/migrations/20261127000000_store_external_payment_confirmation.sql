-- ============================================================================
-- ETAPA C/D (fechamento) — Loja Oficial GoPlay: pagamento externo via MP
--
-- 1. create_reserved_store_order: cria o pedido com status 'reservado' +
--    external_payment_status 'pending' ANTES da confirmação financeira.
--    Estoque NÃO é decrementado aqui (só na confirmação legítima ou na
--    compra interna que já funciona). Valores SEMPRE recalculados do banco.
-- 2. confirm_store_external_payment: confirmação IDEMPOTENTE chamada apenas
--    pela edge function mercadopago-webhook (via service role, depois de
--    assinatura HMAC válida + consulta na API oficial do MP + checagem de
--    correspondência pedido↔valor↔moeda↔referência).
-- 3. release_reserved_store_order: libera o pedido (recusado/expirado/
--    cancelado) sem mexer em estoque ou carteira — nada foi debitado.
--
-- PRESERVAÇÃO: purchase_store_product (fluxo Cartão Goplay / MyPoints),
-- admin_refund_store_order e admin_cancel_store_order NÃO são tocadas.
-- Nenhum crédito promocional, saldo ou conversão de pontos é criado aqui.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Criação do pedido reservado (chamada pelo frontend autenticado)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_reserved_store_order(
  p_product_id UUID,
  p_quantity INTEGER DEFAULT 1,
  p_external_method TEXT DEFAULT 'pix',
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
  v_total INTEGER;
  v_order_id UUID;
  v_order_number TEXT;
  v_idem_key TEXT;
  v_existing RECORD;
  v_method TEXT;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated',
      'message', 'Faça login para comprar.');
  END IF;

  IF p_quantity IS NULL OR p_quantity < 1 OR p_quantity > 10 THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_quantity',
      'message', 'Quantidade inválida (1 a 10).');
  END IF;

  v_method := NULLIF(TRIM(COALESCE(p_external_method, '')), '');
  IF v_method NOT IN ('pix', 'credit_card') THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_external_method',
      'message', 'Método externo inválido (use pix ou credit_card).');
  END IF;

  -- Idempotência: mesma chave devolve o MESMO pedido, sem criar outro
  v_idem_key := NULLIF(TRIM(COALESCE(p_idempotency_key, '')), '');
  IF v_idem_key IS NOT NULL THEN
    SELECT id, order_number, status, external_payment_status
    INTO v_existing
    FROM public.store_orders
    WHERE idempotency_key = v_idem_key AND user_id = v_uid;
    IF v_existing.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'order_id', v_existing.id,
        'order_number', v_existing.order_number,
        'status', v_existing.status,
        'external_payment_status', v_existing.external_payment_status,
        'message', 'Pedido já processado anteriormente.'
      );
    END IF;
  END IF;

  -- Produto: validação e total SEMPRE recalculados no servidor
  SELECT id, name, images, category, price_cents, stock, status, available_until,
         accepted_payment_methods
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

  IF NOT (v_product.accepted_payment_methods ? 'external') THEN
    RETURN jsonb_build_object('success', false, 'error', 'external_not_accepted',
      'message', 'Este produto não aceita pagamento externo (Pix / cartão).');
  END IF;

  v_total := v_product.price_cents * p_quantity;

  v_order_id := gen_random_uuid();
  v_order_number := public.generate_store_order_number();

  -- Pedido 'reservado': NADA de estoque, carteira ou ledger é movimentado.
  INSERT INTO public.store_orders (
    id, order_number, user_id, product_id, product_name, product_image,
    product_category, quantity, unit_price_cents, total_cents,
    paid_with_goplay_card_cents, paid_with_my_points, paid_with_external_cents,
    external_payment_method, external_payment_status, external_payment_ref,
    points_to_cents_rate, status, idempotency_key
  ) VALUES (
    v_order_id, v_order_number, v_uid, v_product.id, v_product.name,
    COALESCE(v_product.images->>0, ''),
    v_product.category,
    p_quantity, v_product.price_cents, v_total,
    0, 0, 0,
    v_method, 'pending', 'store_order:' || v_order_number,
    0, 'reservado', v_idem_key
  );

  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order_id, NULL, 'reservado', v_uid,
    'Pedido reservado aguardando pagamento externo (' || v_method || '). Estoque ainda não debitado.');

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'total_cents', v_total,
    'external_payment_method', v_method,
    'external_payment_status', 'pending',
    'status', 'reservado',
    'message', 'Pedido reservado. Conclua o pagamento para confirmar.'
  );
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. Confirmação IDEMPOTENTE (chamada SOMENTE pelo webhook, service role)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.confirm_store_external_payment(
  p_order_id UUID,
  p_payment_id TEXT,
  p_expected_total_cents INTEGER,
  p_expected_currency TEXT DEFAULT 'BRL',
  p_status TEXT DEFAULT 'approved',
  p_paid_at TIMESTAMPTZ DEFAULT NULL,
  p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_order RECORD;
  v_paid_at TIMESTAMPTZ := COALESCE(p_paid_at, now());
BEGIN
  IF p_order_id IS NULL OR p_payment_id IS NULL OR p_payment_id = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_input',
      'message', 'Parâmetros obrigatórios ausentes.');
  END IF;

  SELECT * INTO v_order FROM public.store_orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_found',
      'message', 'Pedido não encontrado.');
  END IF;

  -- CORRESPONDÊNCIA: o valor confirmado tem de bater com o pedido no banco.
  IF p_expected_total_cents IS NULL OR p_expected_total_cents <> v_order.total_cents THEN
    RETURN jsonb_build_object('success', false, 'error', 'amount_mismatch',
      'message', 'Valor do pagamento não corresponde ao pedido.',
      'expected_cents', v_order.total_cents,
      'received_cents', p_expected_total_cents);
  END IF;

  IF COALESCE(p_expected_currency, 'BRL') <> 'BRL' THEN
    RETURN jsonb_build_object('success', false, 'error', 'currency_mismatch',
      'message', 'Moeda do pagamento não corresponde (esperado BRL).');
  END IF;

  -- IDEMPOTÊNCIA (antes de qualquer movimentação):
  -- a. mesmo pagamento já confirmou este pedido → nada a fazer
  IF v_order.external_payment_id = p_payment_id
     AND v_order.status = 'confirmado'
     AND v_order.external_payment_status = 'paid' THEN
    RETURN jsonb_build_object('success', true, 'already_confirmed', true,
      'order_id', v_order.id, 'order_number', v_order.order_number,
      'status', 'confirmado',
      'message', 'Notificação duplicada: pedido já confirmado por este pagamento.');
  END IF;

  -- b. pedido confirmado por OUTRO pagamento → recusa (nunca reconfirma)
  IF v_order.status = 'confirmado' THEN
    RETURN jsonb_build_object('success', false, 'error', 'already_paid_other_payment',
      'message', 'Pedido já foi confirmado por outro pagamento.',
      'existing_payment_id', v_order.external_payment_id);
  END IF;

  -- c. pagamento já usado em OUTRO pedido → recusa (índice único reforça)
  IF EXISTS (
    SELECT 1 FROM public.store_orders
    WHERE external_payment_id = p_payment_id AND id <> p_order_id
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'payment_already_used',
      'message', 'Pagamento já vinculado a outro pedido.');
  END IF;

  -- Estado legítimo para confirmar: reservado + pending (nunca cancelado/estornado)
  IF v_order.status <> 'reservado' OR v_order.external_payment_status <> 'pending' THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_awaiting_payment',
      'message', 'Pedido não está aguardando pagamento externo.',
      'status', v_order.status,
      'external_payment_status', v_order.external_payment_status);
  END IF;

  -- Confirmação: transição atômica + vínculo do pagamento
  UPDATE public.store_orders
  SET status = 'confirmado',
      external_payment_status = 'paid',
      external_payment_id = p_payment_id,
      external_paid_at = v_paid_at,
      updated_at = now()
  WHERE id = v_order.id;

  -- Estoque é debitado SÓ agora (uma única vez — idempotência acima protege)
  UPDATE public.store_products
  SET stock = stock - v_order.quantity,
      status = CASE WHEN stock - v_order.quantity <= 0 THEN 'esgotado' ELSE status END,
      updated_at = now()
  WHERE id = v_order.product_id;

  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order.id, 'reservado', 'confirmado', v_order.user_id,
    'Pagamento externo confirmado (MP ' || p_payment_id || ', ' ||
    COALESCE(NULLIF(TRIM(p_note), ''), 'assinatura validada + API MP consultada') || ').');

  RETURN jsonb_build_object('success', true, 'already_confirmed', false,
    'order_id', v_order.id, 'order_number', v_order.order_number,
    'status', 'confirmado', 'external_payment_status', 'paid',
    'external_payment_id', p_payment_id,
    'message', 'Pedido confirmado com pagamento externo.');
END;
$$;

-- ---------------------------------------------------------------------------
-- 3. Liberação do pedido (recusado / expirado / cancelado no gateway)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.release_reserved_store_order(
  p_order_id UUID,
  p_terminal_status TEXT DEFAULT 'cancelado',
  p_payment_id TEXT DEFAULT NULL,
  p_note TEXT DEFAULT ''
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_order RECORD;
  v_ext_status TEXT;
BEGIN
  IF p_terminal_status NOT IN ('cancelado') THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_terminal_status',
      'message', 'Status terminal inválido (use cancelado).');
  END IF;

  SELECT * INTO v_order FROM public.store_orders WHERE id = p_order_id FOR UPDATE;
  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_found',
      'message', 'Pedido não encontrado.');
  END IF;

  -- Idempotência: já liberado → nada a fazer
  IF v_order.status = 'cancelado' THEN
    RETURN jsonb_build_object('success', true, 'already_cancelled', true,
      'order_id', v_order.id, 'status', 'cancelado',
      'message', 'Pedido já estava liberado.');
  END IF;

  -- Recusado/cancelado só libera pedidos ainda aguardando pagamento.
  IF v_order.status <> 'reservado' THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_releasable',
      'message', 'Pedido não está aguardando pagamento.',
      'status', v_order.status);
  END IF;

  v_ext_status := CASE
    WHEN COALESCE(p_payment_id, '') <> '' THEN 'refused'
    ELSE 'cancelled'
  END;

  UPDATE public.store_orders
  SET status = 'cancelado',
      external_payment_status = v_ext_status,
      updated_at = now()
  WHERE id = v_order.id;

  -- Estoque não foi debitado na reserva: nada a devolver. Ledger intocado.
  INSERT INTO public.store_order_events (order_id, previous_status, new_status, changed_by, note)
  VALUES (v_order.id, 'reservado', 'cancelado', v_order.user_id,
    'Pedido liberado: pagamento externo não aprovado. ' ||
    COALESCE(NULLIF(TRIM(p_note), ''), '') || ' Estoque e carteira intocados.');

  RETURN jsonb_build_object('success', true, 'already_cancelled', false,
    'order_id', v_order.id, 'order_number', v_order.order_number,
    'status', 'cancelado', 'external_payment_status', v_ext_status,
    'message', 'Pedido liberado sem movimentação de estoque ou carteira.');
END;
$$;

-- ---------------------------------------------------------------------------
-- 4. Webhook precisa chamar as RPCs via service role (bypass de RLS legítimo
--    do servidor), mas o chamador HTTP anônimo NÃO pode executá-las:
--    revogamos EXECUTE público e concedemos apenas ao service_role.
-- ---------------------------------------------------------------------------
REVOKE EXECUTE ON FUNCTION public.create_reserved_store_order(uuid, integer, text, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.confirm_store_external_payment(uuid, text, integer, text, text, timestamptz, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.release_reserved_store_order(uuid, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_reserved_store_order(uuid, integer, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.confirm_store_external_payment(uuid, text, integer, text, text, timestamptz, text) TO service_role;
GRANT EXECUTE ON FUNCTION public.release_reserved_store_order(uuid, text, text, text) TO service_role;
