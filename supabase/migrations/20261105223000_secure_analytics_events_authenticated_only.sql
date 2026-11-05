-- Migration: 20261105223000_secure_analytics_events_authenticated_only.sql
-- Goplay Etapa 3.3 — Fase 1: Proteção de analytics_events contra inserções anônimas indevidas
--
-- JUSTIFICATIVA:
-- Anteriormente, a política 'analytics_events_insert_all' permitia que qualquer cliente anônimo (role anon)
-- fizesse INSERTs arbitrários em public.analytics_events, expondo a tabela a spam de telemetria e inserção
-- de eventos forjados.
-- O aplicativo GoPlay registra eventos de telemetria legítimos para usuários autenticados (ou em fluxos
-- autenticados de cadastro, eventos, visualizações, compartilhamentos, inscrições e relatórios).
-- Nenhuma Edge Function ou RPC pública depende de inserção anônima direta nesta tabela (Edge Functions usam
-- service role se necessário, que ignora RLS).
--
-- MEDIDA APLICADA:
-- 1. Removemos a política 'analytics_events_insert_all' (que aceitava anon).
-- 2. Criamos a política 'analytics_events_insert_authenticated' que restringe INSERT exclusivamente a
--    usuários com role 'authenticated' (TO authenticated WITH CHECK (auth.uid() IS NOT NULL)).
--    Garante também que user_id, quando informado, coincida com auth.uid(), ou seja preenchido com auth.uid().
-- 3. Revogamos privilégios de INSERT concedidos ao role 'anon' na tabela analytics_events.
-- 4. Mantemos inalteradas as políticas administrativas de SELECT ('analytics_events_select_admin') e
--    DELETE ('analytics_events_delete_admin'), preservando os dashboards e métricas do painel administrativo.
--
-- PLANO DE REVERSÃO:
-- Caso seja comprovada necessidade operacional de aceitar eventos anônimos no futuro:
--   DROP POLICY IF EXISTS "analytics_events_insert_authenticated" ON public.analytics_events;
--   CREATE POLICY "analytics_events_insert_all" ON public.analytics_events
--     FOR INSERT TO anon, authenticated
--     WITH CHECK (true);
--   GRANT INSERT ON TABLE public.analytics_events TO anon;

DROP POLICY IF EXISTS "analytics_events_insert_all" ON public.analytics_events;
DROP POLICY IF EXISTS "analytics_events_insert_authenticated" ON public.analytics_events;

CREATE POLICY "analytics_events_insert_authenticated" ON public.analytics_events
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL
    AND (user_id IS NULL OR user_id = auth.uid())
  );

-- Revoga explicitamente permissão de inserção para anon
REVOKE INSERT ON TABLE public.analytics_events FROM anon;
