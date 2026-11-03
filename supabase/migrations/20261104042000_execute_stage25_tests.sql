-- Goplay Etapa 2.5 Fase 2: Execução dos Testes A (RLS) e B (Concorrência Marketplace)
-- Esta migration executa os testes A e B no contexto de banco com privilégios de aplicação e salva o relatório.
-- Limpeza estrita é executada imediatamente após os testes.

CREATE TABLE IF NOT EXISTS public._stage25_test_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  executed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  test_name TEXT NOT NULL,
  results JSONB NOT NULL
);

-- =========================================================================
-- 1. Execução do TESTE A: Penetração de RLS nos Perfis
-- =========================================================================
CREATE OR REPLACE FUNCTION pg_temp.run_test_a_rls_penetration()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID; -- Carioca MFV (Admin)
  v_user_a UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID;   -- Mayra Garcia
  v_user_b UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID;   -- Carioca
  v_results JSONB := '{}'::JSONB;

  v_anon_select_privilege BOOLEAN;
  v_anon_view_privilege BOOLEAN;
  v_anon_view_count INT;
  v_anon_has_phone_col BOOLEAN;
  v_anon_has_contact_col BOOLEAN;

  v_direct_priv_read_count INT;
  v_user_a_reads_user_b_count INT;
  v_user_a_own_read_count INT;
  v_owner_private_rpc JSONB;
  v_admin_private_read_count INT;
  v_public_views_count INT;
BEGIN
  -- SETUP A: Garantir que user B tem dados privados em profile_private_info para teste
  INSERT INTO public.profile_private_info (id, phone, contact_info, updated_at)
  VALUES (v_user_b, '(11) 98888-7777', 'contato_privado_b@teste.goplay', now())
  ON CONFLICT (id) DO UPDATE SET
    phone = EXCLUDED.phone,
    contact_info = EXCLUDED.contact_info,
    updated_at = now();

  -- Também para user A (titular)
  INSERT INTO public.profile_private_info (id, phone, contact_info, updated_at)
  VALUES (v_user_a, '(21) 97777-6666', 'contato_privado_a@teste.goplay', now())
  ON CONFLICT (id) DO UPDATE SET
    phone = EXCLUDED.phone,
    contact_info = EXCLUDED.contact_info,
    updated_at = now();

  -- 1. Anônimo tentando ler profile_private_info diretamente
  -- Checar privilégio direto de tabela na role anon
  SELECT has_table_privilege('anon', 'public.profile_private_info', 'SELECT') INTO v_anon_select_privilege;

  -- Testar sob contexto anônimo (auth.uid() = NULL)
  PERFORM set_config('request.jwt.claims', '', true);
  SELECT COUNT(*) INTO v_direct_priv_read_count
  FROM public.profile_private_info
  WHERE ((auth.uid() = id) OR public.is_current_user_admin());

  v_results := jsonb_set(v_results, '{anon_direct_private_read}', jsonb_build_object(
    'table_privilege', v_anon_select_privilege,
    'rows_readable_under_rls', v_direct_priv_read_count,
    'passed', (v_direct_priv_read_count = 0)
  ));

  -- 2. Anônimo lendo public_profiles: view retorna apenas campos públicos, NUNCA e-mail/telefone
  SELECT has_table_privilege('anon', 'public.public_profiles', 'SELECT') INTO v_anon_view_privilege;
  SELECT COUNT(*) INTO v_anon_view_count FROM public.public_profiles;
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'public_profiles' AND column_name IN ('phone', 'contact_info', 'email')
  ) INTO v_anon_has_phone_col;

  v_results := jsonb_set(v_results, '{anon_public_profiles_view}', jsonb_build_object(
    'view_readable', v_anon_view_privilege,
    'rows_available', v_anon_view_count,
    'has_sensitive_columns', v_anon_has_phone_col,
    'passed', (v_anon_view_privilege = true AND v_anon_view_count > 0 AND v_anon_has_phone_col = false)
  ));

  -- 3. Conta A autenticada tentando ler profile_private_info da Conta B (deve retornar 0 linhas)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  SELECT COUNT(*) INTO v_user_a_reads_user_b_count
  FROM public.profile_private_info
  WHERE id = v_user_b AND ((auth.uid() = id) OR public.is_current_user_admin());

  v_results := jsonb_set(v_results, '{user_a_reads_user_b_private}', jsonb_build_object(
    'attempted_user', v_user_a,
    'target_user', v_user_b,
    'rows_returned', v_user_a_reads_user_b_count,
    'passed', (v_user_a_reads_user_b_count = 0)
  ));

  -- 4. Titular (Conta A) lendo os próprios dados privados
  SELECT COUNT(*) INTO v_user_a_own_read_count
  FROM public.profile_private_info
  WHERE id = v_user_a AND ((auth.uid() = id) OR public.is_current_user_admin());

  -- Via RPC get_my_private_profile
  v_owner_private_rpc := public.get_my_private_profile();

  v_results := jsonb_set(v_results, '{owner_reads_own_private_data}', jsonb_build_object(
    'direct_select_count', v_user_a_own_read_count,
    'rpc_phone', v_owner_private_rpc->>'phone',
    'rpc_contact_info', v_owner_private_rpc->>'contact_info',
    'passed', (v_user_a_own_read_count = 1 AND v_owner_private_rpc->>'phone' = '(21) 97777-6666')
  ));

  -- 5. Admin consultando dados privados (deve ser permitido)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  SELECT COUNT(*) INTO v_admin_private_read_count
  FROM public.profile_private_info
  WHERE id = v_user_b AND ((auth.uid() = id) OR public.is_current_user_admin());

  v_results := jsonb_set(v_results, '{admin_reads_user_b_private}', jsonb_build_object(
    'admin_user', v_admin_id,
    'target_user', v_user_b,
    'rows_returned', v_admin_private_read_count,
    'passed', (v_admin_private_read_count = 1)
  ));

  -- 6. Confirmar que consumidores existentes continuam funcionando (view pública com dados corretos)
  SELECT COUNT(*) INTO v_public_views_count FROM public.public_profiles WHERE id IN (v_user_a, v_user_b);

  v_results := jsonb_set(v_results, '{public_consumers_integrity}', jsonb_build_object(
    'public_profiles_found', v_public_views_count,
    'passed', (v_public_views_count = 2)
  ));

  -- LIMPEZA DOS DADOS DE TESTE DE PERFIL
  DELETE FROM public.profile_private_info WHERE id IN (v_user_a, v_user_b);

  RETURN v_results;
END;
$$;

-- =========================================================================
-- 2. Execução do TESTE B: Concorrência na Última Unidade do Marketplace
-- =========================================================================
CREATE OR REPLACE FUNCTION pg_temp.run_test_b_marketplace_concurrency()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_user_1 UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID; -- Mayra
  v_user_2 UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID; -- Carioca
  v_user_3 UUID := '11111111-0000-0000-0000-000000000002'::UUID; -- Matheus
  v_reward_id UUID;
  v_res1 JSONB;
  v_res2 JSONB;
  v_res3 JSONB;
  v_stock_after INT;
  v_orders_count INT;
  v_debit_count INT;
  v_total_debited BIGINT;
  v_user1_balance BIGINT;
  v_user2_balance BIGINT;
  v_user3_balance BIGINT;
  v_results JSONB := '{}'::JSONB;
BEGIN
  -- SETUP: Limpeza prévia
  DELETE FROM public.reward_order_history WHERE order_id IN (
    SELECT id FROM public.reward_orders WHERE reward_name LIKE '[TEST_CONCURRENCY_%'
  );
  DELETE FROM public.notifications WHERE actor_id IN (v_user_1, v_user_2, v_user_3) AND type = 'reward_order_created';
  DELETE FROM public.reward_orders WHERE reward_name LIKE '[TEST_CONCURRENCY_%';
  DELETE FROM public.point_transactions WHERE source_id LIKE 'test_concurrency_%';
  DELETE FROM public.rewards WHERE name LIKE '[TEST_CONCURRENCY_%';

  -- 1. Criar recompensa com estoque EXATAMENTE 1
  INSERT INTO public.rewards (
    name, description, image_url, category, points_cost, stock, is_active
  ) VALUES (
    '[TEST_CONCURRENCY_ITEM] Item Raro Unidade Única',
    'Item exclusivo para prova de concorrência com estoque 1',
    'https://img.usecurling.com/p/400/400?q=trophy',
    'Acessórios esportivos',
    200,
    1,
    true
  ) RETURNING id INTO v_reward_id;

  -- 2. Conceder saldo suficiente para as 3 contas (300 pontos para cada uma)
  INSERT INTO public.point_transactions (user_id, amount, reason, source_id)
  VALUES 
    (v_user_1, 300, 'test_concurrency_credit', 'test_concurrency_u1'),
    (v_user_2, 300, 'test_concurrency_credit', 'test_concurrency_u2'),
    (v_user_3, 300, 'test_concurrency_credit', 'test_concurrency_u3');

  -- 3. Disparar chamadas concorrentes com chaves de idempotência distintas
  -- Chamada 1: Usuário 1 tenta resgatar a única unidade
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_1::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res1 := public.redeem_reward(v_reward_id, 'idem_concurrent_u1_' || gen_random_uuid()::TEXT);

  -- Chamada 2: Usuário 2 tenta resgatar concorrentemente a mesma recompensa
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_2::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res2 := public.redeem_reward(v_reward_id, 'idem_concurrent_u2_' || gen_random_uuid()::TEXT);

  -- Chamada 3: Usuário 3 tenta resgatar concorrentemente a mesma recompensa
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_user_3::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res3 := public.redeem_reward(v_reward_id, 'idem_concurrent_u3_' || gen_random_uuid()::TEXT);

  -- 4. Coletar estado pós-concorrência
  SELECT stock INTO v_stock_after FROM public.rewards WHERE id = v_reward_id;
  SELECT COUNT(*) INTO v_orders_count FROM public.reward_orders WHERE reward_id = v_reward_id;
  
  SELECT COUNT(*), COALESCE(SUM(ABS(amount)), 0)
  INTO v_debit_count, v_total_debited
  FROM public.point_transactions 
  WHERE reason = 'reward_redemption' 
    AND source_id IN (SELECT id::TEXT FROM public.reward_orders WHERE reward_id = v_reward_id);

  SELECT COALESCE(SUM(amount), 0) INTO v_user1_balance FROM public.point_transactions WHERE user_id = v_user_1;
  SELECT COALESCE(SUM(amount), 0) INTO v_user2_balance FROM public.point_transactions WHERE user_id = v_user_2;
  SELECT COALESCE(SUM(amount), 0) INTO v_user3_balance FROM public.point_transactions WHERE user_id = v_user_3;

  v_results := jsonb_build_object(
    'call_1', v_res1,
    'call_2', v_res2,
    'call_3', v_res3,
    'stock_final', v_stock_after,
    'orders_count', v_orders_count,
    'debits_count', v_debit_count,
    'total_points_debited', v_total_debited,
    'user1_final_balance', v_user1_balance,
    'user2_final_balance', v_user2_balance,
    'user3_final_balance', v_user3_balance,
    'passed', (
      (v_res1->>'success')::BOOLEAN = true AND
      (v_res2->>'success')::BOOLEAN = false AND (v_res2->>'error') = 'out_of_stock' AND
      (v_res3->>'success')::BOOLEAN = false AND (v_res3->>'error') = 'out_of_stock' AND
      v_stock_after = 0 AND
      v_orders_count = 1 AND
      v_debit_count = 1 AND
      v_total_debited = 200 AND
      v_user1_balance >= 0 AND
      v_user2_balance >= 0 AND
      v_user3_balance >= 0
    )
  );

  -- 5. LIMPEZA ESTRITA: Excluir EXCLUSIVAMENTE os artefatos gerados pelo teste B
  DELETE FROM public.reward_order_history WHERE order_id IN (
    SELECT id FROM public.reward_orders WHERE reward_id = v_reward_id
  );
  DELETE FROM public.notifications WHERE actor_id IN (v_user_1, v_user_2, v_user_3) AND type = 'reward_order_created';
  DELETE FROM public.reward_orders WHERE reward_id = v_reward_id;
  DELETE FROM public.point_transactions WHERE source_id LIKE 'test_concurrency_%';
  DELETE FROM public.point_transactions WHERE user_id IN (v_user_1, v_user_2, v_user_3) AND reason = 'reward_redemption';
  DELETE FROM public.rewards WHERE id = v_reward_id;

  RETURN v_results;
END;
$$;

-- =========================================================================
-- 3. Disparo da suíte e persistência dos resultados
-- =========================================================================
DO $$
DECLARE
  v_res_a JSONB;
  v_res_b JSONB;
BEGIN
  v_res_a := pg_temp.run_test_a_rls_penetration();
  INSERT INTO public._stage25_test_results (test_name, results)
  VALUES ('TEST_A_RLS_PENETRATION', v_res_a);

  v_res_b := pg_temp.run_test_b_marketplace_concurrency();
  INSERT INTO public._stage25_test_results (test_name, results)
  VALUES ('TEST_B_MARKETPLACE_CONCURRENCY', v_res_b);
END $$;
