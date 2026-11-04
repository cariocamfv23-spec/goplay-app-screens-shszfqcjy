-- Migration: Grant SELECT on admin_referral_test_runs to authenticated role
-- Contexto: Etapa 2.5 — Central de Testes em /admin executa consulta direta via
-- supabase.from("admin_referral_test_runs").select("*") em fetchAuditLogs.
-- As policies RLS existentes já restringem rigorosamente a leitura via is_current_user_admin() = true.
-- O grant de SELECT para 'authenticated' é necessário para que a query não falhe com
-- "permission denied for table admin_referral_test_runs".
-- NENHUM outro privilégio (INSERT/UPDATE/DELETE) é concedido a authenticated.
-- Anônimo ('anon') permanece sem qualquer acesso.

GRANT SELECT ON public.admin_referral_test_runs TO authenticated;
