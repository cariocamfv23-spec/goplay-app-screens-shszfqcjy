-- Arena Go 3.6.1 — BLOCO 1 (rodada 0.0.1424): grants corretivos para a
-- service_role (edge function ingest-news). A invocação real falhou com
-- "permission denied for table news_sources" apesar das migrations
-- 20261127232300 e 20261202000100 constarem aplicadas — mesmo padrão já
-- visto com arena_broadcasts (0.0.1417). Idempotente: reemitir é seguro.
-- app_configs recebe SELECT+UPDATE (o painel admin grava a janela global);
-- news_* recebem o conjunto usado pelo ingest (SELECT/INSERT/UPDATE) e
-- news_source_runs/news_ingestion_runs também DELETE (limpeza de telemetria
-- antiga pelo painel). Nenhuma policy é alterada — RLS intacta.

GRANT SELECT ON public.app_configs TO service_role;
GRANT UPDATE ON public.app_configs TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;

-- Leitura pública das fontes aprovadas/ativas não é afetada: news_sources não
-- tem policy para anon (apenas admin via authenticated), e o ingest usa a
-- service_role, que com BYPASSRLS + grant lê diretamente.
