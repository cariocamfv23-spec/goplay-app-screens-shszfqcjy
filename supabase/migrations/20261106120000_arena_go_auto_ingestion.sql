-- ============================================================================
-- Migration: 20261106120000_arena_go_auto_ingestion.sql
-- ETAPA 3.5-B — ARENA GO: CENTRAL AUTOMÁTICA DE NOTÍCIAS ESPORTIVAS
--
-- 1. Ampliação de news_sources:
--    - auto_publish: boolean (default false)
--    - last_fetched_at: timestamptz
--    - last_status: text ('success', 'error', 'idle')
--    - last_error: text
--    - consecutive_errors: integer (default 0)
-- 2. Ampliação de news_articles:
--    - canonical_url: text (URL limpa para dedupe)
--    - dedupe_hash: text (hash único md5 de canonical_url ou title+source)
--    - is_regional: boolean (default false)
--    - regional_scope: text (futebol amador, várzea, universitário, etc.)
--    - raw_guid: text
--    - source_id: uuid references news_sources(id) on delete set null
--    - Ampliação de CHECK de category e sport para modalidades esportivas completas:
--      (Futebol, Basquete, Vôlei, Tênis, Natação, Atletismo, Judô, Lutas/MMA,
--       Automobilismo, Ciclismo, Skate, Surfe, Paralímpico, Ginástica, Handebol,
--       eSports, Corrida, Amador/Várzea, Geral, Outros)
--    - Unique constraint / index condicional em dedupe_hash para garantir dedupe no banco
-- 3. Tabela news_ingestion_runs:
--    - Registro de cada execução de coleta (manual ou agendada)
--    - Métricas: total_sources, successful_sources, failed_sources,
--      items_collected, items_published, items_drafted, items_duplicated,
--      errors_summary (jsonb), triggered_by ('cron' ou 'manual:admin_uuid'),
--      duration_ms, started_at, completed_at
-- 4. app_configs:
--    - news_ingestion_interval_hours (default 2)
--    - news_ingestion_max_items_per_feed (default 25)
--    - news_ingestion_max_age_days (default 7)
-- 5. RLS e Grants para news_ingestion_runs e RPC de resumo
-- ============================================================================

-- 1. news_sources ampliação
ALTER TABLE public.news_sources
  ADD COLUMN IF NOT EXISTS auto_publish BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS last_fetched_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS last_status TEXT DEFAULT 'idle',
  ADD COLUMN IF NOT EXISTS last_error TEXT,
  ADD COLUMN IF NOT EXISTS consecutive_errors INTEGER NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.news_sources.auto_publish IS 'Se true, notícias válidas desta fonte são publicadas automaticamente.';

-- 2. news_articles ampliação e dedupe
ALTER TABLE public.news_articles
  ADD COLUMN IF NOT EXISTS canonical_url TEXT,
  ADD COLUMN IF NOT EXISTS dedupe_hash TEXT,
  ADD COLUMN IF NOT EXISTS is_regional BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS regional_scope TEXT,
  ADD COLUMN IF NOT EXISTS raw_guid TEXT,
  ADD COLUMN IF NOT EXISTS source_id UUID REFERENCES public.news_sources(id) ON DELETE SET NULL;

COMMENT ON COLUMN public.news_articles.dedupe_hash IS 'Hash único (MD5/SHA) para impedir re-ingestão de matéria já existente.';
COMMENT ON COLUMN public.news_articles.is_regional IS 'Identifica esportes amadores, várzea, ligas regionais e comunitárias.';

-- Atualização dos constraints de categoria e modalidade para abranger modalidades solicitadas
ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_category_check;

ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_category_check
  CHECK (category IN (
    'Futebol',
    'Basquete',
    'Vôlei',
    'Tênis',
    'MMA',
    'Lutas',
    'Natação',
    'Atletismo',
    'Judô',
    'Automobilismo',
    'Ciclismo',
    'Skate',
    'Surfe',
    'Paralímpico',
    'eSports',
    'Corrida',
    'Amador/Várzea',
    'Escolar/Universitário',
    'Geral',
    'Outros'
  ));

ALTER TABLE public.news_articles
  DROP CONSTRAINT IF EXISTS news_articles_sport_check;

ALTER TABLE public.news_articles
  ADD CONSTRAINT news_articles_sport_check
  CHECK (sport IN (
    'Futebol',
    'Basquete',
    'Vôlei',
    'Tênis',
    'MMA',
    'Lutas',
    'Natação',
    'Atletismo',
    'Judô',
    'Automobilismo',
    'Ciclismo',
    'Skate',
    'Surfe',
    'Paralímpico',
    'Ginástica',
    'Handebol',
    'eSports',
    'Corrida',
    'Amador/Várzea',
    'Escolar/Universitário',
    'Outros'
  ));

-- Índice único para dedupe (não permite notícias repetidas se dedupe_hash estiver preenchido)
CREATE UNIQUE INDEX IF NOT EXISTS idx_news_articles_dedupe_hash
  ON public.news_articles (dedupe_hash)
  WHERE dedupe_hash IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_news_articles_is_regional
  ON public.news_articles (is_regional)
  WHERE is_regional = true;

CREATE INDEX IF NOT EXISTS idx_news_articles_source_id
  ON public.news_articles (source_id);

-- 3. news_ingestion_runs (histórico de execuções da central de ingestão)
CREATE TABLE IF NOT EXISTS public.news_ingestion_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  triggered_by TEXT NOT NULL DEFAULT 'cron',
  status TEXT NOT NULL DEFAULT 'running'
    CHECK (status IN ('running', 'success', 'partial_error', 'failed')),
  total_sources INTEGER NOT NULL DEFAULT 0,
  successful_sources INTEGER NOT NULL DEFAULT 0,
  failed_sources INTEGER NOT NULL DEFAULT 0,
  items_collected INTEGER NOT NULL DEFAULT 0,
  items_published INTEGER NOT NULL DEFAULT 0,
  items_drafted INTEGER NOT NULL DEFAULT 0,
  items_duplicated INTEGER NOT NULL DEFAULT 0,
  errors_summary JSONB NOT NULL DEFAULT '[]'::jsonb,
  duration_ms INTEGER,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.news_ingestion_runs IS 'Histórico e telemetria de execuções da central de ingestão da Arena Go.';

CREATE INDEX IF NOT EXISTS idx_news_ingestion_runs_started_at
  ON public.news_ingestion_runs (started_at DESC);

ALTER TABLE public.news_ingestion_runs ENABLE ROW LEVEL SECURITY;

-- Apenas admins podem ler o histórico de ingestão
DROP POLICY IF EXISTS "news_ingestion_runs_admin_select" ON public.news_ingestion_runs;
CREATE POLICY "news_ingestion_runs_admin_select" ON public.news_ingestion_runs
  FOR SELECT TO authenticated
  USING (public.is_current_user_admin() = true);

-- Inserção e atualização permitidas para admin e service_role
DROP POLICY IF EXISTS "news_ingestion_runs_admin_all" ON public.news_ingestion_runs;
CREATE POLICY "news_ingestion_runs_admin_all" ON public.news_ingestion_runs
  FOR ALL TO authenticated
  USING (public.is_current_user_admin() = true)
  WITH CHECK (public.is_current_user_admin() = true);

GRANT SELECT, INSERT, UPDATE ON public.news_ingestion_runs TO authenticated;

-- 4. app_configs para ingestão de notícias
INSERT INTO public.app_configs (key, value_int, value_text, description)
VALUES
  ('news_ingestion_interval_hours', 2, '2', 'Intervalo padrão entre coletas de RSS da Arena Go em horas'),
  ('news_ingestion_max_items_per_feed', 20, '20', 'Máximo de itens processados por feed por execução'),
  ('news_ingestion_max_age_days', 7, '7', 'Janela máxima de dias para aceitar matéria de feed RSS')
ON CONFLICT (key) DO NOTHING;

-- 5. RPC para admin consultar telemetria e status da última execução
CREATE OR REPLACE FUNCTION public.get_arena_ingestion_status()
RETURNS TABLE (
  last_run_id UUID,
  last_run_status TEXT,
  last_run_started_at TIMESTAMPTZ,
  last_run_completed_at TIMESTAMPTZ,
  last_run_collected INTEGER,
  last_run_published INTEGER,
  last_run_errors JSONB,
  active_sources_count BIGINT,
  auto_publish_sources_count BIGINT,
  total_published_articles BIGINT,
  total_draft_articles BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem consultar status da ingestão.';
  END IF;

  RETURN QUERY
  SELECT
    r.id AS last_run_id,
    r.status AS last_run_status,
    r.started_at AS last_run_started_at,
    r.completed_at AS last_run_completed_at,
    r.items_collected AS last_run_collected,
    r.items_published AS last_run_published,
    r.errors_summary AS last_run_errors,
    (SELECT count(*) FROM public.news_sources WHERE is_active = true) AS active_sources_count,
    (SELECT count(*) FROM public.news_sources WHERE is_active = true AND auto_publish = true) AS auto_publish_sources_count,
    (SELECT count(*) FROM public.news_articles WHERE status = 'published') AS total_published_articles,
    (SELECT count(*) FROM public.news_articles WHERE status = 'draft') AS total_draft_articles
  FROM public.news_ingestion_runs r
  ORDER BY r.started_at DESC
  LIMIT 1;

  -- Se nunca houve run, retorna 1 linha com nulos e contagens
  IF NOT FOUND THEN
    RETURN QUERY
    SELECT
      NULL::UUID,
      'never_run'::TEXT,
      NULL::TIMESTAMPTZ,
      NULL::TIMESTAMPTZ,
      0::INTEGER,
      0::INTEGER,
      '[]'::JSONB,
      (SELECT count(*) FROM public.news_sources WHERE is_active = true),
      (SELECT count(*) FROM public.news_sources WHERE is_active = true AND auto_publish = true),
      (SELECT count(*) FROM public.news_articles WHERE status = 'published'),
      (SELECT count(*) FROM public.news_articles WHERE status = 'draft');
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_arena_ingestion_status() TO authenticated;
