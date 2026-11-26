-- ---------------------------------------------------------------------------
-- Etapa 2.1 — Correção do indicador "Pedidos pendentes" do painel admin.
--
-- Situação anterior: admin_store_indicators contava apenas
--   store_orders.status = 'reservado'
-- O banco também tem o estado de pagamento externo pendente, que vive em
-- store_orders.external_payment_status ('pending' = aguardando pagamento via
-- Mercado Pago). Não existe status de PEDIDO 'pending' — o CHECK de
-- store_orders_status_check só permite
--   'reservado' | 'confirmado' | 'cancelado' | 'estornado'
-- (um pedido criado para pagamento externo nasce 'reservado' com
-- external_payment_status='pending').
--
-- Regra nova: 'reserved' continua sendo o total de pedidos aguardando
-- pagamento (status='reservado' — é o único estado pré-pagamento), e o
-- breakdown 'external_pending' / 'external_authorized' / 'external_other'
-- detalha em que estágio do pagamento externo eles estão. As três categorias
-- cobrem exatamente os reservados, sem sobreposição (sem duplicidade).
--
-- NENHUMA RPC financeira é alterada aqui (purchase_store_product,
-- create_reserved_store_order, confirm_store_external_payment,
-- admin_cancel_store_order, admin_refund_store_order permanecem intactas).
-- Receita confirmada continua somando APENAS status='confirmado'.
-- ---------------------------------------------------------------------------

create or replace function public.admin_store_indicators()
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_is_admin boolean := is_current_user_admin();
  v_result jsonb;
begin
  if not v_is_admin then
    raise exception 'Acesso restrito a administradores.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'products', jsonb_build_object(
      'total', (select count(*) from store_products),
      'active', (select count(*) from store_products where status = 'ativo'),
      'inactive', (select count(*) from store_products where status = 'inativo'),
      'out_of_stock', (select count(*) from store_products where stock <= 0),
      'featured', (select count(*) from store_products where is_featured and status = 'ativo')
    ),
    'orders', jsonb_build_object(
      -- Total de pedidos aguardando pagamento: status='reservado' é o único
      -- estado pré-pagamento (inclui tanto reserva interna quanto pedido
      -- criado aguardando pagamento externo via Mercado Pago).
      'reserved', (select count(*) from store_orders where status = 'reservado'),
      -- Breakdown do pagamento externo SOMENTE dentro dos 'reservado'
      -- (mutuamente exclusivos; 'external_other' pega authorized/refused/
      -- not_required — estados que ainda não confirmaram nem cancelaram).
      'external_pending', (
        select count(*) from store_orders
        where status = 'reservado' and external_payment_status = 'pending'
      ),
      'external_authorized', (
        select count(*) from store_orders
        where status = 'reservado' and external_payment_status = 'authorized'
      ),
      'external_other', (
        select count(*) from store_orders
        where status = 'reservado'
          and external_payment_status not in ('pending', 'authorized')
      ),
      'confirmed', (select count(*) from store_orders where status = 'confirmado'),
      'cancelled', (select count(*) from store_orders where status = 'cancelado'),
      'refunded',  (select count(*) from store_orders where status = 'estornado'),
      -- Receita: APENAS pedidos confirmados — pendentes/reservados NÃO contam.
      'confirmed_revenue_cents', (
        select coalesce(sum(total_cents), 0) from store_orders where status = 'confirmado'
      )
    )
  )
  into v_result;

  return v_result;
end;
$$;

grant execute on function public.admin_store_indicators() to authenticated;
revoke execute on function public.admin_store_indicators() from anon;
