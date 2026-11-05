-- ============================================================
-- Goplay — Marketplace Unificado 1.0: suíte A–N (execução)
-- Etapa 2 de 2: roda a suíte de RPCs (A–I, N), os testes de RLS
-- direta em tabela (J, K, L, M) e verifica ZERO artefatos.
-- TRANSITÓRIA: remove as próprias funções de teste ao final.
-- ============================================================

DO $outer$
DECLARE
  v_result JSONB;
  r RECORD;
  v_failed TEXT := '';
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID;
  v_user_a UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID;
  v_prod_admin UUID;
  v_rls_ok BOOLEAN;
  v_cnt INTEGER;
  v_cnt2 INTEGER;
  v_results JSONB := '{}'::JSONB;
BEGIN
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
  PERFORM set_config('role', 'postgres', true);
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
              AND user_id IN (v_user_a, '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID))
     )
     OR EXISTS (
       SELECT 1 FROM public.wallet_transactions
       WHERE user_id IN (v_user_a, '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
         AND origin IN ('admin_grant', 'store_order')
     )
     OR EXISTS (
       SELECT 1 FROM public.goplay_wallets
       WHERE user_id IN (v_user_a, '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
     )
     OR EXISTS (
       SELECT 1 FROM public.point_transactions
       WHERE user_id IN (v_user_a, '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID)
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
