-- ============================================================
-- Goplay — Suíte Autocontida de Testes de Segurança: purchase_store_product
-- Execução e verificação automática de todos os cenários com auto-limpeza estrita.
-- Cenários testados:
-- S1: Não autenticado -> recusado (unauthenticated)
-- S2: Tentativa Pix -> recusado imediatamente (external_payment_disabled)
-- S3: Tentativa Credit Card -> recusado imediatamente (external_payment_disabled)
-- S4: Modalidade externa arbitrária ('boleto') -> recusado imediatamente
-- S5: Invariante: estoque, pedidos, eventos, transações inalterados após tentativas externas
-- S6: Sem saldo interno suficiente -> recusado antes de criar pedido (insufficient_internal_balance)
-- S7: Compra interna válida com Cartão Goplay -> sucesso, split promo x purchased, estoque decrementado
-- S8: Idempotência preservada (replay idempotente sem nova cobrança ou novo pedido)
-- S9: MyPoints 100% sem taxa configurada -> recusado (points_conversion_not_configured)
-- S9b: Combo Cartão + MyPoints sem taxa configurada -> recusado (points_conversion_not_configured)
-- S10: Combo Cartão + MyPoints com taxa temporária -> sucesso, ledger de pontos gravado, Cartão cobrindo restante
-- S11: Estorno admin (admin_refund_store_order) da compra S7 -> saldo e estoque restaurados com integridade
-- S12: Limpeza total e comprovação de ZERO artefatos órfãos, com taxa points_to_cents_rate restaurada a NULL
-- ============================================================

DO $$
DECLARE
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID; -- Carioca MFV (admin)
  v_user_test UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID; -- Usuário de teste
  v_user_no_balance UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID;
  v_prod_card UUID;
  v_prod_pts UUID;
  v_prod_combo UUID;
  v_res JSONB;
  v_idem_key TEXT := 'sec_test_' || gen_random_uuid()::TEXT;
  v_order_id UUID;
  v_order_combo_id UUID;
  v_promo INTEGER;
  v_stock INTEGER;
  v_order_count INTEGER;
  v_event_count INTEGER;
  v_tx_count INTEGER;
  v_point_tx_count INTEGER;
  v_initial_stock INTEGER := 10;
BEGIN
  -- 1. SETUP / LIMPEZA PRÉVIA DEFENSIVA
  UPDATE public.app_configs SET value_int = NULL, value_text = NULL WHERE key = 'points_to_cents_rate';

  ALTER TABLE public.wallet_transactions DISABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events DISABLE TRIGGER trg_order_events_append_only;

  DELETE FROM public.store_order_events WHERE order_id IN (
    SELECT id FROM public.store_orders WHERE user_id IN (v_user_test, v_user_no_balance)
  );
  DELETE FROM public.store_orders WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.wallet_transactions WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.goplay_wallets WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.point_transactions WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.store_products WHERE name LIKE '[SEC_TEST]%';

  ALTER TABLE public.wallet_transactions ENABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events ENABLE TRIGGER trg_order_events_append_only;

  -- 2. CADASTRO DE PRODUTOS DE TESTE (Usando categorias permitidas pela constraint CHECK)
  -- CHECK: category IN ('Produtos esportivos', 'Uniformes', 'Tênis e acessórios', 'Equipamentos', 'Serviços esportivos', 'Benefícios')
  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods
  ) VALUES (
    '[SEC_TEST] Camisa Oficial Goplay',
    'Produto transitório para teste de segurança',
    '["https://img.usecurling.com/p/400/400?q=jersey"]'::jsonb,
    'Uniformes', 10000, v_initial_stock, 'ativo',
    '["goplay_card","pix","credit_card"]'::jsonb
  ) RETURNING id INTO v_prod_card;

  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods, min_my_points
  ) VALUES (
    '[SEC_TEST] Aula de Futevôlei MyPoints',
    'Produto transitório 100% MyPoints',
    '["https://img.usecurling.com/p/400/400?q=volleyball"]'::jsonb,
    'Serviços esportivos', 5000, 5, 'ativo',
    '["my_points"]'::jsonb, 100
  ) RETURNING id INTO v_prod_pts;

  INSERT INTO public.store_products (
    name, description, images, category, price_cents, stock, status,
    accepted_payment_methods, min_my_points
  ) VALUES (
    '[SEC_TEST] Boné Goplay Combo',
    'Produto transitório combo Cartão + Pontos',
    '["https://img.usecurling.com/p/400/400?q=cap"]'::jsonb,
    'Tênis e acessórios', 8000, 5, 'ativo',
    '["goplay_card","my_points"]'::jsonb, 0
  ) RETURNING id INTO v_prod_combo;

  -- ========== S1: Não autenticado -> recusado ==========
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, NULL, NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'unauthenticated' THEN
    RAISE EXCEPTION 'S1_unauthenticated falhou: %', v_res;
  END IF;

  -- Define usuário autenticado v_user_test
  PERFORM set_config('request.jwt.claim.sub', v_user_test::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_test::TEXT, 'role', 'authenticated')::TEXT, true);

  -- ========== S2: Tentativa de Pix -> recusado imediatamente ==========
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, 'pix', NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'external_payment_disabled' THEN
    RAISE EXCEPTION 'S2_pix falhou: %', v_res;
  END IF;

  -- ========== S3: Tentativa de Credit Card -> recusado imediatamente ==========
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, 'credit_card', NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'external_payment_disabled' THEN
    RAISE EXCEPTION 'S3_credit_card falhou: %', v_res;
  END IF;

  -- ========== S4: Modalidade externa arbitrária ('boleto') -> recusado ==========
  v_res := public.purchase_store_product(v_prod_card, 1, false, 0, 'boleto', NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'external_payment_disabled' THEN
    RAISE EXCEPTION 'S4_arbitrary_external falhou: %', v_res;
  END IF;

  -- ========== S5: Invariante de estoque e artefatos após tentativas externas ==========
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_card;
  SELECT COUNT(*) INTO v_order_count FROM public.store_orders WHERE product_id = v_prod_card;
  SELECT COUNT(*) INTO v_event_count FROM public.store_order_events
    WHERE order_id IN (SELECT id FROM public.store_orders WHERE product_id = v_prod_card);
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions WHERE user_id = v_user_test;
  SELECT COUNT(*) INTO v_point_tx_count FROM public.point_transactions WHERE user_id = v_user_test;

  IF v_stock <> v_initial_stock OR v_order_count <> 0 OR v_event_count <> 0
     OR v_tx_count <> 0 OR v_point_tx_count <> 0 THEN
    RAISE EXCEPTION 'S5_invariants falhou: estoque=%, pedidos=%, eventos=%, txs=%, pts=%',
      v_stock, v_order_count, v_event_count, v_tx_count, v_point_tx_count;
  END IF;

  -- ========== S6: Sem saldo interno suficiente -> recusado antes de criar pedido ==========
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, NULL);
  IF (v_res->>'success')::BOOLEAN <> false
     OR v_res->>'error' <> 'insufficient_internal_balance'
     OR (v_res->>'missing_cents')::INTEGER <> 10000 THEN
    RAISE EXCEPTION 'S6_insufficient_internal_balance falhou: %', v_res;
  END IF;

  -- Setup de créditos na carteira pelo admin (R$ 300,00 promocional)
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  PERFORM public.admin_grant_wallet_credit(v_user_test, 30000, 'Crédito teste de segurança');

  -- Volta ao usuário comum
  PERFORM set_config('request.jwt.claim.sub', v_user_test::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_user_test::TEXT, 'role', 'authenticated')::TEXT, true);

  -- ========== S7: Compra interna válida com Cartão Goplay (goplay_card) ==========
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  v_order_id := (v_res->>'order_id')::UUID;
  SELECT promo_balance_cents INTO v_promo FROM public.goplay_wallets WHERE user_id = v_user_test;
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_card;
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions
    WHERE user_id = v_user_test AND origin = 'store_order' AND reference_id = v_order_id::TEXT;

  IF (v_res->>'success')::BOOLEAN <> true
     OR v_res->>'status' <> 'confirmado'
     OR (v_res->>'paid_with_goplay_card_cents')::INTEGER <> 10000
     OR (v_res->>'paid_with_external_cents')::INTEGER <> 0
     OR v_promo <> 20000
     OR v_stock <> v_initial_stock - 1
     OR v_tx_count <> 1 THEN
    RAISE EXCEPTION 'S7_internal_goplay_card_purchase falhou: res=%, promo=%, stock=%, txs=%',
      v_res, v_promo, v_stock, v_tx_count;
  END IF;

  -- ========== S8: Idempotência preservada ==========
  v_res := public.purchase_store_product(v_prod_card, 1, true, 0, NULL, v_idem_key);
  SELECT COUNT(*) INTO v_order_count FROM public.store_orders WHERE idempotency_key = v_idem_key;
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions
    WHERE user_id = v_user_test AND origin = 'store_order';

  IF (v_res->>'idempotent_replay')::BOOLEAN <> true
     OR v_res->>'order_id' <> v_order_id::TEXT
     OR v_order_count <> 1
     OR v_tx_count <> 1 THEN
    RAISE EXCEPTION 'S8_idempotent_replay falhou: res=%, orders=%, txs=%',
      v_res, v_order_count, v_tx_count;
  END IF;

  -- ========== S9: MyPoints sem taxa de conversão configurada -> recusado ==========
  v_res := public.purchase_store_product(v_prod_pts, 1, false, 500, NULL, NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'points_conversion_not_configured' THEN
    RAISE EXCEPTION 'S9_mypoints_no_rate falhou: %', v_res;
  END IF;

  -- ========== S9b: Combo Cartão + MyPoints sem taxa de conversão configurada -> recusado ==========
  -- Produto combo pede 600 pontos e Cartão Goplay. Com taxa NULL, a RPC deve RECUSAR (e não ignorar os pontos).
  v_res := public.purchase_store_product(v_prod_combo, 1, true, 600, NULL, NULL);
  IF (v_res->>'success')::BOOLEAN <> false OR v_res->>'error' <> 'points_conversion_not_configured' THEN
    RAISE EXCEPTION 'S9b_combo_no_rate falhou: esperado points_conversion_not_configured, obteve: %', v_res;
  END IF;

  -- Concede pontos transitórios ao usuário
  INSERT INTO public.point_transactions (user_id, amount, reason, source_id)
  VALUES (v_user_test, 1000, 'sec_test_grant', 'sec_test');

  -- Configura taxa temporária para provar o combo (1 ponto = 5 centavos)
  UPDATE public.app_configs SET value_int = 5 WHERE key = 'points_to_cents_rate';

  -- ========== S10: Combo Cartão + MyPoints com taxa configurada (cobertura 100% interna) ==========
  -- Produto custa 8000 cents. Usando 600 pontos (600 * 5 = 3000 cents) + Cartão (5000 cents).
  v_res := public.purchase_store_product(v_prod_combo, 1, true, 600, NULL, NULL);
  v_order_combo_id := (v_res->>'order_id')::UUID;
  SELECT promo_balance_cents INTO v_promo FROM public.goplay_wallets WHERE user_id = v_user_test;
  SELECT COUNT(*) INTO v_point_tx_count FROM public.point_transactions
    WHERE user_id = v_user_test AND reason = 'store_purchase_points';

  IF (v_res->>'success')::BOOLEAN <> true
     OR v_res->>'status' <> 'confirmado'
     OR (v_res->>'paid_with_goplay_card_cents')::INTEGER <> 5000
     OR (v_res->>'paid_with_my_points')::INTEGER <> 600
     OR (v_res->>'paid_with_external_cents')::INTEGER <> 0
     OR v_promo <> 15000 -- 20000 - 5000
     OR v_point_tx_count <> 1 THEN
    RAISE EXCEPTION 'S10_combo_card_and_points falhou: res=%, promo=%, pts_txs=%',
      v_res, v_promo, v_point_tx_count;
  END IF;

  -- ========== S11: Estorno admin da primeira compra (S7) ==========
  PERFORM set_config('request.jwt.claim.sub', v_admin_id::TEXT, true);
  PERFORM set_config('request.jwt.claims',
    json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_refund_store_order(v_order_id, 'Estorno teste S11');
  SELECT promo_balance_cents INTO v_promo FROM public.goplay_wallets WHERE user_id = v_user_test;
  SELECT stock INTO v_stock FROM public.store_products WHERE id = v_prod_card;

  IF (v_res->>'success')::BOOLEAN <> true
     OR v_promo <> 25000 -- 15000 remanescentes após combo + 10000 estornados da compra S7
     OR v_stock <> v_initial_stock THEN
    RAISE EXCEPTION 'S11_admin_refund falhou: res=%, promo=%, stock=%',
      v_res, v_promo, v_stock;
  END IF;

  -- ========== LIMPEZA TOTAL E RESTAURAÇÃO DE TAXA ==========
  UPDATE public.app_configs SET value_int = NULL, value_text = NULL WHERE key = 'points_to_cents_rate';

  ALTER TABLE public.wallet_transactions DISABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events DISABLE TRIGGER trg_order_events_append_only;

  DELETE FROM public.store_order_events WHERE order_id IN (
    SELECT id FROM public.store_orders WHERE user_id IN (v_user_test, v_user_no_balance)
  );
  DELETE FROM public.store_orders WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.wallet_transactions WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.goplay_wallets WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.point_transactions WHERE user_id IN (v_user_test, v_user_no_balance);
  DELETE FROM public.store_products WHERE name LIKE '[SEC_TEST]%';

  ALTER TABLE public.wallet_transactions ENABLE TRIGGER trg_wallet_tx_append_only;
  ALTER TABLE public.store_order_events ENABLE TRIGGER trg_order_events_append_only;

  -- ========== S12: Confirmação de ZERO artefatos órfãos ==========
  SELECT COUNT(*) INTO v_order_count FROM public.store_orders
    WHERE idempotency_key LIKE 'sec_test_%';
  SELECT COUNT(*) INTO v_stock FROM public.store_products
    WHERE name LIKE '[SEC_TEST]%';
  SELECT COUNT(*) INTO v_tx_count FROM public.wallet_transactions
    WHERE user_id IN (v_user_test, v_user_no_balance);
  SELECT COUNT(*) INTO v_point_tx_count FROM public.point_transactions
    WHERE user_id IN (v_user_test, v_user_no_balance);

  IF v_order_count <> 0 OR v_stock <> 0 OR v_tx_count <> 0 OR v_point_tx_count <> 0 THEN
    RAISE EXCEPTION 'S12_zero_artifacts falhou: orders=%, prods=%, txs=%, pts=%',
      v_order_count, v_stock, v_tx_count, v_point_tx_count;
  END IF;

  -- Reset config claims
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claims', '', true);

  RAISE NOTICE 'SUCESSO TOTAL: Todos os cenários (S1 a S12) da suíte de segurança passaram e o banco permanece com 0 artefatos e taxa NULL!';
END $$;
