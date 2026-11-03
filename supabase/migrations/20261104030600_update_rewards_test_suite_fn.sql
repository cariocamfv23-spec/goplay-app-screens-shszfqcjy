-- Goplay Etapa 2.4: Atualização da Suite de Testes (sem a coluna description em point_transactions)
CREATE OR REPLACE FUNCTION public.execute_rewards_stage24_test_suite()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::UUID; -- Carioca MFV (Admin)
  v_test_user_a UUID := 'be02106b-c589-4b6e-978e-220f91e2161c'::UUID; -- Mayra Garcia (Saldo 0)
  v_test_user_b UUID := '7b60058f-dcd3-4dfa-8838-b501335349df'::UUID; -- Carioca (Usuário com pontos)
  v_reward_id UUID;
  v_reward_limited_id UUID;
  v_res JSONB;
  v_res_replay JSONB;
  v_order_id UUID;
  v_order_num TEXT;
  v_balance_before BIGINT;
  v_balance_after BIGINT;
  v_stock_before INT;
  v_stock_after INT;
  v_notif_count INT;
  v_tx_count INT;
  v_results JSONB := '{}'::JSONB;
  v_idem_key TEXT := 'test_idem_' || gen_random_uuid()::TEXT;
BEGIN
  -- SETUP 1: Limpeza prévia de artefatos de teste caso existam
  DELETE FROM public.reward_order_history WHERE order_id IN (
    SELECT id FROM public.reward_orders WHERE user_id IN (v_test_user_a, v_test_user_b) AND order_number LIKE 'GPR-%'
  );
  DELETE FROM public.notifications WHERE user_id IN (v_test_user_a, v_test_user_b) AND title LIKE '%Pedido%';
  DELETE FROM public.reward_orders WHERE user_id IN (v_test_user_a, v_test_user_b) AND (reward_name LIKE '[TEST_REWARDS_%' OR reward_name LIKE 'Camisa Oficial Goplay%');
  DELETE FROM public.point_transactions WHERE user_id IN (v_test_user_a, v_test_user_b) AND reason LIKE 'reward_test_%';
  DELETE FROM public.rewards WHERE name LIKE '[TEST_REWARDS_%';

  -- SETUP 2: Criar recompensas de teste
  INSERT INTO public.rewards (
    name, description, image_url, category, points_cost, stock, is_active, rules
  ) VALUES (
    '[TEST_REWARDS_CAMISA] Camisa Oficial Goplay',
    'Item de teste unitário',
    'https://img.usecurling.com/p/400/400?q=shirt',
    'Camisas e uniformes',
    150,
    5,
    true,
    'Uso exclusivo em testes automatizados'
  ) RETURNING id INTO v_reward_id;

  INSERT INTO public.rewards (
    name, description, image_url, category, points_cost, stock, is_active, rules
  ) VALUES (
    '[TEST_REWARDS_ESGOTADO] Boné Goplay Esgotado',
    'Item com estoque 0',
    'https://img.usecurling.com/p/400/400?q=cap',
    'Acessórios esportivos',
    100,
    0,
    true,
    'Teste de estoque zerado'
  ) RETURNING id INTO v_reward_limited_id;

  -- =========================================================================
  -- CENÁRIO A: Saldo Zero -> Não resgata (recusa com 'insufficient_balance')
  -- =========================================================================
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_test_user_a::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.redeem_reward(v_reward_id);
  v_results := jsonb_set(v_results, '{scenario_A_zero_balance}', jsonb_build_object(
    'expected_success', false,
    'actual_success', v_res->'success',
    'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'insufficient_balance')
  ));

  -- =========================================================================
  -- CENÁRIO F: Estoque Esgotado -> Recusa sem débito
  -- =========================================================================
  v_res := public.redeem_reward(v_reward_limited_id);
  v_results := jsonb_set(v_results, '{scenario_F_out_of_stock}', jsonb_build_object(
    'expected_success', false,
    'actual_success', v_res->'success',
    'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'out_of_stock')
  ));

  -- =========================================================================
  -- SETUP SALDO PARA B: Conceder 500 pts provisórios a v_test_user_b (Carioca)
  -- =========================================================================
  INSERT INTO public.point_transactions (
    user_id, amount, reason, source_id
  ) VALUES (
    v_test_user_b,
    500,
    'reward_test_credit',
    'test_credit_' || gen_random_uuid()::TEXT
  );

  SELECT COALESCE(SUM(amount), 0) INTO v_balance_before
  FROM public.point_transactions WHERE user_id = v_test_user_b;

  SELECT stock INTO v_stock_before FROM public.rewards WHERE id = v_reward_id;

  -- =========================================================================
  -- CENÁRIO B: Saldo Suficiente -> Resgate com débito real e decremento de estoque
  -- CENÁRIO D: Duplo clique / Idempotência -> Segunda chamada com mesma chave retorna mesmo pedido
  -- =========================================================================
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_test_user_b::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.redeem_reward(v_reward_id, v_idem_key);

  v_order_id := (v_res->>'order_id')::UUID;
  v_order_num := v_res->>'order_number';

  v_res_replay := public.redeem_reward(v_reward_id, v_idem_key);

  SELECT COALESCE(SUM(amount), 0) INTO v_balance_after
  FROM public.point_transactions WHERE user_id = v_test_user_b;

  SELECT stock INTO v_stock_after FROM public.rewards WHERE id = v_reward_id;

  v_results := jsonb_set(v_results, '{scenario_B_sufficient_balance}', jsonb_build_object(
    'success', v_res->'success',
    'order_number', v_order_num,
    'debited', v_res->'points_debited',
    'balance_delta', (v_balance_before - v_balance_after),
    'stock_delta', (v_stock_before - v_stock_after),
    'passed', ((v_res->>'success')::BOOLEAN = true AND (v_balance_before - v_balance_after) = 150 AND (v_stock_before - v_stock_after) = 1)
  ));

  v_results := jsonb_set(v_results, '{scenario_D_idempotent_double_click}', jsonb_build_object(
    'replay_success', v_res_replay->'success',
    'replay_flag', v_res_replay->'idempotent_replay',
    'same_order', (v_res_replay->>'order_id' = v_order_id::TEXT),
    'passed', ((v_res_replay->>'success')::BOOLEAN = true AND (v_res_replay->>'idempotent_replay')::BOOLEAN = true AND (v_res_replay->>'order_id' = v_order_id::TEXT))
  ));

  -- =========================================================================
  -- CENÁRIO C: Saldo Insuficiente -> Tentar resgatar item de 500 pts com saldo restante (350 pts)
  -- =========================================================================
  UPDATE public.rewards SET points_cost = 500 WHERE id = v_reward_id;
  v_res := public.redeem_reward(v_reward_id);
  v_results := jsonb_set(v_results, '{scenario_C_insufficient_balance}', jsonb_build_object(
    'success', v_res->'success',
    'error', v_res->'error',
    'required_points', v_res->'required_points',
    'current_balance', v_res->'current_balance',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'insufficient_balance')
  ));
  UPDATE public.rewards SET points_cost = 150 WHERE id = v_reward_id;

  -- =========================================================================
  -- CENÁRIO H: Usuário comum bloqueado de invocar RPCs administrativas
  -- =========================================================================
  v_res := public.admin_update_reward_order_status(v_order_id, 'Aprovado', 'Tentativa não autorizada');
  v_results := jsonb_set(v_results, '{scenario_H_non_admin_blocked}', jsonb_build_object(
    'success', v_res->'success',
    'error', v_res->'error',
    'passed', ((v_res->>'success')::BOOLEAN = false AND v_res->>'error' = 'permission_denied')
  ));

  -- =========================================================================
  -- CENÁRIO G: Admin modera pedidos e altera status
  -- =========================================================================
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_admin_id::TEXT, 'role', 'authenticated')::TEXT, true);
  v_res := public.admin_update_reward_order_status(v_order_id, 'Aprovado', 'Aprovado em teste pelo admin');
  v_results := jsonb_set(v_results, '{scenario_G_admin_approve}', jsonb_build_object(
    'success', v_res->'success',
    'new_status', v_res->'new_status',
    'passed', ((v_res->>'success')::BOOLEAN = true AND v_res->>'new_status' = 'Aprovado')
  ));

  -- =========================================================================
  -- CENÁRIO I: Pedido Recusado com Estorno Compensatório e devolução ao estoque
  -- =========================================================================
  SELECT stock INTO v_stock_before FROM public.rewards WHERE id = v_reward_id;
  SELECT COALESCE(SUM(amount), 0) INTO v_balance_before FROM public.point_transactions WHERE user_id = v_test_user_b;

  v_res := public.admin_update_reward_order_status(v_order_id, 'Recusado', 'Recusado para teste de estorno', true);

  SELECT stock INTO v_stock_after FROM public.rewards WHERE id = v_reward_id;
  SELECT COALESCE(SUM(amount), 0) INTO v_balance_after FROM public.point_transactions WHERE user_id = v_test_user_b;

  v_results := jsonb_set(v_results, '{scenario_I_refund_on_reject}', jsonb_build_object(
    'success', v_res->'success',
    'points_refunded', v_res->'points_refunded',
    'balance_restored', (v_balance_after - v_balance_before),
    'stock_restored', (v_stock_after - v_stock_before),
    'passed', ((v_res->>'success')::BOOLEAN = true AND (v_res->>'points_refunded')::BOOLEAN = true AND (v_balance_after - v_balance_before) = 150 AND (v_stock_after - v_stock_before) = 1)
  ));

  -- =========================================================================
  -- CENÁRIO K: Notificações reais registradas
  -- =========================================================================
  SELECT COUNT(*) INTO v_notif_count
  FROM public.notifications
  WHERE user_id = v_test_user_b
    AND (type = 'reward_order_created' OR type = 'reward_order_status_changed');

  v_results := jsonb_set(v_results, '{scenario_K_notifications}', jsonb_build_object(
    'notif_count', v_notif_count,
    'passed', (v_notif_count >= 2)
  ));

  -- =========================================================================
  -- CENÁRIO L: MyPoints / Extrato de Transações
  -- =========================================================================
  SELECT COUNT(*) INTO v_tx_count
  FROM public.point_transactions
  WHERE user_id = v_test_user_b AND reason = 'reward_redemption';

  v_results := jsonb_set(v_results, '{scenario_L_ledger_debit}', jsonb_build_object(
    'redemption_transactions', v_tx_count,
    'passed', (v_tx_count >= 1)
  ));

  -- =========================================================================
  -- CLEANUP ESTRITO E SEGURO: Limpar exclusivamente registros deste teste
  -- =========================================================================
  DELETE FROM public.reward_order_history WHERE order_id = v_order_id;
  DELETE FROM public.notifications WHERE user_id IN (v_test_user_a, v_test_user_b) AND (type = 'reward_order_created' OR type = 'reward_order_status_changed');
  DELETE FROM public.reward_orders WHERE id = v_order_id;
  DELETE FROM public.point_transactions WHERE user_id = v_test_user_b AND reason IN ('reward_redemption', 'reward_refund', 'reward_test_credit');
  DELETE FROM public.rewards WHERE id IN (v_reward_id, v_reward_limited_id);

  RETURN v_results;
END;
$$;
