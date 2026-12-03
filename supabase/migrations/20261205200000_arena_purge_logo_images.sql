-- Arena Go 3.11 — limpeza de LOGOS GENÉRICAS em news_articles.image_url.
--
-- Problema comprovado por db_query: 48 artigos published apontavam para
-- logos/placeholders de compartilhamento das fontes em vez de foto editorial:
--   - ge.globo:  preview-share-min.png (24) + outra variante preview-share (1)
--   - UOL:       /_layout/v3/logo-30-anos/share-30-anos.png (22)
--   - Folha:     logo-folha-facebook.jpg (1)
-- Falsos positivos avaliados e MANTIDOS (fotos reais):
--   - Agência Brasil: path Drupal /default/files/ — casaria só com %default%;
--   - LINFA: hqdefault.jpg (thumbnail real do YouTube).
--
-- A correção já foi aplicada ao banco nesta rodada (48 linhas zeradas,
-- comprovado); esta migration é idempotente e fica como audit trail +
-- defesa caso a ingestão volte a gravar logo (padrões idênticos aos da edge
-- ingest-news / heurística anti-logo). NULL faz o card cair na cascata
-- existente do NewsArticleImage (acervo por modalidade com selo Ilustração).

UPDATE public.news_articles
SET image_url = NULL
WHERE status = 'published'
  AND image_url IS NOT NULL
  AND (
    image_url ILIKE '%/_layout/%'
    OR image_url ILIKE '%preview-share-%'
    OR image_url ILIKE '%share-30-anos%'
    OR image_url ILIKE '%logo-%'
    OR image_url ILIKE '%-logo.%'
    OR image_url ILIKE '%placeholder%'
  );

-- Convenção do projeto: grants de service_role em news_* caem após migrations.
GRANT SELECT, INSERT, UPDATE ON public.app_configs TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
