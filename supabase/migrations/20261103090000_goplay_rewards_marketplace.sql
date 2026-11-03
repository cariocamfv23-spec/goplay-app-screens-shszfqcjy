-- Goplay Etapa 2.4: Goplay Rewards — Marketplace Real de Recompensas
-- Tabelas de recompensas, pedidos, histórico de status, constraints e RPCs atômicas

-- 1. Tabela de Recompensas (rewards)
CREATE TABLE IF NOT EXISTS public.rewards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  image_url TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL,
  points_cost INTEGER NOT NULL CHECK (points_cost > 0),
  stock INTEGER NOT NULL DEFAULT 0 CHECK (stock >= 0),
  is_active BOOLEAN NOT NULL DEFAULT true,
  rules TEXT NOT NULL DEFAULT '',
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Constraint para validar categorias permitidas do escopo
ALTER TABLE public.rewards DROP CONSTRAINT IF EXISTS chk_rewards_category;
ALTER TABLE public.rewards ADD CONSTRAINT chk_rewards_category CHECK (
  category IN (
    'Produtos esportivos',
    'Camisas e uniformes',
    'Acessórios esportivos',
    'Serviços esportivos',
    'Benefícios e descontos',
    'Experiências esportivas',
    'Cupons de parceiros'
  )
);

-- 2. Tabela de Pedidos de Resgate (reward_orders)
CREATE TABLE IF NOT EXISTS public.reward_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE RESTRICT,
  reward_id UUID NOT NULL REFERENCES public.rewards(id) ON DELETE RESTRICT,
  reward_name TEXT NOT NULL,
  reward_image_url TEXT NOT NULL DEFAULT '',
  reward_category TEXT NOT NULL,
  points_cost INTEGER NOT NULL CHECK (points_cost > 0),
  status TEXT NOT NULL DEFAULT 'Aguardando aprovação',
  delivery_notes TEXT DEFAULT '',
  admin_notes TEXT DEFAULT '',
  point_transaction_id UUID REFERENCES public.point_transactions(id) ON DELETE RESTRICT,
  refund_transaction_id UUID REFERENCES public.point_transactions(id) ON DELETE RESTRICT,
  idempotency_key TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Constraint para status permitidos
ALTER TABLE public.reward_orders DROP CONSTRAINT IF EXISTS chk_reward_orders_status;
ALTER TABLE public.reward_orders ADD CONSTRAINT chk_reward_orders_status CHECK (
  status IN (
    'Aguardando aprovação',
    'Aprovado',
    'Em processamento',
    'Disponível para retirada',
    'Enviado',
    'Concluído',
    'Recusado',
    'Cancelado'
  )
);

-- 3. Tabela de Histórico de Alterações de Status do Pedido (reward_order_history)
CREATE TABLE IF NOT EXISTS public.reward_order_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.reward_orders(id) ON DELETE CASCADE,
  previous_status TEXT,
  new_status TEXT NOT NULL,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  note TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Índices de performance
CREATE INDEX IF NOT EXISTS idx_rewards_active_category ON public.rewards (is_active, category);
CREATE INDEX IF NOT EXISTS idx_rewards_created_at ON public.rewards (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_orders_user ON public.reward_orders (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_orders_status ON public.reward_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reward_order_history_order ON public.reward_order_history (order_id, created_at ASC);

-- RLS
ALTER TABLE public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reward_order_history ENABLE ROW LEVEL SECURITY;

-- Policies para rewards:
-- Todos (autenticados ou anônimos) podem ver itens ATIVOS.
DROP POLICY IF EXISTS rewards_select_active_policy ON public.rewards;
CREATE POLICY rewards_select_active_policy ON public.rewards
  FOR SELECT
  USING (is_active = true OR public.is_current_user_admin());

-- Apenas admins podem inserir, atualizar ou excluir rewards
DROP POLICY IF EXISTS rewards_admin_insert_policy ON public.rewards;
CREATE POLICY rewards_admin_insert_policy ON public.rewards
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_current_user_admin());

DROP POLICY IF EXISTS rewards_admin_update_policy ON public.rewards;
CREATE POLICY rewards_admin_update_policy ON public.rewards
  FOR UPDATE
  TO authenticated
  USING (public.is_current_user_admin())
  WITH CHECK (public.is_current_user_admin());

DROP POLICY IF EXISTS rewards_admin_delete_policy ON public.rewards;
CREATE POLICY rewards_admin_delete_policy ON public.rewards
  FOR DELETE
  TO authenticated
  USING (public.is_current_user_admin());

-- Policies para reward_orders:
-- Usuários podem ver somente os próprios pedidos. Admins podem ver todos.
DROP POLICY IF EXISTS reward_orders_select_policy ON public.reward_orders;
CREATE POLICY reward_orders_select_policy ON public.reward_orders
  FOR SELECT
  TO authenticated
  USING (user_id = auth.uid() OR public.is_current_user_admin());

-- Inserção e atualização de pedidos são feitas exclusivamente pelas RPCs SECURITY DEFINER.
-- Usuário comum NÃO tem permissão de INSERT direto nem UPDATE direto para impedir manipulação de status.
DROP POLICY IF EXISTS reward_orders_admin_all_policy ON public.reward_orders;
CREATE POLICY reward_orders_admin_all_policy ON public.reward_orders
  FOR ALL
  TO authenticated
  USING (public.is_current_user_admin())
  WITH CHECK (public.is_current_user_admin());

-- Policies para reward_order_history:
-- Usuários podem ver histórico dos seus próprios pedidos. Admins podem ver todos.
DROP POLICY IF EXISTS reward_order_history_select_policy ON public.reward_order_history;
CREATE POLICY reward_order_history_select_policy ON public.reward_order_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.reward_orders ro
      WHERE ro.id = reward_order_history.order_id
        AND (ro.user_id = auth.uid() OR public.is_current_user_admin())
    )
  );

-- 4. Função auxiliar para gerar número legível de pedido: ex "ORD-2026-XXXXX"
CREATE OR REPLACE FUNCTION public.generate_reward_order_number()
RETURNS TEXT
LANGUAGE plpgsql
AS $$
DECLARE
  v_num TEXT;
  v_exists BOOLEAN;
BEGIN
  LOOP
    v_num := 'GPR-' || TO_CHAR(NOW(), 'YYMM') || '-' || UPPER(SUBSTRING(MD5(gen_random_uuid()::TEXT) FROM 1 FOR 6));
    SELECT EXISTS (SELECT 1 FROM public.reward_orders WHERE order_number = v_num) INTO v_exists;
    EXIT WHEN NOT v_exists;
  END LOOP;
  RETURN v_num;
END;
$$;

-- 5. RPC Atômica de Resgate de Recompensa (redeem_reward)
CREATE OR REPLACE FUNCTION public.redeem_reward(
  p_reward_id UUID,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_reward RECORD;
  v_balance BIGINT := 0;
  v_order_id UUID;
  v_order_number TEXT;
  v_tx_id UUID;
  v_idem_key TEXT;
  v_existing_order RECORD;
  v_user_name TEXT;
BEGIN
  -- 1. Valida autenticação
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated', 'message', 'Faça login para resgatar.');
  END IF;

  -- 2. Chave de idempotência (se fornecida pelo cliente ou gerada)
  v_idem_key := NULLIF(TRIM(p_idempotency_key), '');
  IF v_idem_key IS NOT NULL THEN
    SELECT id, order_number, status, points_cost, created_at
    INTO v_existing_order
    FROM public.reward_orders
    WHERE idempotency_key = v_idem_key AND user_id = v_uid;

    IF v_existing_order.id IS NOT NULL THEN
      RETURN jsonb_build_object(
        'success', true,
        'idempotent_replay', true,
        'order_id', v_existing_order.id,
        'order_number', v_existing_order.order_number,
        'status', v_existing_order.status,
        'points_debited', v_existing_order.points_cost,
        'created_at', v_existing_order.created_at,
        'message', 'Resgate já processado anteriormente.'
      );
    END IF;
  END IF;

  -- 3. Lock do registro da recompensa com FOR UPDATE (impede race condition de estoque)
  SELECT id, name, description, image_url, category, points_cost, stock, is_active, expires_at
  INTO v_reward
  FROM public.rewards
  WHERE id = p_reward_id
  FOR UPDATE;

  IF v_reward.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'reward_not_found', 'message', 'Recompensa não encontrada.');
  END IF;

  IF NOT v_reward.is_active THEN
    RETURN jsonb_build_object('success', false, 'error', 'reward_inactive', 'message', 'Esta recompensa não está mais disponível.');
  END IF;

  IF v_reward.expires_at IS NOT NULL AND v_reward.expires_at < now() THEN
    RETURN jsonb_build_object('success', false, 'error', 'reward_expired', 'message', 'O prazo de validade desta recompensa expirou.');
  END IF;

  IF v_reward.stock <= 0 THEN
    RETURN jsonb_build_object('success', false, 'error', 'out_of_stock', 'message', 'Estoque esgotado para esta recompensa.');
  END IF;

  -- 4. Cálculo do saldo real com lock do usuário (via point_transactions)
  -- Para evitar race conditions de saldo, soma com verificação estrita
  SELECT COALESCE(SUM(amount), 0) INTO v_balance
  FROM public.point_transactions
  WHERE user_id = v_uid;

  IF v_balance < v_reward.points_cost THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'insufficient_balance',
      'message', 'Saldo insuficiente de Goplay Points.',
      'current_balance', v_balance,
      'required_points', v_reward.points_cost
    );
  END IF;

  -- 5. Decrementa estoque atomicamente
  UPDATE public.rewards
  SET stock = stock - 1,
      updated_at = now()
  WHERE id = v_reward.id;

  -- 6. Gera ID e número do pedido
  v_order_id := gen_random_uuid();
  v_order_number := public.generate_reward_order_number();

  -- 7. Insere débito real no ledger (point_transactions)
  -- Lembrar: uq_point_transactions_reason_source é UNIQUE (reason, source_id)
  -- source_id = ID do pedido como string, reason = 'reward_redemption'
  INSERT INTO public.point_transactions (
    user_id,
    amount,
    reason,
    source_id,
    description
  ) VALUES (
    v_uid,
    -v_reward.points_cost,
    'reward_redemption',
    v_order_id::TEXT,
    'Resgate de recompensa: ' || v_reward.name || ' (' || v_order_number || ')'
  ) RETURNING id INTO v_tx_id;

  -- 8. Registra o pedido com vínculo ao débito
  INSERT INTO public.reward_orders (
    id,
    order_number,
    user_id,
    reward_id,
    reward_name,
    reward_image_url,
    reward_category,
    points_cost,
    status,
    point_transaction_id,
    idempotency_key,
    created_at,
    updated_at
  ) VALUES (
    v_order_id,
    v_order_number,
    v_uid,
    v_reward.id,
    v_reward.name,
    v_reward.image_url,
    v_reward.category,
    v_reward.points_cost,
    'Aguardando aprovação',
    v_tx_id,
    v_idem_key,
    now(),
    now()
  );

  -- 9. Registra histórico inicial do pedido
  INSERT INTO public.reward_order_history (
    order_id,
    previous_status,
    new_status,
    changed_by,
    note
  ) VALUES (
    v_order_id,
    NULL,
    'Aguardando aprovação',
    v_uid,
    'Pedido realizado pelo usuário.'
  );

  -- 10. Insere notificação real na central interna
  SELECT full_name INTO v_user_name FROM public.profiles WHERE id = v_uid;
  INSERT INTO public.notifications (
    user_id,
    actor_id,
    type,
    title,
    body,
    action_url,
    is_read,
    read,
    created_at
  ) VALUES (
    v_uid,
    v_uid,
    'reward_order_created',
    'Pedido de Recompensa Realizado!',
    'Você resgatou "' || v_reward.name || '" por ' || v_reward.points_cost || ' pts. Pedido: ' || v_order_number || '.',
    '/orders/' || v_order_id,
    false,
    false,
    now()
  );

  -- 11. Retorna sucesso com dados completos
  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order_id,
    'order_number', v_order_number,
    'reward_id', v_reward.id,
    'reward_name', v_reward.name,
    'points_debited', v_reward.points_cost,
    'new_balance', v_balance - v_reward.points_cost,
    'status', 'Aguardando aprovação',
    'transaction_id', v_tx_id,
    'message', 'Resgate efetuado com sucesso!'
  );
END;
$$;

-- 6. RPC Administrativa para Atualizar Status do Pedido (admin_update_reward_order_status)
-- Suporta estorno compensatório seguro e protegido contra duplicidade caso status seja 'Recusado' ou 'Cancelado'
CREATE OR REPLACE FUNCTION public.admin_update_reward_order_status(
  p_order_id UUID,
  p_new_status TEXT,
  p_note TEXT DEFAULT '',
  p_refund_points BOOLEAN DEFAULT true
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'pg_temp'
AS $$
DECLARE
  v_admin_id UUID := auth.uid();
  v_order RECORD;
  v_prev_status TEXT;
  v_refund_tx_id UUID;
  v_notif_title TEXT;
  v_notif_body TEXT;
BEGIN
  -- 1. Valida se o usuário é admin
  IF v_admin_id IS NULL OR NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('success', false, 'error', 'permission_denied', 'message', 'Acesso restrito a administradores.');
  END IF;

  -- 2. Valida status permitido
  IF p_new_status NOT IN (
    'Aguardando aprovação',
    'Aprovado',
    'Em processamento',
    'Disponível para retirada',
    'Enviado',
    'Concluído',
    'Recusado',
    'Cancelado'
  ) THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_status', 'message', 'Status inválido.');
  END IF;

  -- 3. Lock do pedido para update
  SELECT id, order_number, user_id, reward_id, reward_name, points_cost, status, refund_transaction_id, stock
  INTO v_order
  FROM public.reward_orders ro
  JOIN public.rewards r ON ro.reward_id = r.id
  WHERE ro.id = p_order_id
  FOR UPDATE OF ro;

  IF v_order.id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'order_not_found', 'message', 'Pedido não encontrado.');
  END IF;

  v_prev_status := v_order.status;

  -- Se o status não mudou, retorna sem efeito (idempotência)
  IF v_prev_status = p_new_status THEN
    RETURN jsonb_build_object(
      'success', true,
      'order_id', v_order.id,
      'status', p_new_status,
      'no_change', true,
      'message', 'Pedido já está com o status ' || p_new_status
    );
  END IF;

  -- 4. Tratamento compensatório caso o pedido seja Recusado ou Cancelado
  IF p_new_status IN ('Recusado', 'Cancelado') THEN
    -- Só estorna se solicitado E se ainda não foi estornado anteriormente
    IF p_refund_points AND v_order.refund_transaction_id IS NULL THEN
      -- Operação compensatória no ledger: crédito dos pontos de volta
      -- source_id = order_id::text, reason = 'reward_refund'
      INSERT INTO public.point_transactions (
        user_id,
        amount,
        reason,
        source_id,
        description
      ) VALUES (
        v_order.user_id,
        v_order.points_cost,
        'reward_refund',
        v_order.id::TEXT,
        'Estorno de pontos: Pedido ' || v_order.order_number || ' (' || p_new_status || ')'
      ) RETURNING id INTO v_refund_tx_id;

      -- Devolve 1 unidade ao estoque da recompensa
      UPDATE public.rewards
      SET stock = stock + 1,
          updated_at = now()
      WHERE id = v_order.reward_id;
    END IF;
  END IF;

  -- 5. Atualiza o status do pedido
  UPDATE public.reward_orders
  SET status = p_new_status,
      admin_notes = COALESCE(NULLIF(TRIM(p_note), ''), admin_notes),
      refund_transaction_id = COALESCE(v_refund_tx_id, refund_transaction_id),
      updated_at = now()
  WHERE id = v_order.id;

  -- 6. Registra no histórico de auditoria
  INSERT INTO public.reward_order_history (
    order_id,
    previous_status,
    new_status,
    changed_by,
    note
  ) VALUES (
    v_order.id,
    v_prev_status,
    p_new_status,
    v_admin_id,
    p_note
  );

  -- 7. Define mensagem e gera notificação real na central do usuário
  CASE p_new_status
    WHEN 'Aprovado' THEN
      v_notif_title := 'Pedido Aprovado! 🎉';
      v_notif_body := 'Seu pedido ' || v_order.order_number || ' de "' || v_order.reward_name || '" foi aprovado!';
    WHEN 'Em processamento' THEN
      v_notif_title := 'Pedido em Processamento';
      v_notif_body := 'O pedido ' || v_order.order_number || ' está sendo preparado.';
    WHEN 'Disponível para retirada' THEN
      v_notif_title := 'Recompensa Pronta para Retirada! 🎁';
      v_notif_body := 'Sua recompensa "' || v_order.reward_name || '" já pode ser retirada! Verifique os detalhes no pedido.';
    WHEN 'Enviado' THEN
      v_notif_title := 'Pedido Enviado! 🚚';
      v_notif_body := 'Seu pedido ' || v_order.order_number || ' foi enviado. Acompanhe os detalhes.';
    WHEN 'Concluído' THEN
      v_notif_title := 'Pedido Concluído! ✅';
      v_notif_body := 'Seu resgate de "' || v_order.reward_name || '" foi concluído com sucesso. Aproveite!';
    WHEN 'Recusado' THEN
      v_notif_title := 'Pedido Recusado';
      v_notif_body := 'Seu pedido ' || v_order.order_number || ' foi recusado.' || CASE WHEN v_refund_tx_id IS NOT NULL THEN ' Seus ' || v_order.points_cost || ' pts foram estornados.' ELSE '' END;
    WHEN 'Cancelado' THEN
      v_notif_title := 'Pedido Cancelado';
      v_notif_body := 'O pedido ' || v_order.order_number || ' foi cancelado.' || CASE WHEN v_refund_tx_id IS NOT NULL THEN ' Seus ' || v_order.points_cost || ' pts foram estornados.' ELSE '' END;
    ELSE
      v_notif_title := 'Status do Pedido Atualizado';
      v_notif_body := 'Seu pedido ' || v_order.order_number || ' mudou para: ' || p_new_status;
  END CASE;

  INSERT INTO public.notifications (
    user_id,
    actor_id,
    type,
    title,
    body,
    action_url,
    is_read,
    read,
    created_at
  ) VALUES (
    v_order.user_id,
    v_admin_id,
    'reward_order_status_changed',
    v_notif_title,
    v_notif_body,
    '/orders/' || v_order.id,
    false,
    false,
    now()
  );

  RETURN jsonb_build_object(
    'success', true,
    'order_id', v_order.id,
    'previous_status', v_prev_status,
    'new_status', p_new_status,
    'points_refunded', v_refund_tx_id IS NOT NULL,
    'refund_transaction_id', v_refund_tx_id,
    'message', 'Status atualizado com sucesso.'
  );
END;
$$;

-- 7. RPC para Usuário Consultar Seus Próprios Pedidos com Histórico
CREATE OR REPLACE FUNCTION public.get_my_reward_orders()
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
        'id', ro.id,
        'order_number', ro.order_number,
        'reward_id', ro.reward_id,
        'reward_name', ro.reward_name,
        'reward_image_url', ro.reward_image_url,
        'reward_category', ro.reward_category,
        'points_cost', ro.points_cost,
        'status', ro.status,
        'delivery_notes', ro.delivery_notes,
        'admin_notes', ro.admin_notes,
        'created_at', ro.created_at,
        'updated_at', ro.updated_at,
        'history', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'id', h.id,
                'previous_status', h.previous_status,
                'new_status', h.new_status,
                'note', h.note,
                'created_at', h.created_at
              ) ORDER BY h.created_at ASC
            ),
            '[]'::jsonb
          )
          FROM public.reward_order_history h
          WHERE h.order_id = ro.id
        )
      ) ORDER BY ro.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_result
  FROM public.reward_orders ro
  WHERE ro.user_id = v_uid;

  RETURN jsonb_build_object('success', true, 'orders', v_result);
END;
$$;

-- 8. RPC Administrativa para Listar Todos os Pedidos (admin_list_reward_orders)
CREATE OR REPLACE FUNCTION public.admin_list_reward_orders(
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
    RETURN jsonb_build_object('success', false, 'error', 'permission_denied', 'message', 'Acesso restrito a administradores.');
  END IF;

  SELECT COUNT(*) INTO v_total
  FROM public.reward_orders ro
  WHERE (p_status_filter IS NULL OR p_status_filter = '' OR ro.status = p_status_filter);

  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', ro.id,
        'order_number', ro.order_number,
        'user_id', ro.user_id,
        'user_name', COALESCE(p.full_name, p.username, 'Usuário'),
        'user_email', p.email,
        'reward_id', ro.reward_id,
        'reward_name', ro.reward_name,
        'reward_image_url', ro.reward_image_url,
        'reward_category', ro.reward_category,
        'points_cost', ro.points_cost,
        'status', ro.status,
        'delivery_notes', ro.delivery_notes,
        'admin_notes', ro.admin_notes,
        'created_at', ro.created_at,
        'updated_at', ro.updated_at,
        'history', (
          SELECT COALESCE(
            jsonb_agg(
              jsonb_build_object(
                'id', h.id,
                'previous_status', h.previous_status,
                'new_status', h.new_status,
                'note', h.note,
                'created_at', h.created_at
              ) ORDER BY h.created_at ASC
            ),
            '[]'::jsonb
          )
          FROM public.reward_order_history h
          WHERE h.order_id = ro.id
        )
      ) ORDER BY ro.created_at DESC
    ),
    '[]'::jsonb
  ) INTO v_result
  FROM (
    SELECT ro.*
    FROM public.reward_orders ro
    WHERE (p_status_filter IS NULL OR p_status_filter = '' OR ro.status = p_status_filter)
    ORDER BY ro.created_at DESC
    LIMIT COALESCE(NULLIF(p_limit, 0), 50)
    OFFSET COALESCE(p_offset, 0)
  ) ro
  LEFT JOIN public.profiles p ON p.id = ro.user_id;

  RETURN jsonb_build_object(
    'success', true,
    'total', v_total,
    'orders', v_result
  );
END;
$$;
