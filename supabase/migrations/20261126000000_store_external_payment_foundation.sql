-- ============================================================================
-- ETAPA C (fundação aditiva) + ETAPA D (fail-closed) — Pagamento externo (MP)
-- Loja Oficial GoPlay — Marketplace Unificado 1.0
--
-- PRESERVAÇÃO: nenhuma coluna existente é alterada ou removida; nenhuma RPC
-- crítica (purchase_store_product / admin_refund_store_order /
-- admin_cancel_store_order) é tocada nesta migration. O fluxo interno com
-- Cartão Goplay / MyPoints permanece bit a bit igual.
--
-- A tabela store_orders JÁ POSSUI as colunas do ciclo externo:
--   external_payment_method ('credit_card'|'pix'|null, CHECK),
--   external_payment_status ('not_required'|'pending'|'authorized'|'paid'|
--     'refused'|'refunded'|'cancelled', CHECK),
--   external_payment_ref (índice idx_store_orders_external_ref existente).
-- Esta migration adiciona APENAS o que falta para o fluxo MP:
--   external_payment_id           — id do pagamento no MP; ÚNICO ⇒ idempotência
--                                   (notificação duplicada não reconfirma).
--   external_payment_preference_id— preferência criada no SERVIDOR.
--   external_paid_at              — momento da confirmação legítima.
-- Contrato:
--   * pedido nasce status 'reservado' com external_payment_status 'pending';
--   * external_payment_ref = 'store_order:' || order_number ⇒ roteia o webhook
--     para store_orders sem colidir com o fluxo de unlock;
--   * sem MERCADO_PAGO_ACCESS_TOKEN / MERCADO_PAGO_WEBHOOK_SECRET no ambiente,
--     o webhook permanece fail-closed (nenhuma confirmação falsa).
-- ============================================================================

-- 1. Colunas de pagamento externo que faltavam (aditivas, nulas por padrão)
ALTER TABLE public.store_orders
  ADD COLUMN IF NOT EXISTS external_payment_id text,
  ADD COLUMN IF NOT EXISTS external_payment_preference_id text,
  ADD COLUMN IF NOT EXISTS external_paid_at timestamptz;

COMMENT ON COLUMN public.store_orders.external_payment_id IS
  'ID do pagamento no Mercado Pago. Único — garante idempotência do webhook.';
COMMENT ON COLUMN public.store_orders.external_payment_preference_id IS
  'ID da preferência MP criada no servidor (edge function create-store-payment).';
COMMENT ON COLUMN public.store_orders.external_paid_at IS
  'Momento da confirmação legítima (webhook assinado + consulta API MP). Nulo enquanto pendente.';

-- 2. Idempotência: um mesmo pagamento do MP só pode confirmar UM pedido
CREATE UNIQUE INDEX IF NOT EXISTS store_orders_external_payment_id_uidx
  ON public.store_orders (external_payment_id)
  WHERE external_payment_id IS NOT NULL;
