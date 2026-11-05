-- ============================================================
-- Goplay — Marketplace Unificado 1.0: correção da fundação
-- A migration 20261104120000 concedeu apenas SELECT em
-- store_products; a administração precisa de INSERT/UPDATE/DELETE
-- (a barreira real é a policy RLS store_products_admin_write,
--  restrita a is_current_user_admin()).
-- Idempotente. Sem dados, sem funções, sem RLS nova.
-- ============================================================

GRANT INSERT, UPDATE, DELETE ON public.store_products TO authenticated;
