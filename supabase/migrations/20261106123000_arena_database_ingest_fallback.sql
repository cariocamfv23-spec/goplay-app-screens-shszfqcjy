-- ============================================================================
-- Migration: 20261106123000_arena_database_ingest_fallback.sql
-- ETAPA 3.5-B — Procedimento autônomo de inserção e atualização de notícias
-- Fornece RPCs para registrar execuções de ingestão, inserir lotes com dedupe,
-- e atualizar status de fontes diretamente no banco.
-- ============================================================================

-- RPC para inserir notícia coletada com dedupe atômico
CREATE OR REPLACE FUNCTION public.ingest_news_item(
  p_title TEXT,
  p_summary TEXT,
  p_content TEXT,
  p_source_name TEXT,
  p_source_url TEXT,
  p_canonical_url TEXT,
  p_dedupe_hash TEXT,
  p_raw_guid TEXT,
  p_source_id UUID,
  p_sport TEXT,
  p_category TEXT,
  p_author TEXT,
  p_image_url TEXT,
  p_status TEXT,
  p_is_regional BOOLEAN,
  p_regional_scope TEXT,
  p_published_at TIMESTAMPTZ
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_existing_id UUID;
  v_new_id UUID;
  v_inserted BOOLEAN := false;
BEGIN
  -- 1. Verifica dedupe por hash ou por canonical_url
  SELECT id INTO v_existing_id
  FROM public.news_articles
  WHERE (p_dedupe_hash IS NOT NULL AND dedupe_hash = p_dedupe_hash)
     OR (p_canonical_url IS NOT NULL AND canonical_url = p_canonical_url)
     OR (p_source_url IS NOT NULL AND source_url = p_source_url)
  LIMIT 1;

  IF v_existing_id IS NOT NULL THEN
    RETURN jsonb_build_object(
      'status', 'duplicated',
      'id', v_existing_id,
      'inserted', false
    );
  END IF;

  -- 2. Insere
  INSERT INTO public.news_articles (
    title,
    summary,
    content,
    source_name,
    source_url,
    canonical_url,
    dedupe_hash,
    raw_guid,
    source_id,
    sport,
    category,
    author,
    image_url,
    status,
    is_regional,
    regional_scope,
    published_at
  ) VALUES (
    p_title,
    p_summary,
    COALESCE(p_content, p_summary),
    p_source_name,
    p_source_url,
    p_canonical_url,
    p_dedupe_hash,
    p_raw_guid,
    p_source_id,
    p_sport,
    p_category,
    COALESCE(p_author, p_source_name),
    p_image_url,
    p_status,
    COALESCE(p_is_regional, false),
    p_regional_scope,
    COALESCE(p_published_at, NOW())
  )
  RETURNING id INTO v_new_id;

  RETURN jsonb_build_object(
    'status', 'inserted',
    'id', v_new_id,
    'inserted', true,
    'article_status', p_status
  );
EXCEPTION WHEN unique_violation THEN
  RETURN jsonb_build_object(
    'status', 'duplicated',
    'inserted', false
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.ingest_news_item(TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, BOOLEAN, TEXT, TIMESTAMPTZ) TO anon, authenticated, service_role;

-- RPC para registrar início de execução de ingestão
CREATE OR REPLACE FUNCTION public.record_ingestion_run_start(
  p_triggered_by TEXT DEFAULT 'manual'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_run_id UUID;
BEGIN
  INSERT INTO public.news_ingestion_runs (
    triggered_by,
    status,
    started_at
  ) VALUES (
    p_triggered_by,
    'running',
    NOW()
  )
  RETURNING id INTO v_run_id;

  RETURN v_run_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_ingestion_run_start(TEXT) TO anon, authenticated, service_role;

-- RPC para finalizar execução de ingestão
CREATE OR REPLACE FUNCTION public.record_ingestion_run_finish(
  p_run_id UUID,
  p_status TEXT,
  p_total_sources INT,
  p_successful_sources INT,
  p_failed_sources INT,
  p_items_collected INT,
  p_items_published INT,
  p_items_drafted INT,
  p_items_duplicated INT,
  p_errors_summary JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_started TIMESTAMPTZ;
  v_duration INT;
BEGIN
  SELECT started_at INTO v_started FROM public.news_ingestion_runs WHERE id = p_run_id;
  IF v_started IS NOT NULL THEN
    v_duration := GREATEST(0, (EXTRACT(EPOCH FROM (NOW() - v_started)) * 1000)::INT);
  END IF;

  UPDATE public.news_ingestion_runs
  SET
    status = p_status,
    completed_at = NOW(),
    duration_ms = v_duration,
    total_sources = p_total_sources,
    successful_sources = p_successful_sources,
    failed_sources = p_failed_sources,
    items_collected = p_items_collected,
    items_published = p_items_published,
    items_drafted = p_items_drafted,
    items_duplicated = p_items_duplicated,
    errors_summary = COALESCE(p_errors_summary, '[]'::jsonb)
  WHERE id = p_run_id;
END;
$$;

GRANT EXECUTE ON FUNCTION public.record_ingestion_run_finish(UUID, TEXT, INT, INT, INT, INT, INT, INT, INT, JSONB) TO anon, authenticated, service_role;
