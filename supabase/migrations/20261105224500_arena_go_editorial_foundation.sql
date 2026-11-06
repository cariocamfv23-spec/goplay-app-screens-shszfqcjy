-- ============================================================================
-- Migration: 20261105224500_arena_go_editorial_foundation.sql
-- ETAPA 3.5-A — FUNDAÇÃO REAL DA ARENA GO (portal editorial esportivo)
--
-- 1. Tabela news_sources (fontes de notícias para ingestão e controle editorial)
-- 2. Tabela news_articles (notícias da Arena Go: rascunhos vs publicadas)
-- 3. Triggers updated_at (reutilizando handle_updated_at ou padrão do projeto)
-- 4. RLS estrita nas duas tabelas:
--    - news_sources: somente admin lê e escreve (is_current_user_admin())
--    - news_articles: leitura pública APENAS status = 'published'
--                     leitura de rascunhos restrita a admin
--                     escrita (INSERT/UPDATE/DELETE) restrita a admin
-- 5. Storage: ampliação cirúrgica de policies em public-assets para prefixo 'arena/'
--    (INSERT/UPDATE/DELETE restritos a admin via is_current_user_admin())
-- 6. Grants em news_articles e news_sources
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. news_sources
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.news_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'manual'
    CHECK (source_type IN ('rss', 'api', 'manual')),
  feed_url TEXT,
  sport_categories TEXT[] DEFAULT ARRAY[]::text[],
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.news_sources IS 'Fontes editoriais e feeds (RSS/API/Manual) para a Arena Go.';
COMMENT ON COLUMN public.news_sources.source_type IS 'Tipo da fonte: manual, rss ou api';

CREATE INDEX IF NOT EXISTS idx_news_sources_is_active
  ON public.news_sources (is_active);

-- Trigger updated_at para news_sources
DROP TRIGGER IF EXISTS trg_news_sources_updated_at ON public.news_sources;
CREATE TRIGGER trg_news_sources_updated_at
  BEFORE UPDATE ON public.news_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ----------------------------------------------------------------------------
-- 2. news_articles
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.news_articles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  summary TEXT NOT NULL DEFAULT '',
  content TEXT NOT NULL DEFAULT '',
  image_url TEXT,
  category TEXT NOT NULL
    CHECK (category IN (
      'Futebol',
      'Basquete',
      'MMA',
      'Tênis',
      'Surfe',
      'eSports',
      'Corrida',
      'Geral'
    )),
  sport TEXT NOT NULL
    CHECK (sport IN (
      'Futebol',
      'Basquete',
      'MMA',
      'Tênis',
      'Surfe',
      'eSports',
      'Corrida',
      'Vôlei',
      'Automobilismo',
      'Natação',
      'Outros'
    )),
  source_name TEXT NOT NULL,
  source_url TEXT,
  author TEXT NOT NULL DEFAULT 'Redação',
  broadcaster TEXT,
  event_date DATE,
  event_time TEXT,
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'published', 'archived')),
  is_featured BOOLEAN NOT NULL DEFAULT false,
  published_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.news_articles IS 'Artigos e notícias esportivas da Arena Go.';
COMMENT ON COLUMN public.news_articles.status IS 'draft (rascunho), published (publicado), archived (arquivado)';

CREATE INDEX IF NOT EXISTS idx_news_articles_status_published_at
  ON public.news_articles (status, published_at DESC);

CREATE INDEX IF NOT EXISTS idx_news_articles_category
  ON public.news_articles (category);

CREATE INDEX IF NOT EXISTS idx_news_articles_sport
  ON public.news_articles (sport);

CREATE INDEX IF NOT EXISTS idx_news_articles_is_featured
  ON public.news_articles (is_featured)
  WHERE is_featured = true;

-- Trigger updated_at para news_articles
DROP TRIGGER IF EXISTS trg_news_articles_updated_at ON public.news_articles;
CREATE TRIGGER trg_news_articles_updated_at
  BEFORE UPDATE ON public.news_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Trigger auxiliar: preencher published_at automaticamente quando status vira 'published' e published_at for nulo
CREATE OR REPLACE FUNCTION public.handle_news_article_publish_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'published' AND OLD.status IS DISTINCT FROM 'published' AND NEW.published_at IS NULL THEN
    NEW.published_at := now();
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_news_article_publish_timestamp ON public.news_articles;
CREATE TRIGGER trg_news_article_publish_timestamp
  BEFORE INSERT OR UPDATE ON public.news_articles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_news_article_publish_timestamp();

-- ----------------------------------------------------------------------------
-- 3. RLS — ROW LEVEL SECURITY
-- ----------------------------------------------------------------------------
ALTER TABLE public.news_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.news_articles ENABLE ROW LEVEL SECURITY;

-- 3.1 news_sources: somente admin tem leitura e escrita
DROP POLICY IF EXISTS "news_sources_admin_select" ON public.news_sources;
CREATE POLICY "news_sources_admin_select" ON public.news_sources
  FOR SELECT TO authenticated
  USING (public.is_current_user_admin() = true);

DROP POLICY IF EXISTS "news_sources_admin_insert" ON public.news_sources;
CREATE POLICY "news_sources_admin_insert" ON public.news_sources
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_user_admin() = true);

DROP POLICY IF EXISTS "news_sources_admin_update" ON public.news_sources;
CREATE POLICY "news_sources_admin_update" ON public.news_sources
  FOR UPDATE TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

DROP POLICY IF EXISTS "news_sources_admin_delete" ON public.news_sources;
CREATE POLICY "news_sources_admin_delete" ON public.news_sources
  FOR DELETE TO authenticated
  USING (public.is_current_user_admin() = true);

-- 3.2 news_articles:
-- Leitura pública de notícias PUBLICADAS
DROP POLICY IF EXISTS "news_articles_select_public_published" ON public.news_articles;
CREATE POLICY "news_articles_select_public_published" ON public.news_articles
  FOR SELECT TO public
  USING (status = 'published');

-- Leitura de rascunhos / arquivados para ADMINS
DROP POLICY IF EXISTS "news_articles_select_admin" ON public.news_articles;
CREATE POLICY "news_articles_select_admin" ON public.news_articles
  FOR SELECT TO authenticated
  USING (public.is_current_user_admin() = true);

-- Escrita de notícias restrita a ADMINS
DROP POLICY IF EXISTS "news_articles_admin_insert" ON public.news_articles;
CREATE POLICY "news_articles_admin_insert" ON public.news_articles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_current_user_admin() = true);

DROP POLICY IF EXISTS "news_articles_admin_update" ON public.news_articles;
CREATE POLICY "news_articles_admin_update" ON public.news_articles
  FOR UPDATE TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

DROP POLICY IF EXISTS "news_articles_admin_delete" ON public.news_articles;
CREATE POLICY "news_articles_admin_delete" ON public.news_articles
  FOR DELETE TO authenticated
  USING (public.is_current_user_admin() = true);

-- ----------------------------------------------------------------------------
-- 4. GRANTS
-- ----------------------------------------------------------------------------
GRANT SELECT ON public.news_articles TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.news_articles TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_sources TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. STORAGE POLICIES: ampliação para prefixo 'arena/' em public-assets
--    Mantendo isolamento e exigência de public.is_current_user_admin() = true
-- ----------------------------------------------------------------------------
DROP POLICY IF EXISTS "public_assets_admin_insert_arena" ON storage.objects;
CREATE POLICY "public_assets_admin_insert_arena" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'arena'
    AND public.is_current_user_admin() = true
  );

DROP POLICY IF EXISTS "public_assets_admin_update_arena" ON storage.objects;
CREATE POLICY "public_assets_admin_update_arena" ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'arena'
    AND public.is_current_user_admin() = true
  )
  WITH CHECK (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'arena'
    AND public.is_current_user_admin() = true
  );

DROP POLICY IF EXISTS "public_assets_admin_delete_arena" ON storage.objects;
CREATE POLICY "public_assets_admin_delete_arena" ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'public-assets'
    AND (storage.foldername(name))[1] = 'arena'
    AND public.is_current_user_admin() = true
  );
