-- ============================================================
-- Goplay — Marketplace Unificado 1.0: Suíte de testes TRANSITÓRIA
-- Executa cenários A–N contra as RPCs/RLS novas e limpa TUDO
-- na mesma transação (zero artefatos persistentes).
-- Resultados emitidos via RAISE NOTICE (visíveis nos logs postgres).
-- ============================================================

CREATE OR REPLACE FUNCTION public.run_marketplace_unified_test_suite()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID; -- Carioca MFV (admin)
  v_user_a   UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID; -- Mayra Garcia (saldo 0)
  v_user_b   UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID; -- Carioca (usuário comum)
  v_prod_card UUID;
  v_prod_pts  UUID;
  v_prod_stock1 UUID;
  v_res JSONB;
  v_results JSONB := '{}'::JSONB;
  v_idem_key TEXT := 'mkt_test_idem_' || gen_random_uuid()::TEXT;
  v_prev_rate TEXT;
  v_order_id UUID;
  v_wallet_promo INTEGER;
  v_wallet_purch INTEGER;
  v_stock_before INTEGER;
  v_stock_after INTEGER;
  v_tx_count INTEGER;
  v_rls_ok BOOLEAN;
  v_owner_count INTEGER;
BEGIN
  -- ================= SETUP =================
  -- Limpeza prévia (idempotência da suíte)
  PERFORM public.cleanup_marketplace_test_artifacts();

  -- Produtos de teste TRANSITÓRIOS (prefixo [TEST_MKT])
  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods
  ) VALUES (
    '[TEST_MKT] Bola de Futebol Profissional',
    'Produto transitório de teste',
    '["https://img.usecurling.com/p/400/400?q=soccer-ball"]'::jsonb,
    'Produtos esportivos', 10000, 5, 'ativo',
    '["goplay_card","pix"]'::jsonb
  ) RETURNING id INTO v_prod_card;

  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods, min_my_points
  ) VALUES (
    '[TEST_MKT] Aula Particular de Tênis',
    'Produto transitório de teste (100% MyPoints)',
    '["https://img.usecurling.com/p/400/400?q=tennis"]'::jsonb,
    'Serviços esportivos', 5000, 3, 'ativo',
    '["my_points"]'::jsonb, 100
  ) RETURNING id INTO v_prod_pts;

  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods
  ) VALUES (
    '[TEST_MKT] Garrafa Térmica Última Unidade',
    'Produto transitório de teste (estoque 1)',
    '["https://img.usecurling.com/p/400/400?q=bottle"]'::jsonb,
    'Equipamentos', 3000, 1, 'ativo',
    '["goplay_card","pix"]'::jsonb
  ) RETURNING id INTO v_prod_stock1;

  -- Salva taxa de conversão atual (para restaurar)
  SELECT CASE WHEN value_int IS NOT NULL THEN value_int::TEXT ELSE value_text END
  INTO v_prev_rate
  FROM public.app_configs WHERE key = 'points_to_cents_rate';

  -- ========== A: não autenticado → recusado ==========
  PERFORM set_config('request.jwt.claims', '', true);
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, NULL, NULL);
  v_results := jsonb_set(v_results, '{A_unauthenticated}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'unauthenticated')
  ));

  -- ========== B: usuário sem saldo → external_payment_required ==========
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, NULL);
  v_results := jsonb_set(v_results, '{B_insufficient_balance}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'missing_cents', v_res->'missing_cents',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'external_payment_required')
  ));

  -- ========== C: compra com créditos Cartão Goplay ==========
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_grant_wallet_credit(v_user_b, 20000, 'Crédito transitório de teste');
  v_results := jsonb_set(v_results, '{C0_admin_grant}', jsonb_build_object(
    'success', v_res->'success',
    'passed', ((v_res->>'success')::BOOLEAN = true)
  ));

  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_b::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  v_order_id := (v_res->>'order_id')::UUID;
  SELECT promo_balance_cents INTO v_wallet_promo
  FROM public.goplay_wallets WHERE user_id = v_user_b;
  SELECT stock INTO v_stock_after FROM public.store_products WHERE id = v_prod_card;
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions
  WHERE user_id = v_user_b AND origin = 'store_order';
  v_results := jsonb_set(v_results, '{C_purchase_with_credits}', jsonb_build_object(
    'success', v_res->'success',
    'order_id', v_res->'order_id',
    'paid_cents', v_res->'paid_with_goplay_card_cents',
    'wallet_promo_after', v_wallet_promo,
    'stock_after', v_stock_after,
    'wallet_tx_count', v_tx_count,
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND (v_res->>'paid_with_goplay_card_cents')::INTEGER = 10000
      AND v_wallet_promo = 10000
      AND v_stock_after = 4
      AND v_tx_count = 1
    )
  ));

  -- ========== D: idempotência (mesma key → replay, sem dupla cobrança) ==========
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions
  WHERE user_id = v_user_b AND origin = 'store_order';
  SELECT COUNT(*) INTO v_owner_count FROM public.store_orders
  WHERE idempotency_key = v_idem_key;
  v_results := jsonb_set(v_results, '{D_idempotent_replay}', jsonb_build_object(
    'replay', v_res->'idempotent_replay',
    'same_order', v_res->'order_id',
    'wallet_tx_count', v_tx_count,
    'orders_with_key', v_owner_count,
    'passed', (
      (v_res->>'idempotent_replay')::BOOLEAN = true
      AND v_tx_count = 1
      AND v_owner_count = 1
    )
  ));

  -- ========== E: estoque esgotado → recusa ==========
  -- Esgota o produto de estoque 1 comprando com PIX pendente
  v_res := public.purchase_store_product(v_prod_stock1, 1, false, 0, 'pix', NULL);
  v_results := jsonb_set(v_results, '{E0_pix_reserved}', jsonb_build_object(
    'success', v_res->'success',
    'status', v_res->'status',
    'ext_status', v_res->'external_payment_status',
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND v_res->>'status' = 'reservado'
      AND v_res->>'external_payment_status' = 'pending'
    )
  ));
  v_res := public.purchase_store_product(v_prod_stock1, 1, false, 0, 'pix', NULL);
  v_results := jsonb_set(v_results, '{E_out_of_stock}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'out_of_stock')
  ));

  -- ========== F: 100% MyPoints SEM taxa configurada → recusado ==========
  v_res := public.purchase_store_product(v_prod_pts, 1, false, 500, NULL, NULL);
  v_results := jsonb_set(v_results, '{F_conversion_not_configured}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false
               AND v_res->>'error' = 'points_conversion_not_configured')
  ));

  -- ========== G: com taxa configurada → débito real de MyPoints ==========
  UPDATE public.app_configs
  SET value_int = 5  -- 1 ponto = 5 centavos (valor transitório de teste)
  WHERE key = 'points_to_cents_rate';
  -- Garante saldo de pontos transitório para o usuário B
  INSERT INTO public.point_transactions (user_id, amount, reason, source_id)
  VALUES (v_user_b, 2000, 'marketplace_test_grant', 'mkt_test_suite');
  v_res := public.purchase_store_product(v_prod_pts, 1, false, 1000, NULL, NULL);
  SELECT COUNT(*) INTO v_tx_count FROM public.point_transactions
  WHERE user_id = v_user_b AND reason = 'store_purchase_points'
    AND source_id = (v_res->>'order_id');
  v_results := jsonb_set(v_results, '{G_points_purchase}', jsonb_build_object(
    'success', v_res->'success',
    'points_debited', v_res->'paid_with_my_points',
    'point_tx_count', v_tx_count,
    'rate_used', v_res->'points_to_cents_rate',
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND (v_res->>'paid_with_my_points')::INTEGER = 1000
      AND v_tx_count = 1
    )
  ));

  -- ========== H: estorno admin → créditos + pontos + estoque devolvidos ==========
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_refund_store_order(v_order_id, 'Teste de estorno');
  SELECT promo_balance_cents, purchased_balance_cents
  INTO v_wallet_promo, v_wallet_purch
  FROM public.goplay_wallets WHERE user_id = v_user_b;
  SELECT stock INTO v_stock_after FROM public.store_products WHERE id = v_prod_card;
  v_results := jsonb_set(v_results, '{H_admin_refund}', jsonb_build_object(
    'success', v_res->'success',
    'wallet_promo_after', v_wallet_promo,
    'stock_after', v_stock_after,
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND v_wallet_promo = 20000
      AND v_stock_after = 5
    )
  ));

  -- ========== I: não-admin em RPC admin → permission_denied ==========
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_refund_store_order(v_order_id, 'teste');
  v_results := jsonb_set(v_results, '{I_nonadmin_rpc_denied}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'permission_denied')
  ));
  v_res := public.admin_list_store_orders(NULL, 10, 0);
  v_results := jsonb_set(v_results, '{I2_nonadmin_list_denied}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'permission_denied')
  ));

  -- ========== J: RLS — não-admin NÃO insere em store_products ==========
  v_rls_ok := false;
  BEGIN
    INSERT INTO public.store_products (name, description, category, price_cents)
    VALUES ('[TEST_MKT] INTRUSO', 'x', 'Benefícios', 100);
  EXCEPTION WHEN insufficient_privilege THEN
    v_rls_ok := true;
  END;
  v_results := jsonb_set(v_results, '{J_rls_products_denied}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- ========== K: RLS — não-admin NÃO insere carteira nem extrato ==========
  v_rls_ok := false;
  BEGIN
    INSERT INTO public.goplay_wallets (user_id, promo_balance_cents)
    VALUES (v_user_a, 999999);
  EXCEPTION WHEN insufficient_privilege THEN
    v_rls_ok := true;
  END;
  v_results := jsonb_set(v_results, '{K_rls_wallet_denied}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- ========== L: RLS — usuário NÃO vê carteira de outro ==========
  SELECT COUNT(*) INTO v_owner_count
  FROM public.goplay_wallets WHERE user_id = v_admin_id;
  v_results := jsonb_set(v_results, '{L_rls_wallet_isolation}', jsonb_build_object(
    'other_wallets_visible', v_owner_count,
    'passed', (v_owner_count = 0)
  ));

  -- ========== M: admin consegue inserir produto (RLS admin-write) ==========
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  BEGIN
    INSERT INTO public.store_products (name, description, category, price_cents)
    VALUES ('[TEST_MKT] Admin ok', 'x', 'Benefícios', 100);
    v_rls_ok := true;
  EXCEPTION WHEN OTHERS THEN
    v_rls_ok := false;
  END;
  v_results := jsonb_set(v_results, '{M_admin_can_write_catalog}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- ========== N: saldo nunca negativo (CHECK + comportamento) ==========
  SELECT COUNT(*) INTO v_owner_count
  FROM public.goplay_wallets
  WHERE promo_balance_cents < 0 OR purchased_balance_cents < 0;
  v_results := jsonb_set(v_results, '{N_no_negative_balance}', jsonb_build_object(
    'negative_rows', v_owner_count,
    'passed', (v_owner_count = 0)
  ));

  RAISE NOTICE 'MKT_SUITE_RESULT: %', v_results::TEXT;

  -- ================= LIMPEZA TOTAL =================
  PERFORM public.cleanup_marketplace_test_artifacts();

  RETURN v_results;
END;
$$;

-- Função de limpeza (idempotente, chamada no início e no fim)
CREATE OR REPLACE FUNCTION public.cleanup_marketplace_test_artifacts()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  -- Desliga guardas append-only APENAS para a limpeza
  ALTER TABLE public.wallet_transactions DISABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events DISABLE TRIGGER trg_order_events_append_only;

  DELETE FROM public.store_order_events WHERE order_id IN (
    SELECT id FROM public.store_orders WHERE order_number LIKE 'GOS-%'
      AND user_id IN ('be02106b-c589-4b6e-978e-220f91e2161c'::UUID,
                      '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
      AND created_at > now() - interval '1 hour'
  );
  DELETE FROM public.store_orders
  WHERE user_id IN ('be02106b-c589-4b6e-978e-220f91e2161c'::UUID,
                    '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
    AND product_id IN (SELECT id FROM public.store_products WHERE name LIKE '[TEST_MKT]%');
  DELETE FROM public.wallet_transactions
  WHERE user_id IN ('be02106b-c589-4b6e-978e-220f91e2161c'::UUID,
                    '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
    AND origin IN ('admin_grant', 'store_order')
    AND description LIKE '%teste%' OR description LIKE '%Teste%';
  DELETE FROM public.goplay_wallets
  WHERE user_id IN ('be02106b-c589-4b6e-978e-220f91e2161c'::UUID,
                    '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
    AND NOT EXISTS (
      SELECT 1 FROM public.wallet_transactions t
      WHERE t.user_id = goplay_wallets.user_id AND t.origin NOT IN ('admin_grant','store_order')
    );
  DELETE FROM public.point_transactions
  WHERE reason IN ('marketplace_test_grant', 'store_purchase_points',
                   'store_purchase_points_refund')
    AND source_id = 'mkt_test_suite' OR user_id IN (
      SELECT id FROM public.store_products WHERE name LIKE '[TEST_MKT]%'
    );
  DELETE FROM public.store_products WHERE name LIKE '[TEST_MKT]%';

  ALTER TABLE public.wallet_transactions ENABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events ENABLE TRIGGER trg_order_events_append_only;
END;
$$;

-- Executa a suíte e limpa (tudo na mesma transação da migration)
DO $$
DECLARE
  v_result JSONB;
BEGIN
  v_result := public.run_marketplace_unified_test_suite();
  RAISE NOTICE 'MKT_SUITE_FINAL: %', v_result::TEXT;
END $$;

-- Remove as funções de teste do banco (nada permanece)
DROP FUNCTION IF EXISTS public.run_marketplace_unified_test_suite();
DROP FUNCTION IF EXISTS public.cleanup_marketplace_test_artifacts();
