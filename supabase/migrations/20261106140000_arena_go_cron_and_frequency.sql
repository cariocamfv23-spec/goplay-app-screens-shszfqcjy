-- 20261106140000_arena_go_cron_and_frequency.sql
-- Alinhamento de chave de configuração de frequência, suporte a pg_cron quando presente
-- e retorno da frequência configurada em get_arena_ingestion_status.

-- 1. Inserir chave de configuração padrão caso não exista
INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
VALUES (
  'arena_news_ingest_frequency_hours',
  2,
  '2',
  'Frequência em horas para a ingestão automática autônoma de notícias da Arena Go.',
  now()
)
ON CONFLICT (key) DO UPDATE
SET value_int = COALESCE(public.app_configs.value_int, 2),
    updated_at = now();

-- 2. Derrubar versão anterior de get_arena_ingestion_status e recriar com ingestion_frequency_hours
DROP FUNCTION IF EXISTS public.get_arena_ingestion_status();

CREATE OR REPLACE FUNCTION public.get_arena_ingestion_status()
 RETURNS TABLE(
   last_run_id uuid,
   last_run_status text,
   last_run_started_at timestamp with time zone,
   last_run_completed_at timestamp with time zone,
   last_run_collected integer,
   last_run_published integer,
   last_run_errors jsonb,
   active_sources_count bigint,
   auto_publish_sources_count bigint,
   total_published_articles bigint,
   total_draft_articles bigint,
   ingestion_frequency_hours integer
 )
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_freq INTEGER;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem consultar status da ingestão.';
  END IF;

  SELECT COALESCE(value_int, 2) INTO v_freq
  FROM public.app_configs
  WHERE key = 'arena_news_ingest_frequency_hours';

  IF v_freq IS NULL THEN
    v_freq := 2;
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
    (SELECT count(*) FROM public.news_articles WHERE status = 'draft') AS total_draft_articles,
    v_freq AS ingestion_frequency_hours
  FROM public.news_ingestion_runs r
  ORDER BY r.started_at DESC
  LIMIT 1;

  -- Se nunca houve run, retorna 1 linha com contagens e nulos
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
      (SELECT count(*) FROM public.news_articles WHERE status = 'draft'),
      v_freq;
  END IF;
END;
$function$;

-- 3. Função RPC para o Admin configurar a frequência
CREATE OR REPLACE FUNCTION public.set_arena_ingestion_frequency(p_hours integer)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  v_hours integer;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RAISE EXCEPTION 'Acesso negado: apenas administradores podem alterar a frequência de ingestão.';
  END IF;

  v_hours := GREATEST(1, LEAST(24, COALESCE(p_hours, 2)));

  INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
  VALUES (
    'arena_news_ingest_frequency_hours',
    v_hours,
    v_hours::text,
    'Frequência em horas para a ingestão automática autônoma de notícias da Arena Go.',
    now()
  )
  ON CONFLICT (key) DO UPDATE
  SET value_int = v_hours,
      value_text = v_hours::text,
      updated_at = now();

  RETURN v_hours;
END;
$function$;

-- 4. Tentativa condicional e segura de agendar pg_cron caso a extensão esteja disponível no cluster
DO $do$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'pg_cron') THEN
    BEGIN
      PERFORM cron.schedule(
        'arena_go_auto_ingestion_2h',
        '0 */2 * * *',
        $$SELECT 1$$
      );
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'pg_cron presente mas agendamento ignorado: %', SQLERRM;
    END;
  END IF;
END;
$do$;
