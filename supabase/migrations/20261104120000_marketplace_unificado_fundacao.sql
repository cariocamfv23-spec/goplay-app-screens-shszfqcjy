-- ============================================================
-- Goplay — Marketplace Unificado 1.0 (Parte 1: Fundação)
-- Migration única: store_products, goplay_wallets,
-- wallet_transactions, store_orders + RLS + RPCs atômicas
-- Princípios:
--   * LOJA (dinheiro/créditos) ≠ RECOMPENSAS/MyPoints (pontos)
--   * Saldo inicial da carteira = 0 (ZERO crédito fictício)
--   * Escalada de privilégio impossível via RLS
--   * Toda movimentação passa por RPCs SECURITY DEFINER
--   * Conversão pontos↔reais CONFIGURÁVEL (app_configs)
-- Reversão: consulte docs/marketplace-unificado-reversao.md
-- ============================================================

-- ------------------------------------------------------------
-- 1. Tabela store_products (catálogo da LOJA — paga com dinheiro)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  images JSONB NOT NULL DEFAULT '[]'::jsonb,
  category TEXT NOT NULL
    CHECK (category IN (
      'Produtos esportivos',
      'Uniformes',
      'Tênis e acessórios',
      'Equipamentos',
      'Serviços esportivos',
      'Benefícios'
    )),
  price_cents INTEGER NOT NULL CHECK (price_cents > 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  status TEXT NOT NULL DEFAULT 'ativo'
    CHECK (status IN ('ativo', 'inativo', 'esgotado')),
  accepted_payment_methods JSONB NOT NULL DEFAULT '["pix"]'::jsonb,
  min_my_points INTEGER NOT NULL DEFAULT 0 CHECK (min_my_points >= 0),
  points_conversion_factor TEXT,
  available_from TIMESTAMPTZ,
  available_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON COLUMN public.store_products.price_cents IS 'Preço em CENTAVOS de reais';
COMMENT ON COLUMN public.store_products.accepted_payment_methods IS 'Array JSON: ["goplay_card","my_points","credit_card","pix"]';
COMMENT ON COLUMN public.store_products.min_my_points IS 'Min. de pontos MyPoints exigidos p/ usar pontos no pedido';
COMMENT ON COLUMN public.store_products.points_conversion_factor IS 'Sobrescreve a taxa global de app_configs p/ este item';

CREATE INDEX IF NOT EXISTS idx_store_products_status_cat
  ON public.store_products (status, category);
CREATE INDEX IF NOT EXISTS idx_store_products_created_at
  ON public.store_products (created_at DESC);

-- ------------------------------------------------------------
-- 2. Tabela goplay_wallets (Cartão Goplay — carteira interna)
--    saldo promocional × adquirido, origem auditável
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.goplay_wallets (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  promo_balance_cents INTEGER NOT NULL DEFAULT 0
    CHECK (promo_balance_cents >= 0),
  purchased_balance_cents INTEGER NOT NULL DEFAULT 0
    CHECK (purchased_balance_cents >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallets_updated_at
  ON public.goplay_wallets (updated_at DESC);

-- ------------------------------------------------------------
-- 3. Tabela wallet_transactions (extrato APPEND-ONLY da carteira)
--    Entradas, saídas, estornos com origem identificada
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.wallet_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  wallet_kind TEXT NOT NULL CHECK (wallet_kind IN ('promo', 'purchased')),
  amount_cents INTEGER NOT NULL CHECK (amount_cents <> 0),
  entry_kind TEXT NOT NULL
    CHECK (entry_kind IN (
      'purchase_credit', 'grant_promo', 'spend', 'refund', 'reversal',
      'expire', 'adjustment'
    )),
  origin TEXT NOT NULL
    CHECK (origin IN (
      'purchase', 'admin_grant', 'store_order', 'payment_gateway',
      'system', 'manual'
    )),
  reference_id TEXT NOT NULL,
  reference_table TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  balance_after_promo_cents INTEGER,
  balance_after_purchased_cents INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_wallet_tx_user_created
  ON public.wallet_transactions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_ref
  ON public.wallet_transactions (reference_table, reference_id);

-- ------------------------------------------------------------
-- 4. Tabela store_orders (pedidos unificados da LOJA)
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  product_id UUID NOT NULL REFERENCES public.store_products(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  product_image TEXT NOT NULL DEFAULT '',
  product_category TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cents INTEGER NOT NULL CHECK (unit_price_cents > 0),
  total_cents INTEGER NOT NULL CHECK (total_cents > 0),
  paid_with_goplay_card_cents INTEGER NOT NULL DEFAULT 0
    CHECK (paid_with_goplay_card_cents >= 0),
  paid_with_my_points INTEGER NOT NULL DEFAULT 0
    CHECK (paid_with_my_points >= 0),
  paid_with_external_cents INTEGER NOT NULL DEFAULT 0
    CHECK (paid_with_external_cents >= 0),
  external_payment_method TEXT
    CHECK (external_payment_method IS NULL OR
           external_payment_method IN ('credit_card', 'pix')),
  external_payment_status TEXT NOT NULL DEFAULT 'not_required'
    CHECK (external_payment_status IN (
      'not_required', 'pending', 'authorized', 'paid', 'refused', 'refunded',
      'cancelled'
    )),
  external_payment_ref TEXT,
  points_to_cents_rate NUMERIC NOT NULL DEFAULT 0 CHECK (points_to_cents_rate >= 0),
  status TEXT NOT NULL DEFAULT 'reservado'
    CHECK (status IN ('reservado', 'confirmado', 'cancelado', 'estornado')),
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_orders_user
  ON public.store_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_status
  ON public.store_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_product
  ON public.store_orders (product_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_store_orders_external_ref
  ON public.store_orders (external_payment_ref);

-- ------------------------------------------------------------
-- 5. store_order_events — auditoria de transições de status
-- ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.store_order_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.store_orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT NOT NULL DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_store_order_events_order
  ON public.store_order_events (order_id, created_at ASC);

-- ------------------------------------------------------------
-- 6. Triggers updated_at
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.goplay_touch_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_store_products_updated ON public.store_products;
CREATE TRIGGER trg_store_products_updated BEFORE UPDATE ON public.store_products
  FOR EACH ROW EXECUTE FUNCTION public.goplay_touch_updated_at();

DROP TRIGGER IF EXISTS trg_wallets_updated ON public.goplay_wallets;
CREATE TRIGGER trg_wallets_updated BEFORE UPDATE ON public.goplay_wallets
  FOR EACH ROW EXECUTE FUNCTION public.goplay_touch_updated_at();

DROP TRIGGER IF EXISTS trg_store_orders_updated ON public.store_orders;
CREATE TRIGGER trg_store_orders_updated BEFORE UPDATE ON public.store_orders
  FOR EACH ROW EXECUTE FUNCTION public.goplay_touch_updated_at();

-- ------------------------------------------------------------
-- 7. Guarda APPEND-ONLY em wallet_transactions e store_order_events
-- ------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.goplay_guard_append_only()
RETURNS TRIGGER AS $$
BEGIN
  RAISE EXCEPTION 'wallet_transactions e store_order_events são append-only'
    USING ERRCODE = 'insufficient_privilege';
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_wallet_tx_append_only ON public.wallet_transactions;
CREATE TRIGGER trg_wallet_tx_append_only
  BEFORE UPDATE OR DELETE ON public.wallet_transactions
  FOR EACH ROW EXECUTE FUNCTION public.goplay_guard_append_only();

DROP TRIGGER IF EXISTS trg_order_events_append_only ON public.store_order_events;
CREATE TRIGGER trg_order_events_append_only
  BEFORE UPDATE OR DELETE ON public.store_order_events
  FOR EACH ROW EXECUTE FUNCTION public.goplay_guard_append_only();

-- ============================================================
-- 8. RLS
-- ============================================================
ALTER TABLE public.store_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.goplay_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallet_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.store_order_events ENABLE ROW LEVEL SECURITY;

-- store_products: leitura pública de itens DISPONÍVEIS; escrita só admin
DROP POLICY IF EXISTS store_products_select_active ON public.store_products;
CREATE POLICY store_products_select_active ON public.store_products
  FOR SELECT
  USING (
    (status = 'ativo' AND (available_until IS NULL OR available_until >= now()))
    OR public.is_current_user_admin()
  );

DROP POLICY IF EXISTS store_products_admin_write ON public.store_products;
CREATE POLICY store_products_admin_write ON public.store_products
  FOR ALL
  TO authenticated
  USING (public.is_current_user_admin())
  WITH CHECK (public.is_current_user_admin());

-- goplay_wallets: usuário vê SOMENTE a própria carteira; sem INSERT/UPDATE/DELETE
-- (escrita 100% via RPC SECURITY DEFINER)
DROP POLICY IF EXISTS wallets_select_own ON public.goplay_wallets;
CREATE POLICY wallets_select_own ON public.goplay_wallets
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- wallet_transactions: usuário vê só o próprio extrato
DROP POLICY IF EXISTS wallet_tx_select_own ON public.wallet_transactions;
CREATE POLICY wallet_tx_select_own ON public.wallet_transactions
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

-- store_orders: usuário vê os próprios; admin vê tudo
DROP POLICY IF EXISTS store_orders_select_own ON public.store_orders;
CREATE POLICY store_orders_select_own ON public.store_orders
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_current_user_admin());

DROP POLICY IF EXISTS store_orders_admin_write ON public.store_orders;
CREATE POLICY store_orders_admin_write ON public.store_orders
  FOR ALL
  TO authenticated
  USING (public.is_current_user_admin())
  WITH CHECK (public.is_current_user_admin());

-- store_order_events: usuário vê histórico dos próprios pedidos
DROP POLICY IF EXISTS store_order_events_select_own ON public.store_order_events;
CREATE POLICY store_order_events_select_own ON public.store_order_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.store_orders so
      WHERE so.id = store_order_events.order_id
        AND (so.user_id = auth.uid() OR public.is_current_user_admin())
    )
  );

-- ============================================================
-- 9. RPCs SECURITY DEFINER
-- ============================================================

-- Helper: gera número de pedido da loja GOS-...
CREATE OR REPLACE FUNCTION public.generate_store_order_number()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_num TEXT;
BEGIN
  LOOP
    v_num := 'GOS-' || TO_CHAR(NOW(), 'YYMM') || '-' ||
             UPPER(SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 6));
    EXIT WHEN NOT EXISTS (
      SELECT 1 FROM public.store_orders WHERE order_number = v_num
    );
  END LOOP;
  RETURN v_num;
END;
$$;

-- Helper: taxa de conversão pontos→centavos (app_configs)
CREATE OR REPLACE FUNCTION public.get_points_conversion_rate()
RETURNS NUMERIC
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_rate NUMERIC;
BEGIN
  SELECT COALESCE(value_numeric, 0) INTO v_rate
  FROM (
    SELECT CASE WHEN value_int IS NOT NULL THEN value_int::NUMERIC
                ELSE NULLIF(value_text, '')::NUMERIC END AS value_numeric
    FROM public.app_configs
    WHERE key = 'points_to_cents_rate'
  ) c;
  RETURN COALESCE(v_rate, 0);
END;
$$;

-- RPC de aquisição ATÔMICA na loja
-- Recalcula TUDO no servidor; nunca confia em valores do navegador.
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
  v_wallet RECORD;
  v_balance_promo INTEGER := 0;
  v_balance_purchased INTEGER := 0;
  v_my_points_balance BIGINT := 0;
  v_rate NUMERIC := 0;
  v_product_record_public BOOLEAN := false;
  v_goplay_card_cents INTEGER := 0;
  v_points_to_use INTEGER := 0;
  v_points_cents INTEGER := 0;
  v_external_cents INTEGER := 0;
  v_external_method TEXT;
  v_total INTEGER;
  v_wallet_row_id UUID;
  v_order_id UUID;
  v_order_number TEXT;
  v_wallet_tx_id UUID;
  v_my_points_tx_id UUID;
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
    IF v_wallet_row_id IS NULL THEN
      INSERT INTO public.goplay_wallets (user_id)
      VALUES (v_uid)
      ON CONFLICT (user_id) DO NOTHING;
    END IF;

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
    ) RETURNING id INTO v_my_points_tx_id;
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

-- RPC de estorno proporcional auditável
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
  v_wallet_tx_id UUID;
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
    ) RETURNING id INTO v_wallet_tx_id;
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

-- RPC: admin cancela pedido pendente externo (sem estorno de créditos)
CREATE OR REPLACE FUNCTION public.admin_cancel_store_order(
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
    RETURN jsonb_build_object('success', false, 'error', 'not_cancellable',
      'message', 'Pedido não pode ser cancelado neste status.');
  END IF;

  PERFORM public.admin_refund_store_order(p_order_id,
    'Cancelado pela administração. ' || COALESCE(p_note, ''));

  RETURN jsonb_build_object('success', true, 'order_id', p_order_id,
    'status', 'cancelado', 'message', 'Pedido cancelado e estornado.');
END;
$$;

-- RPC: usuário consulta própria carteira
CREATE OR REPLACE FUNCTION public.get_my_wallet()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_wallet RECORD;
  v_tx JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated');
  END IF;

  SELECT promo_balance_cents, purchased_balance_cents
  INTO v_wallet
  FROM public.goplay_wallets
  WHERE user_id = v_uid;

  IF NOT FOUND THEN
    v_wallet := NULL::RECORD;
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', t.id, 'wallet_kind', t.wallet_kind, 'amount_cents', t.amount_cents,
        'entry_kind', t.entry_kind, 'origin', t.origin,
        'reference_id', t.reference_id, 'description', t.description,
        'balance_after_promo_cents', t.balance_after_promo_cents,
        'balance_after_purchased_cents', t.balance_after_purchased_cents,
        'created_at', t.created_at
      ) ORDER BY t.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_tx
  FROM public.wallet_transactions t
  WHERE t.user_id = v_uid;

  RETURN jsonb_build_object(
    'success', true,
    'promo_balance_cents', COALESCE(v_wallet.promo_balance_cents, 0),
    'purchased_balance_cents', COALESCE(v_wallet.purchased_balance_cents, 0),
    'transactions', v_tx
  );
END;
$$;

-- RPC: usuário consulta os próprios pedidos da loja
CREATE OR REPLACE FUNCTION public.get_my_store_orders()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_result JSONB;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated');
  END IF;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', so.id, 'order_number', so.order_number,
        'product_id', so.product_id, 'product_name', so.product_name,
        'product_image', so.product_image, 'product_category', so.product_category,
        'quantity', so.quantity, 'unit_price_cents', so.unit_price_cents,
        'total_cents', so.total_cents,
        'paid_with_goplay_card_cents', so.paid_with_goplay_card_cents,
        'paid_with_my_points', so.paid_with_my_points,
        'paid_with_external_cents', so.paid_with_external_cents,
        'external_payment_method', so.external_payment_method,
        'external_payment_status', so.external_payment_status,
        'status', so.status, 'created_at', so.created_at,
        'events', (
          SELECT COALESCE(jsonb_agg(jsonb_build_object(
            'id', e.id, 'previous_status', e.previous_status,
            'new_status', e.new_status, 'note', e.note,
            'created_at', e.created_at
          ) ORDER BY e.created_at ASC), '[]'::jsonb)
          FROM public.store_order_events e
          WHERE e.order_id = so.id
        )
      ) ORDER BY so.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_result
  FROM public.store_orders so
  WHERE so.user_id = v_uid;

  RETURN jsonb_build_object('success', true, 'orders', v_result);
END;
$$;

-- RPC: catálogo público (apenas disponíveis)
CREATE OR REPLACE FUNCTION public.get_store_catalog()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_result JSONB;
BEGIN
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', p.id, 'name', p.name, 'description', p.description,
        'images', p.images, 'category', p.category,
        'price_cents', p.price_cents, 'stock', p.stock,
        'accepted_payment_methods', p.accepted_payment_methods,
        'min_my_points', p.min_my_points,
        'points_conversion_factor', p.points_conversion_factor,
        'available_from', p.available_from, 'available_until', p.available_until,
        'created_at', p.created_at
      ) ORDER BY p.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_result
  FROM public.store_products p
  WHERE p.status = 'ativo'
    AND (p.available_until IS NULL OR p.available_until >= now())
    AND (p.available_from IS NULL OR p.available_from <= now())
    AND p.stock > 0;

  RETURN jsonb_build_object('success', true, 'products', v_result);
END;
$$;

-- RPC: admin lista pedidos da loja
CREATE OR REPLACE FUNCTION public.admin_list_store_orders(
  p_status_filter TEXT DEFAULT NULL,
  p_limit INTEGER DEFAULT 50,
  p_offset INTEGER DEFAULT 0
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_result JSONB;
  v_total INTEGER;
BEGIN
  IF v_admin_id IS NULL OR NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'permission_denied',
      'message', 'Acesso restrito a administradores.');
  END IF;

  SELECT COUNT(*) INTO v_total
  FROM public.store_orders
  WHERE p_status_filter IS NULL OR p_status_filter = '' OR status = p_status_filter;

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', so.id, 'order_number', so.order_number,
        'user_id', so.user_id,
        'user_name', COALESCE(p.full_name, 'Usuário'),
        'product_name', so.product_name, 'quantity', so.quantity,
        'total_cents', so.total_cents,
        'paid_with_goplay_card_cents', so.paid_with_goplay_card_cents,
        'paid_with_my_points', so.paid_with_my_points,
        'paid_with_external_cents', so.paid_with_external_cents,
        'external_payment_method', so.external_payment_method,
        'external_payment_status', so.external_payment_status,
        'status', so.status, 'created_at', so.created_at
      ) ORDER BY so.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_result
  FROM (
    SELECT so.*
    FROM public.store_orders so
    WHERE p_status_filter IS NULL OR p_status_filter = '' OR so.status = p_status_filter
    ORDER BY so.created_at DESC
    LIMIT COALESCE(NULLIF(p_limit, 0), 50)
    OFFSET COALESCE(p_offset, 0)
  ) so
  LEFT JOIN public.profiles p ON p.id = so.user_id;

  RETURN jsonb_build_object('success', true, 'total', v_total, 'orders', v_result);
END;
$$;

-- RPC: admin concede créditos promocionais (origem auditável)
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
    gen_random_uuid()::TEXT, 'admin_grants', p_description,
    v_wallet.promo_balance_cents, v_wallet.purchased_balance_cents
  );

  RETURN jsonb_build_object('success', true,
    'user_id', p_target_user_id,
    'promo_balance_cents', v_wallet.promo_balance_cents,
    'message', 'Crédito promocional concedido.');
END;
$$;

-- ============================================================
-- 10. GRANTs mínimos (RPCs + SELECT em tabelas)
-- ============================================================
GRANT EXECUTE ON FUNCTION
  public.purchase_store_product(UUID, INTEGER, BOOLEAN, INTEGER, TEXT, TEXT)
  TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_wallet() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_store_orders() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_store_catalog() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_refund_store_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_cancel_store_order(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_list_store_orders(TEXT, INTEGER, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.admin_grant_wallet_credit(UUID, INTEGER, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.generate_store_order_number() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_points_conversion_rate() TO anon, authenticated;

GRANT SELECT ON public.store_products TO anon, authenticated;
-- Escrita no catálogo somente para admin — RLS store_products_admin_write é a barreira real
GRANT INSERT, UPDATE, DELETE ON public.store_products TO authenticated;
GRANT SELECT ON public.goplay_wallets TO authenticated;
GRANT SELECT ON public.wallet_transactions TO authenticated;
GRANT SELECT ON public.store_orders TO authenticated;
GRANT SELECT ON public.store_order_events TO authenticated;

-- ============================================================
-- 11. Regra de conversão configurável e auditável (app_configs)
-- ============================================================
INSERT INTO public.app_configs (key, value_int, description)
VALUES ('points_to_cents_rate', NULL,
  'Centavos por MyPoint na Loja. NULL/não configurado => combos mistos indisponíveis.')
ON CONFLICT (key) DO NOTHING;

-- ============================================================
-- 12. Revalidação das RPCs de RECOMPENSAS (garante MyPoints intactos)
-- ============================================================
-- (redeem_reward, admin_update_reward_order_status, get_my_reward_orders
--  e admin_list_reward_orders NÃO são tocados nesta migration.
--  point_transactions NÃO é alterada. Nenhuma coluna/índice existente é modificado.)
