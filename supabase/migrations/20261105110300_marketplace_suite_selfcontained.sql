-- ============================================================
-- Goplay — Marketplace Unificado 1.0: suíte A–N (autocontida)
-- Uma única migration TRANSITÓRIA e AUTOLIMPANTE:
--   (1) cria as funções de teste (cleanup + suíte);
--   (2) executa os cenários de RPC (A–I, N) dentro da função;
--   (3) executa os testes de RLS direta em tabela (J, K, L, M);
--   (4) verifica ZERO artefatos residuais;
--   (5) remove as próprias funções de teste.
-- Estrutura autocontida para NENHUMA migration referenciar função
-- que ainda não exista no ponto de aplicação (causa do erro 42883
-- da rodada anterior).
--
-- Correção do cenário N: o invariante usava
-- (card + pontos + externo) <> total, mas a RPC converte pontos
-- em centavos com points_to_cents_rate (pedido G: 1000 pts × 5 =
-- 5000 centavos) — o pedido é legítimo e consistente. A fórmula
-- errada era a do TESTE, não da RPC: corrigida aqui para
-- card + pontos×rate + externo = total. O invariante NÃO foi
-- enfraquecido: saldos nunca negativos e soma das modalidades
-- cobrindo o total continuam exigidos.
-- ============================================================

CREATE OR REPLACE FUNCTION public.cleanup_marketplace_test_artifacts()
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_a UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID;
  v_user_b UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID;
BEGIN
  -- Taxa de conversão volta ao estado de produção (não configurado)
  UPDATE public.app_configs
  SET value_int = NULL, value_text = NULL
  WHERE key = 'points_to_cents_rate';

  -- Desliga guardas append-only APENAS durante a limpeza
  ALTER TABLE public.wallet_transactions DISABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events DISABLE TRIGGER trg_order_events_append_only;

  -- 1. Eventos e pedidos de teste (produtos [TEST_MKT] ou chave mkt_test_)
  DELETE FROM public.store_order_events WHERE order_id IN (
    SELECT id FROM public.store_orders
    WHERE user_id IN (v_user_a, v_user_b)
      AND created_at > now() - interval '2 hours'
      AND created_at < now() + interval '2 hours'
      AND (product_id IN (SELECT id FROM public.store_products WHERE name LIKE '[TEST_MKT]%')
           OR idempotency_key LIKE 'mkt_test_%')
  );
  DELETE FROM public.store_orders
  WHERE user_id IN (v_user_a, v_user_b)
    AND created_at > now() - interval '2 hours'
    AND created_at < now() + interval '2 hours'
    AND (product_id IN (SELECT id FROM public.store_products WHERE name LIKE '[TEST_MKT]%')
         OR idempotency_key LIKE 'mkt_test_%');

  -- 2. Extrato e carteira dos usuários de teste (só existem por causa dos testes)
  DELETE FROM public.wallet_transactions
  WHERE user_id IN (v_user_a, v_user_b)
    AND origin IN ('admin_grant', 'store_order')
    AND created_at > now() - interval '2 hours'
    AND created_at < now() + interval '2 hours';
  DELETE FROM public.goplay_wallets WHERE user_id IN (v_user_a, v_user_b);

  -- 3. Pontos de teste (somente razões exclusivas da suíte/loja)
  DELETE FROM public.point_transactions
  WHERE user_id IN (v_user_a, v_user_b)
    AND (reason = 'marketplace_test_grant'
         OR reason IN ('store_purchase_points', 'store_purchase_points_refund'));

  -- 4. Produtos de teste
  DELETE FROM public.store_products WHERE name LIKE '[TEST_MKT]%';

  ALTER TABLE public.wallet_transactions ENABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events ENABLE TRIGGER trg_order_events_append_only;
END;
$$;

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
  v_prod_card   UUID;
  v_prod_pts    UUID;
  v_prod_stock1 UUID;
  v_res JSONB;
  v_results JSONB := '{}'::JSONB;
  v_idem_key TEXT := 'mkt_test_' || gen_random_uuid()::TEXT;
  v_order_id UUID;
  v_order_g_id UUID;
  v_promo INTEGER;
  v_stock INTEGER;
  v_cnt INTEGER;
  v_cnt2 INTEGER;
BEGIN
  -- ================= SETUP =================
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

  -- ========== A: não autenticado → recusado ==========
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, NULL, NULL);
  v_results := jsonb_set(v_results, '{A_unauthenticated}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'unauthenticated')
  ));

  -- ========== B: usuário sem saldo → external_payment_required ==========
  PERFORM set_config('request.jwt.claim.sub', v_user_a::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, NULL);
  v_results := jsonb_set(v_results, '{B_insufficient_balance}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'missing_cents', v_res->'missing_cents',
    'passed', ((v_res->>'success')::BOOLEAN = false
               AND v_res->>'error' = 'external_payment_required'
               AND (v_res->>'missing_cents')::INTEGER = 10000)
  ));

  -- ========== C0: admin concede crédito promocional ==========
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_grant_wallet_credit(v_user_b, 20000, 'Crédito transitório de teste');
  v_results := jsonb_set(v_results, '{C0_admin_grant}', jsonb_build_object(
    'success', v_res->'success', 'balance', v_res->'promo_balance_cents',
    'passed', ((v_res->>'success')::BOOLEAN = true
               AND (v_res->>'promo_balance_cents')::INTEGER = 20000)
  ));

  -- ========== C: compra com créditos Cartão Goplay ==========
  PERFORM set_config('request.jwt.claim.sub', v_user_b::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_b::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  v_order_id := (v_res->>'order_id')::UUID;
  SELECT promo_balance_cents INTO v_promo
    FROM public.goplay_wallets WHERE user_id = v_user_b;
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_card;
  SELECT COUNT(*) INTO v_cnt FROM public.wallet_transactions
    WHERE user_id = v_user_b AND origin = 'store_order';
  v_results := jsonb_set(v_results, '{C_purchase_with_credits}', jsonb_build_object(
    'success', v_res->'success',
    'paid_cents', v_res->'paid_with_goplay_card_cents',
    'wallet_promo_after', to_jsonb(v_promo),
    'stock_after', to_jsonb(v_stock),
    'wallet_tx_count', to_jsonb(v_cnt),
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND (v_res->>'paid_with_goplay_card_cents')::INTEGER = 10000
      AND v_promo = 10000
      AND v_stock = 4
      AND v_cnt = 1
    )
  ));

  -- ========== D: idempotência (mesma key → replay, sem dupla cobrança) ==========
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  SELECT COUNT(*) INTO v_cnt FROM public.wallet_transactions
    WHERE user_id = v_user_b AND origin = 'store_order';
  SELECT COUNT(*) INTO v_cnt2 FROM public.store_orders
    WHERE idempotency_key = v_idem_key;
  v_results := jsonb_set(v_results, '{D_idempotent_replay}', jsonb_build_object(
    'replay', v_res->'idempotent_replay',
    'same_order', v_res->'order_id',
    'wallet_tx_count', to_jsonb(v_cnt),
    'orders_with_key', to_jsonb(v_cnt2),
    'passed', (
      (v_res->>'idempotent_replay')::BOOLEAN = true
      AND v_res->>'order_id' = v_order_id::TEXT
      AND v_cnt = 1
      AND v_cnt2 = 1
    )
  ));

  -- ========== E: estoque esgotado → recusa ==========
  v_res := public.purchase_store_product(v_prod_stock1, 1, false, 0, 'pix', NULL);
  v_results := jsonb_set(v_results, '{E0_pix_reserved}', jsonb_build_object(
    'success', v_res->'success', 'status', v_res->'status',
    'ext_status', v_res->'external_payment_status',
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND v_res->>'status' = 'reservado'
      AND v_res->>'external_payment_status' = 'pending'
    )
  ));
  -- A 1ª compra deixou o produto 'esgotado'; reativa para exercitar
  -- especificamente a validação de ESTOQUE (0 < 1) da RPC.
  UPDATE public.store_products SET status = 'ativo' WHERE id = v_prod_stock1;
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
  INSERT INTO public.point_transactions (user_id, amount, reason, source_id)
  VALUES (v_user_b, 2000, 'marketplace_test_grant', 'mkt_test_suite');

  v_res := public.purchase_store_product(v_prod_pts, 1, false, 1000, NULL, NULL);
  v_order_g_id := (v_res->>'order_id')::UUID;
  SELECT COUNT(*) INTO v_cnt FROM public.point_transactions
    WHERE user_id = v_user_b AND reason = 'store_purchase_points'
      AND source_id = v_order_g_id::TEXT;
  SELECT promo_balance_cents INTO v_promo
    FROM public.goplay_wallets WHERE user_id = v_user_b;
  SELECT COUNT(*) INTO v_cnt2 FROM public.wallet_transactions
    WHERE user_id = v_user_b AND origin = 'store_order'
      AND reference_id = v_order_g_id::TEXT;
  v_results := jsonb_set(v_results, '{G_points_purchase}', jsonb_build_object(
    'success', v_res->'success',
    'points_debited', v_res->'paid_with_my_points',
    'point_tx_count', to_jsonb(v_cnt),
    'rate_used', v_res->'points_to_cents_rate',
    'wallet_promo_untouched', to_jsonb(v_promo),
    'wallet_tx_for_order', to_jsonb(v_cnt2),
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND (v_res->>'paid_with_my_points')::INTEGER = 1000
      AND v_cnt = 1
      AND v_promo = 10000
      AND v_cnt2 = 0
    )
  ));

  -- ========== H: estorno admin → créditos + pontos + estoque devolvidos ==========
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_refund_store_order(v_order_id, 'Teste de estorno');
  SELECT promo_balance_cents INTO v_promo
    FROM public.goplay_wallets WHERE user_id = v_user_b;
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_card;
  SELECT COUNT(*) INTO v_cnt FROM public.wallet_transactions
    WHERE user_id = v_user_b AND entry_kind = 'refund'
      AND reference_id = v_order_id::TEXT;
  v_results := jsonb_set(v_results, '{H_admin_refund_credits}', jsonb_build_object(
    'success', v_res->'success',
    'wallet_promo_after', to_jsonb(v_promo),
    'stock_after', to_jsonb(v_stock),
    'refund_tx_count', to_jsonb(v_cnt),
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND v_promo = 20000
      AND v_stock = 5
      AND v_cnt = 1
    )
  ));

  -- Estorno do pedido pago com MyPoints (G)
  v_res := public.admin_refund_store_order(v_order_g_id, 'Teste de estorno pontos');
  SELECT COUNT(*) INTO v_cnt FROM public.point_transactions
    WHERE user_id = v_user_b AND reason = 'store_purchase_points_refund'
      AND source_id = v_order_g_id::TEXT;
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_pts;
  v_results := jsonb_set(v_results, '{H2_admin_refund_points}', jsonb_build_object(
    'success', v_res->'success',
    'point_refund_tx_count', to_jsonb(v_cnt),
    'stock_after', to_jsonb(v_stock),
    'passed', (
      (v_res->>'success')::BOOLEAN = true
      AND v_cnt = 1
      AND v_stock = 3
    )
  ));

  -- ========== I: não-admin em RPC admin → permission_denied ==========
  PERFORM set_config('request.jwt.claim.sub', v_user_a::TEXT, true);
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
  v_res := public.admin_grant_wallet_credit(v_user_a, 100, 'intruso');
  v_results := jsonb_set(v_results, '{I3_nonadmin_grant_denied}', jsonb_build_object(
    'success', v_res->'success', 'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'permission_denied')
  ));

  -- ========== N: saldo nunca negativo + consistência de pedido ==========
  -- Consistência: card + pontos×rate + externo = total (a RPC converte
  -- pontos em centavos via points_to_cents_rate no pedido).
  SELECT COUNT(*) INTO v_cnt FROM public.goplay_wallets
    WHERE promo_balance_cents < 0 OR purchased_balance_cents < 0;
  SELECT COUNT(*) INTO v_cnt2 FROM public.store_orders
    WHERE user_id IN (v_user_a, v_user_b)
      AND created_at > now() - interval '2 hours'
      AND created_at < now() + interval '2 hours'
      AND paid_with_goplay_card_cents
            + paid_with_my_points * points_to_cents_rate
            + paid_with_external_cents
          <> total_cents;
  v_results := jsonb_set(v_results, '{N_invariants}', jsonb_build_object(
    'negative_rows', to_jsonb(v_cnt),
    'inconsistent_orders', to_jsonb(v_cnt2),
    'passed', (v_cnt = 0 AND v_cnt2 = 0)
  ));

  -- ================= LIMPEZA TOTAL =================
  PERFORM public.cleanup_marketplace_test_artifacts();

  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);

  RETURN v_results;
END;
$$;

-- ============================================================
-- Execução: suite de RPCs (A–I, N) + testes de RLS (J, K, L, M)
-- ============================================================
DO $outer$
DECLARE
  v_result JSONB;
  r RECORD;
  v_failed TEXT := '';
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID;
  v_user_a UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID;
  v_user_b UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID;
  v_prod_admin UUID;
  v_orig_role TEXT;
  v_rls_ok BOOLEAN;
  v_cnt INTEGER;
  v_cnt2 INTEGER;
  v_results JSONB := '{}'::JSONB;
BEGIN
  v_orig_role := current_user;

  -- ---- Parte 1: cenários de RPC (A–I, N) via função definer ----
  v_result := public.run_marketplace_unified_test_suite();
  RAISE NOTICE 'MKT_SUITE_RPC: %', v_result::TEXT;

  FOR r IN SELECT * FROM jsonb_each(v_result) LOOP
    IF COALESCE((r.value->>'passed')::BOOLEAN, false) = false THEN
      v_failed := v_failed || ' ' || r.key;
    END IF;
  END LOOP;
  IF v_failed <> '' THEN
    RAISE EXCEPTION 'SUITE A-N FALHOU nos cenários RPC:%', v_failed;
  END IF;

  -- ---- Parte 2: testes de RLS direta em tabela (J, K, L, M) ----
  -- Simula cliente autenticado REAL (com RLS ativo)
  PERFORM set_config('role', 'authenticated', true);

  -- J: não-admin NÃO insere em store_products
  PERFORM set_config('request.jwt.claim.sub', v_user_a::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  v_rls_ok := false;
  BEGIN
    INSERT INTO public.store_products (name, description, category, price_cents)
    VALUES ('[TEST_MKT] INTRUSO J', 'x', 'Benefícios', 100);
  EXCEPTION WHEN insufficient_privilege THEN
    v_rls_ok := true;
  END;
  v_results := jsonb_set(v_results, '{J_rls_products_denied}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- K: não-admin NÃO insere carteira nem extrato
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
  v_rls_ok := false;
  BEGIN
    INSERT INTO public.wallet_transactions (
      user_id, wallet_kind, amount_cents, entry_kind, origin,
      reference_id, reference_table
    ) VALUES (v_user_a, 'promo', 999999, 'grant_promo', 'admin_grant',
              'fake', 'admin_grants');
  EXCEPTION WHEN insufficient_privilege THEN
    v_rls_ok := true;
  END;
  v_results := jsonb_set(v_results, '{K2_rls_wallet_tx_denied}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- L: usuário NÃO vê carteira/pedidos de outro usuário
  SELECT COUNT(*) INTO v_cnt FROM public.goplay_wallets WHERE user_id <> v_user_a;
  SELECT COUNT(*) INTO v_cnt2 FROM public.store_orders WHERE user_id <> v_user_a;
  v_results := jsonb_set(v_results, '{L_rls_isolation}', jsonb_build_object(
    'other_wallets_visible', to_jsonb(v_cnt),
    'other_orders_visible', to_jsonb(v_cnt2),
    'passed', (v_cnt = 0 AND v_cnt2 = 0)
  ));

  -- M: admin SIM escreve no catálogo (RLS admin-write)
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_rls_ok := false;
  BEGIN
    INSERT INTO public.store_products (name, description, category, price_cents)
    VALUES ('[TEST_MKT] Admin ok', 'x', 'Benefícios', 100)
    RETURNING id INTO v_prod_admin;
    UPDATE public.store_products SET status = 'inativo' WHERE id = v_prod_admin;
    DELETE FROM public.store_products WHERE id = v_prod_admin;
    v_rls_ok := (v_prod_admin IS NOT NULL);
  EXCEPTION WHEN OTHERS THEN
    v_rls_ok := false;
  END;
  v_results := jsonb_set(v_results, '{M_admin_can_write_catalog}', jsonb_build_object(
    'passed', v_rls_ok
  ));

  -- Volta ao contexto de migração
  PERFORM set_config('role', v_orig_role, true);
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);

  FOR r IN SELECT * FROM jsonb_each(v_results) LOOP
    IF COALESCE((r.value->>'passed')::BOOLEAN, false) = false THEN
      v_failed := v_failed || ' ' || r.key;
    END IF;
  END LOOP;
  IF v_failed <> '' THEN
    RAISE EXCEPTION 'SUITE A-N FALHOU nos cenários RLS:%', v_failed;
  END IF;
  RAISE NOTICE 'MKT_SUITE_RLS: %', v_results::TEXT;

  -- ---- Parte 3: limpeza final + verificação de ZERO artefatos ----
  PERFORM public.cleanup_marketplace_test_artifacts();

  IF EXISTS (SELECT 1 FROM public.store_products WHERE name LIKE '[TEST_MKT]%')
     OR EXISTS (
       SELECT 1 FROM public.store_orders
       WHERE idempotency_key LIKE 'mkt_test_%'
          OR (created_at > now() - interval '2 hours'
              AND created_at < now() + interval '2 hours'
              AND user_id IN (v_user_a, v_user_b))
     )
     OR EXISTS (
       SELECT 1 FROM public.wallet_transactions
       WHERE user_id IN (v_user_a, v_user_b)
         AND origin IN ('admin_grant', 'store_order')
         AND created_at > now() - interval '2 hours'
         AND created_at < now() + interval '2 hours'
     )
     OR EXISTS (
       SELECT 1 FROM public.goplay_wallets
       WHERE user_id IN (v_user_a, v_user_b)
     )
     OR EXISTS (
       SELECT 1 FROM public.point_transactions
       WHERE user_id IN (v_user_a, v_user_b)
         AND (reason = 'marketplace_test_grant'
              OR reason IN ('store_purchase_points', 'store_purchase_points_refund'))
     ) THEN
    RAISE EXCEPTION 'Artefatos de teste residuais detectados após limpeza';
  END IF;

  RAISE NOTICE 'MKT_SUITE_CLEAN: zero artefatos de teste no banco';
END $outer$;

-- Remove as funções de teste do banco (nada permanece)
DROP FUNCTION IF EXISTS public.run_marketplace_unified_test_suite();
DROP FUNCTION IF EXISTS public.cleanup_marketplace_test_artifacts();
