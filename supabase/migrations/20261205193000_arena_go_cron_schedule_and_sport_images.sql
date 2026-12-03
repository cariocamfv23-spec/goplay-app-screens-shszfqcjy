-- Arena Go 3.11 (0.0.1478) — agendamento automático da ingestão + catálogo de acervo.
--
-- 1) AGENDAMENTO (pg_cron + pg_net):
--    O cron nativo da plataforma (Builder) está BLOQUEADO neste projeto (já
--    comprovado em rodadas anteriores). O mecanismo suportado pela plataforma
--    (Supabase) é pg_cron + pg_net: o job dispara a edge function ingest-news
--    via HTTP a cada 2 horas (0 */2 * * *), SEM disparo manual.
--    - A edge ingest-news já aceita chamada SEM Authorization (path cron,
--      triggered_by='cron') e já registra cada execução/falha em
--      news_ingestion_runs / news_source_runs / news_sources.last_error —
--      portanto a ingestão em si NÃO foi tocada (dedupe, janelas, classificação
--      intactos). Falha registrada → nova tentativa na próxima janela (o job
--      re-dispara a cada 2h independentemente do resultado anterior).
--    - trigger_arena_news_ingestion() registra o último disparo em
--      app_configs('arena_news_cron_last_dispatch') e, se o dispatch HTTP em si
--      falhar, registra em app_configs('arena_news_cron_last_error').
--
-- 2) ACERVO DE FOTOS POR MODALIDADE (catálogo no banco):
--    Tabela arena_sport_images documenta uma foto ilustrativa por modalidade
--    (arquivos efetivamente hospedados no bucket público 'public-assets' do
--    Storage deste projeto, sob arena/illustrations/<slug>.jpg, pela edge
--    seed-arena-images — NUNCA hotlink de CDN externo em runtime). A exibição
--    no app usa a URL pública do Storage; gradiente+ícone permanece último
--    recurso (para modalidade sem foto ou acervo indisponível).
--
-- Convenção do projeto: reemitir GRANTs service_role ao final.

-- ---------------------------------------------------------------------------
-- 1) Extensões de agendamento (disponíveis no cluster, comprovado via
--    pg_available_extensions: pg_cron 1.6.4 / pg_net 0.20.4)
-- ---------------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ---------------------------------------------------------------------------
-- 2) Função de disparo (chama a edge ingest-news; registra dispatch/erro)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trigger_arena_news_ingestion()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, net
AS $function$
DECLARE
  v_url text := 'https://xjpzglglpkeggpywqtac.supabase.co/functions/v1/ingest-news';
  v_request bigint;
BEGIN
  -- Chamada assíncrona via pg_net. Sem header Authorization: a edge já trata
  -- chamada sem token como triggered_by='cron' (comportamento existente).
  SELECT net.http_post(
    v_url,
    '{}'::jsonb,
    '{}'::jsonb,
    jsonb_build_object('Content-Type', 'application/json'),
    120000
  ) INTO v_request;

  -- Registro do último disparo bem-sucedido do dispatch (sucesso = requisição
  -- aceita pelo pg_net; o resultado da ingestão fica na telemetria da edge).
  INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
  VALUES (
    'arena_news_cron_last_dispatch',
    NULL,
    to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'Último disparo do pg_cron (arena-go-ingest-news-2h) à edge ingest-news.',
    now()
  )
  ON CONFLICT (key) DO UPDATE
  SET value_text = EXCLUDED.value_text,
      updated_at = now();

  -- Dispatch aceito: limpa erro anterior, se houver
  DELETE FROM public.app_configs WHERE key = 'arena_news_cron_last_error';
EXCEPTION WHEN OTHERS THEN
  -- Falha do dispatch (pg_net indisponível, rede etc.): registrar para
  -- diagnóstico. A próxima janela do cron tenta novamente (2h).
  INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
  VALUES (
    'arena_news_cron_last_error',
    NULL,
    left(SQLERRM, 500),
    'Erro do último disparo do pg_cron à edge ingest-news (re-tenta na próxima janela).',
    now()
  )
  ON CONFLICT (key) DO UPDATE
  SET value_text = EXCLUDED.value_text,
      updated_at = now();
END;
$function$;

-- ---------------------------------------------------------------------------
-- 3) Job do cron: a cada 2 horas (idempotente — recria com o mesmo nome)
-- ---------------------------------------------------------------------------
DO $do$
BEGIN
  -- Remove job anterior com o mesmo nome, se existir (idempotência)
  BEGIN
    PERFORM cron.unschedule('arena-go-ingest-news-2h');
  EXCEPTION WHEN OTHERS THEN
    NULL; -- job ainda não existia
  END;

  PERFORM cron.schedule(
    'arena-go-ingest-news-2h',
    '0 */2 * * *',
    $job$SELECT public.trigger_arena_news_ingestion();$job$
  );
END;
$do$;

-- ---------------------------------------------------------------------------
-- 4) Catálogo do acervo: arena_sport_images
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.arena_sport_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sport text NOT NULL UNIQUE,
  slug text NOT NULL,
  storage_path text NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'ready')),
  source_note text NOT NULL DEFAULT 'Foto ilustrativa de acervo hospedada no Storage do projeto',
  is_active boolean NOT NULL DEFAULT true,
  uploaded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.arena_sport_images IS 'Acervo de fotos ilustrativas por modalidade da Arena Go — arquivos no bucket public-assets (Storage do projeto), sem hotlink externo.';

ALTER TABLE public.arena_sport_images ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "arena_sport_images_select_public" ON public.arena_sport_images;
CREATE POLICY "arena_sport_images_select_public" ON public.arena_sport_images
  FOR SELECT TO public
  USING (is_active = true AND status = 'ready');

DROP POLICY IF EXISTS "arena_sport_images_service_write" ON public.arena_sport_images;
CREATE POLICY "arena_sport_images_service_write" ON public.arena_sport_images
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Catálogo inicial: uma entrada por modalidade do classificador (o arquivo é
-- enviado pela edge seed-arena-images, que marca status='ready').
INSERT INTO public.arena_sport_images (sport, slug, storage_path, status) VALUES
  ('Futebol', 'futebol', 'arena/illustrations/futebol.jpg', 'pending'),
  ('Basquete', 'basquete', 'arena/illustrations/basquete.jpg', 'pending'),
  ('Vôlei', 'volei', 'arena/illustrations/volei.jpg', 'pending'),
  ('Tênis', 'tenis', 'arena/illustrations/tenis.jpg', 'pending'),
  ('MMA', 'mma', 'arena/illustrations/mma.jpg', 'pending'),
  ('Lutas', 'lutas', 'arena/illustrations/lutas.jpg', 'pending'),
  ('Natação', 'natacao', 'arena/illustrations/natacao.jpg', 'pending'),
  ('Atletismo', 'atletismo', 'arena/illustrations/atletismo.jpg', 'pending'),
  ('Judô', 'judo', 'arena/illustrations/judo.jpg', 'pending'),
  ('Automobilismo', 'automobilismo', 'arena/illustrations/automobilismo.jpg', 'pending'),
  ('Ciclismo', 'ciclismo', 'arena/illustrations/ciclismo.jpg', 'pending'),
  ('Skate', 'skate', 'arena/illustrations/skate.jpg', 'pending'),
  ('Surfe', 'surfe', 'arena/illustrations/surfe.jpg', 'pending'),
  ('Paralímpico', 'paralimpico', 'arena/illustrations/paralimpico.jpg', 'pending'),
  ('Ginástica', 'ginastica', 'arena/illustrations/ginastica.jpg', 'pending'),
  ('Handebol', 'handebol', 'arena/illustrations/handebol.jpg', 'pending'),
  ('eSports', 'esports', 'arena/illustrations/esports.jpg', 'pending'),
  ('Corrida', 'corrida', 'arena/illustrations/corrida.jpg', 'pending'),
  ('Amador/Várzea', 'amador-varzea', 'arena/illustrations/amador-varzea.jpg', 'pending'),
  ('Escolar/Universitário', 'escolar-universitario', 'arena/illustrations/escolar-universitario.jpg', 'pending'),
  ('Outros', 'outros', 'arena/illustrations/outros.jpg', 'pending')
ON CONFLICT (sport) DO UPDATE
SET slug = EXCLUDED.slug,
    storage_path = EXCLUDED.storage_path,
    updated_at = now();

CREATE INDEX IF NOT EXISTS idx_arena_sport_images_sport
  ON public.arena_sport_images (sport) WHERE is_active = true;

-- ---------------------------------------------------------------------------
-- 5) Convenção do projeto: reemitir GRANTs service_role
-- ---------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.arena_sport_images TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_configs TO service_role;
