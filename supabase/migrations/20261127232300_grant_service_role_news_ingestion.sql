-- Etapa 3.5-B: garantir que a service_role (usada pela edge function ingest-news)
-- tenha GRANT de tabela nas tabelas de ingestão de notícias.
-- O erro real observado na execução foi: "permission denied for table news_sources".
-- RLS já cobre o acesso de usuários; aqui garantimos apenas os grants de tabela.

GRANT SELECT ON public.app_configs TO service_role;

GRANT SELECT, INSERT, UPDATE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_ingestion_runs TO service_role;
