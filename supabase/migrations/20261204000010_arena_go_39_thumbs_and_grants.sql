-- Arena Go 3.9 (0.0.1459) — parte 2: miniaturas promovidas + GRANTs
-- (parte 1: 20261204000000_arena_go_39_summary_repair.sql — resumos)
UPDATE public.news_articles
SET image_url = regexp_replace(
      image_url,
      '/(s[0-9]{1,3}(-[a-z0-9-]+)*|w[0-9]{1,3}-h[0-9]{1,3}(-[a-z0-9-]+)*)/',
      '/s1600/',
      'i'
    )
WHERE image_url ~* '^https?://([^/]*\.)?(googleusercontent\.com|bloggerusercontent\.com|blogspot\.com|ggpht\.com)/'
  AND image_url ~* '/(s[0-9]{1,3}(-[a-z0-9-]+)*|w[0-9]{1,3}-h[0-9]{1,3}(-[a-z0-9-]+)*)/';

UPDATE public.news_articles
SET image_url = regexp_replace(image_url, '/default\.jpg$', '/hqdefault.jpg', 'i')
WHERE image_url ~* '^https?://([^/]*\.)?ytimg\.com/'
  AND image_url ~* '/default\.jpg$';

GRANT SELECT ON public.news_articles TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_articles TO authenticated, service_role;
GRANT SELECT ON public.news_sources TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_sources TO authenticated, service_role;
GRANT SELECT ON public.news_source_runs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_source_runs TO authenticated, service_role;
GRANT SELECT ON public.news_ingestion_runs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO authenticated, service_role;
GRANT SELECT ON public.app_configs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.app_configs TO authenticated, service_role;
