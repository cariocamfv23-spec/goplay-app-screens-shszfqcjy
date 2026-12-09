-- 20261211120000_food_sport_f3_editorial.sql
-- FOOD SPORT F3 (PARTE 1 — backend editorial real)
-- Conecta a FOOD SPORT ao pipeline de notícias existente (news_articles /
-- news_sources) como central editorial de nutrição esportiva, SEM duplicar o
-- pipeline e SEM alterar a Arena Go (fontes, classificações e rotinas
-- permanecem intactas).
-- TUDO ADITIVO: colunas novas com default, nenhuma coluna renomeada/removida,
-- nenhuma policy existente da Arena Go alterada (a leitura pública já libera
-- status='published' via news_articles_select_public_published, logo a
-- consulta editorial funciona sem policy nova).

-- ==========================================================================
-- A) Colunas editoriais FOOD em news_articles (aditivas, com default)
-- ==========================================================================
ALTER TABLE public.news_articles
  ADD COLUMN IF NOT EXISTS food_categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS food_editorial_type text,
  ADD COLUMN IF NOT EXISTS food_relevance text,
  ADD COLUMN IF NOT EXISTS food_sports text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS editorial_hub text NOT NULL DEFAULT 'arena_go';

-- Domínios válidos (linhas existentes já satisfazem: null / defaults)
ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_food_editorial_type_check;
ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_food_editorial_type_check CHECK (
    food_editorial_type IS NULL OR food_editorial_type = ANY (ARRAY[
      'noticia'::text,
      'artigo_cientifico'::text,
      'pesquisa'::text,
      'institucional'::text,
      'receita'::text,
      'educativo'::text,
      'opiniao_profissional'::text,
      'experiencia_pessoal'::text
    ])
  );

ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_food_relevance_check;
ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_food_relevance_check CHECK (
    food_relevance IS NULL OR food_relevance = ANY (ARRAY[
      'principal'::text,
      'mencao'::text
    ])
  );

ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_editorial_hub_check;
ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_editorial_hub_check CHECK (
    editorial_hub = ANY (ARRAY['arena_go'::text, 'food_sport'::text])
  );

-- ==========================================================================
-- B) Índices (o status já tem idx_news_articles_status_published_at; aqui é
--    o índice parcial da consulta editorial FOOD)
-- ==========================================================================
CREATE INDEX IF NOT EXISTS idx_news_articles_food_hub
  ON public.news_articles (published_at DESC)
  WHERE editorial_hub = 'food_sport'
    AND status = 'published'
    AND food_relevance = 'principal';

CREATE INDEX IF NOT EXISTS idx_news_articles_food_status
  ON public.news_articles (status, created_at DESC)
  WHERE editorial_hub = 'food_sport';

CREATE INDEX IF NOT EXISTS idx_news_articles_food_categories
  ON public.news_articles USING gin (food_categories)
  WHERE editorial_hub = 'food_sport';

-- ==========================================================================
-- C) RPCs de consulta (SECURITY INVOKER + search_path fixado; a leitura
--    pública já é autorizada pela policy news_articles_select_public_published)
-- ==========================================================================

-- Feed público do hub FOOD SPORT: apenas publicado, relevância 'principal'
CREATE OR REPLACE FUNCTION public.food_editorial_feed(
  p_categories text[] DEFAULT NULL,
  p_sport text DEFAULT NULL,
  p_search text DEFAULT NULL,
  p_offset integer DEFAULT 0,
  p_limit integer DEFAULT 12
)
RETURNS TABLE(
  id uuid,
  title text,
  summary text,
  image_url text,
  source_name text,
  source_url text,
  author text,
  published_at timestamptz,
  food_categories text[],
  food_editorial_type text,
  food_sports text[],
  sport text
)
LANGUAGE sql
STABLE
SET search_path TO 'public'
AS $function$
  SELECT a.id,
         a.title,
         a.summary,
         a.image_url,
         a.source_name,
         a.source_url,
         a.author,
         a.published_at,
         a.food_categories,
         a.food_editorial_type,
         a.food_sports,
         a.sport
    FROM public.news_articles a
   WHERE a.editorial_hub = 'food_sport'
     AND a.status = 'published'
     AND a.food_relevance = 'principal'
     AND (p_categories IS NULL OR a.food_categories && p_categories)
     AND (p_sport IS NULL OR p_sport = ANY (a.food_sports))
     AND (
       p_search IS NULL
       OR btrim(p_search) = ''
       OR a.title ILIKE '%' || p_search || '%'
       OR a.summary ILIKE '%' || p_search || '%'
     )
   ORDER BY a.published_at DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 12), 1), 50)
   OFFSET GREATEST(COALESCE(p_offset, 0), 0)
$function$;

-- Lista editorial para moderação (admin): todos os artigos do hub FOOD SPORT.
-- SECURITY DEFINER: a tabela news_sources/news_articles tem grants restritos;
-- o definer garante acesso pelo RPC mantendo a checagem is_current_user_admin().
CREATE OR REPLACE FUNCTION public.food_editorial_admin_list(
  p_status text DEFAULT NULL,
  p_offset integer DEFAULT 0,
  p_limit integer DEFAULT 50
)
RETURNS TABLE(
  id uuid,
  title text,
  summary text,
  content text,
  image_url text,
  source_name text,
  source_url text,
  author text,
  status text,
  food_categories text[],
  food_editorial_type text,
  food_relevance text,
  food_sports text[],
  published_at timestamptz,
  created_at timestamptz
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores.';
  END IF;

  RETURN QUERY
    SELECT a.id,
           a.title,
           a.summary,
           a.content,
           a.image_url,
           a.source_name,
           a.source_url,
           a.author,
           a.status,
           a.food_categories,
           a.food_editorial_type,
           a.food_relevance,
           a.food_sports,
           a.published_at,
           a.created_at
      FROM public.news_articles a
     WHERE a.editorial_hub = 'food_sport'
       AND (p_status IS NULL OR a.status = p_status)
     ORDER BY a.created_at DESC
     LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
     OFFSET GREATEST(COALESCE(p_offset, 0), 0);
END;
$function$;

-- Moderação editorial FOOD: aprovar/publicar/rejeitar/arquivar (+ edição de
-- título/resumo). Restrito a is_current_user_admin() e ao hub food_sport —
-- NUNCA altera artigos da Arena Go.
CREATE OR REPLACE FUNCTION public.food_editorial_review(
  p_article_id uuid,
  p_action text,
  p_title text DEFAULT NULL,
  p_summary text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_new_status text;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores.';
  END IF;

  IF p_action NOT IN ('aprovar', 'publicar', 'rejeitar', 'arquivar') THEN
    RAISE EXCEPTION 'Ação inválida: %', p_action;
  END IF;

  v_new_status := CASE p_action
    WHEN 'aprovar' THEN 'draft'
    WHEN 'publicar' THEN 'published'
    ELSE 'archived'
  END;

  UPDATE public.news_articles a
     SET status = v_new_status,
         title = COALESCE(NULLIF(btrim(p_title), ''), a.title),
         summary = COALESCE(NULLIF(btrim(p_summary), ''), a.summary)
   WHERE a.id = p_article_id
     AND a.editorial_hub = 'food_sport'
   RETURNING a.id INTO p_article_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Artigo FOOD SPORT não encontrado: %', p_article_id;
  END IF;

  RETURN jsonb_build_object(
    'id', p_article_id,
    'action', p_action,
    'status', v_new_status
  );
END;
$function$;

-- ==========================================================================
-- D) Fontes de nutrição REAIS (RSS testados manualmente antes do cadastro —
--    cada um devolveu XML válido). auto_publish FALSE por decisão editorial:
--    tudo entra como 'draft' para moderação (publicação automatizada só com
--    regra editorial autorizada).
-- ==========================================================================
INSERT INTO public.news_sources
  (name, source_type, feed_url, sport_categories, is_active, auto_publish,
   collection_method, approval_status, update_frequency_hours, max_age_days,
   coverage_region)
SELECT v.name,
       'rss',
       v.feed_url,
       '{}'::text[],
       true,
       false,
       'rss',
       'approved',
       v.freq_hours,
       v.age_days,
       v.region
  FROM (
    VALUES
      ('Agência Brasil — Saúde',
       'https://agenciabrasil.ebc.com.br/rss/saude/feed.xml',
       12, 30, 'Brasil'),
      ('OMS — News (inglês)',
       'https://www.who.int/rss-feeds/news-english.xml',
       24, 90, 'Global')
  ) AS v(name, feed_url, freq_hours, age_days, region)
 WHERE NOT EXISTS (
   SELECT 1 FROM public.news_sources s WHERE s.feed_url = v.feed_url
 );

-- ==========================================================================
-- E) GRANTs (convenção do projeto: reemitir ao fim da migration — inclusive
--    service_role, cujos grants em news_* já caíram depois de migrations)
-- ==========================================================================
GRANT SELECT ON public.news_articles TO anon, authenticated, service_role;
GRANT INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, UPDATE ON public.news_sources TO service_role;

GRANT EXECUTE ON FUNCTION public.food_editorial_feed(text[], text, text, integer, integer)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.food_editorial_admin_list(text, integer, integer)
  TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.food_editorial_review(uuid, text, text, text)
  TO authenticated, service_role;

DO $$
BEGIN
  -- NOTIFY pgrst (padrão do projeto: recarregar o plano do PostgREST)
  PERFORM pg_notify('pgrst', 'reload');
END $$;
