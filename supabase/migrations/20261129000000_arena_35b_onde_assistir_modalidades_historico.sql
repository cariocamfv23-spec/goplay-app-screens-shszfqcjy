-- ============================================================================
-- Migration: 20261129000000_arena_35b_onde_assistir_modalidades_historico.sql
-- ETAPA 3.5-B — Automação editorial: onde assistir, modalidades, histórico por fonte
-- Reutiliza news_articles / news_sources / news_ingestion_runs existentes.
-- Nada aqui remove estruturas ou políticas anteriores.
-- ============================================================================

-- 1. Modalidades (arquitetura aberta: novas modalidades = novas linhas)
CREATE TABLE IF NOT EXISTS public.arena_sports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  sort_order INTEGER NOT NULL DEFAULT 100,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO public.arena_sports (slug, name, sort_order) VALUES
  ('futebol', 'Futebol', 1),
  ('futsal', 'Futsal', 2),
  ('futebol-society', 'Futebol society', 3),
  ('basquete', 'Basquete', 4),
  ('volei', 'Vôlei', 5),
  ('tenis', 'Tênis', 6),
  ('natacao', 'Natação', 7),
  ('atletismo', 'Atletismo', 8),
  ('corrida-de-rua', 'Corrida de rua', 9),
  ('ciclismo', 'Ciclismo', 10),
  ('artes-marciais', 'Artes marciais', 11),
  ('judo', 'Judô', 12),
  ('jiu-jitsu', 'Jiu-jitsu', 13),
  ('musculacao-fitness', 'Musculação e fitness', 14),
  ('esportes-olimpicos', 'Esportes olímpicos', 15),
  ('esportes-escolares', 'Esportes escolares', 16),
  ('esportes-universitarios', 'Esportes universitários', 17),
  ('esportes-adaptados', 'Esportes adaptados', 18),
  ('outras-modalidades', 'Outras modalidades', 19)
ON CONFLICT (slug) DO NOTHING;

ALTER TABLE public.arena_sports ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "arena_sports_public_read" ON public.arena_sports;
CREATE POLICY "arena_sports_public_read"
  ON public.arena_sports FOR SELECT
  USING (is_active = true);

-- 2. Onde Assistir (transmissões oficiais, links apenas autorizados)
CREATE TABLE IF NOT EXISTS public.arena_broadcasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sport TEXT NOT NULL,
  championship TEXT,
  event_name TEXT,
  event_date DATE,
  event_time TEXT,
  broadcaster TEXT,
  channel TEXT,
  platform TEXT,
  stream_url TEXT,
  access_type TEXT CHECK (access_type IN ('gratuito','pago','assinatura','desconhecido') OR access_type IS NULL),
  status TEXT NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','live','finished','cancelled')),
  source_note TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_by UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.arena_broadcasts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "arena_broadcasts_public_read" ON public.arena_broadcasts;
CREATE POLICY "arena_broadcasts_public_read"
  ON public.arena_broadcasts FOR SELECT
  USING (is_active = true AND status <> 'cancelled');

-- 3. Histórico de execução por fonte (auditoria da automação)
CREATE TABLE IF NOT EXISTS public.news_source_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id UUID REFERENCES public.news_ingestion_runs(id) ON DELETE SET NULL,
  source_id UUID REFERENCES public.news_sources(id) ON DELETE SET NULL,
  source_name TEXT NOT NULL,
  feed_url TEXT,
  fetched_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  status TEXT NOT NULL DEFAULT 'success',
  items_found INTEGER NOT NULL DEFAULT 0,
  items_imported INTEGER NOT NULL DEFAULT 0,
  items_ignored_duplicates INTEGER NOT NULL DEFAULT 0,
  items_published INTEGER NOT NULL DEFAULT 0,
  error TEXT,
  retry_attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.news_source_runs ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename='news_source_runs' AND policyname='news_source_runs_admin_read') THEN
    CREATE POLICY "news_source_runs_admin_read"
      ON public.news_source_runs FOR SELECT
      USING (public.is_current_user_admin());
  END IF;
END $$;

-- 4. news_sources: cobertura, método de coleta, aprovação, frequência
ALTER TABLE public.news_sources
  ADD COLUMN IF NOT EXISTS coverage_region TEXT,
  ADD COLUMN IF NOT EXISTS coverage_city TEXT,
  ADD COLUMN IF NOT EXISTS coverage_state TEXT,
  ADD COLUMN IF NOT EXISTS collection_method TEXT NOT NULL DEFAULT 'rss',
  ADD COLUMN IF NOT EXISTS approval_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (approval_status IN ('approved','pending','rejected')),
  ADD COLUMN IF NOT EXISTS update_frequency_hours INTEGER NOT NULL DEFAULT 2;

-- Fontes já cadastradas e homologadas em etapas anteriores permanecem aprovadas
UPDATE public.news_sources SET approval_status = 'approved' WHERE approval_status = 'pending';

-- 5. Fontes reais adicionais (cadastro em REVISÃO — só ficam ativas após validação da URL)
INSERT INTO public.news_sources (name, source_type, feed_url, coverage_region, collection_method, is_active, auto_publish, approval_status)
SELECT v.name, 'rss', v.feed_url, 'Brasil', 'rss', false, false, 'pending'
FROM (VALUES
  ('ge.globo', 'https://ge.globo.com/rss/ge/ultimas-noticias.ghtml'),
  ('Lance!', 'https://www.lance.com.br/rss/'),
  ('CNN Esportes', 'https://www.cnnbrasil.com.br/esportes/feed/')
) AS v(name, feed_url)
WHERE NOT EXISTS (SELECT 1 FROM public.news_sources ns WHERE ns.name = v.name);
