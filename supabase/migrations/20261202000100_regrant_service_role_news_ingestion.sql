-- Arena Go 3.6.1: grants de tabela para a edge function ingest-news (service_role).
-- O ingest atual retornou "permission denied for table news_sources": a migration
-- 20261127232300 garantiu os grants, mas o padrão deste projeto (comprovado na
-- 0.0.1417) é que migrations que regeneram objects podem perder grants — reemitem
-- de forma idempotente, agora incluindo a coluna nova max_age_days.

GRANT SELECT, INSERT, UPDATE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_ingestion_runs TO service_role;
