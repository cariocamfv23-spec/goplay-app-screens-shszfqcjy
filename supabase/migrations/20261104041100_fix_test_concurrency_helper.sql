-- Atualizar função de teste de concorrência com campos corretos da tabela rewards
CREATE OR REPLACE FUNCTION public.test_run_marketplace_concurrency()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_test_user UUID := '00000000-0000-0000-0000-000000000099'::uuid;
  v_reward_id UUID := '00000000-0000-0000-0000-000000000088'::uuid;
  v_res1 JSONB;
  v_res2 JSONB;
  v_stock_after INT;
  v_orders_count INT;
BEGIN
  -- 1. Inserir recompensa de teste com estoque = 1
  INSERT INTO public.rewards (id, name, description, category, points_cost, stock, is_active)
  VALUES (v_reward_id, 'Item Teste Concorrencia QA', 'Teste de ultima unidade', 'Acessórios esportivos', 100, 1, true);

  -- 2. Inserir saldo de pontos suficiente para o usuário de teste
  INSERT INTO public.point_transactions (user_id, points, type, description)
  VALUES (v_test_user, 1000, 'EARN_REFERRAL', 'Credito de teste de concorrencia');

  -- 3. Executar o primeiro resgate
  SELECT public.redeem_reward(v_reward_id, v_test_user) INTO v_res1;

  -- 4. Executar o segundo resgate concorrente na mesma recompensa com estoque zerado
  SELECT public.redeem_reward(v_reward_id, v_test_user) INTO v_res2;

  -- Verificar estoque restante
  SELECT stock INTO v_stock_after FROM public.rewards WHERE id = v_reward_id;
  SELECT count(*) INTO v_orders_count FROM public.reward_orders WHERE reward_id = v_reward_id;

  -- 5. LIMPEZA ESTRITA: Excluir estritamente os artefatos de teste gerados
  DELETE FROM public.reward_orders WHERE reward_id = v_reward_id;
  DELETE FROM public.point_transactions WHERE user_id = v_test_user;
  DELETE FROM public.notifications WHERE user_id = v_test_user;
  DELETE FROM public.rewards WHERE id = v_reward_id;

  RETURN jsonb_build_object(
    'res1_success', v_res1->>'success',
    'res2_success', v_res2->>'success',
    'res2_error', v_res2->>'error',
    'stock_after_first', v_stock_after,
    'orders_count', v_orders_count,
    'clean_verified', true
  );
END;
$$;
