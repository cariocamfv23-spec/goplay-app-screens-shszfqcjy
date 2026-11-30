-- Arena Go 3.7 — Competições amadoras/comunitárias de São Paulo
-- Fonte de verdade editorial: linhas só entram validadas em fontes públicas
-- (URL de origem preservada; nada de dados fictícios).
-- Nota do projeto: toda migration que cria funções/GRANTs reemite os GRANTs
-- service_role das tabelas news_* e app_configs (costumam ser revogados).

CREATE TABLE IF NOT EXISTS public.arena_competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  name_normalized TEXT NOT NULL,
  sport TEXT NOT NULL DEFAULT 'Várzea/Futebol amador',
  organizer TEXT,
  country TEXT NOT NULL DEFAULT 'Brasil',
  state TEXT NOT NULL DEFAULT 'SP',
  city TEXT,
  region TEXT,
  category TEXT,
  age_group TEXT,
  gender TEXT,
  level TEXT,
  division TEXT,
  season TEXT,
  start_date DATE,
  end_date DATE,
  situation TEXT NOT NULL DEFAULT 'A confirmar'
    CHECK (situation IN ('Em andamento','Inscrições abertas','Programada','Encerrada','Suspensa','A confirmar')),
  regulation_url TEXT,
  official_url TEXT,
  public_page_url TEXT,
  disclosure_channel TEXT,
  source_name TEXT,
  source_url TEXT,
  description TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  validation_status TEXT NOT NULL DEFAULT 'pendente'
    CHECK (validation_status IN ('pendente','validada','rejeitada')),
  last_checked_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Dedupe por nome normalizado + cidade (briefing 3.7).
CREATE UNIQUE INDEX IF NOT EXISTS arena_competitions_dedupe_idx
  ON public.arena_competitions (name_normalized, coalesce(city, ''));

CREATE INDEX IF NOT EXISTS arena_competitions_city_idx
  ON public.arena_competitions (city);
CREATE INDEX IF NOT EXISTS arena_competitions_situation_idx
  ON public.arena_competitions (situation);

ALTER TABLE public.arena_competitions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "arena_competitions_select_public" ON public.arena_competitions;
CREATE POLICY "arena_competitions_select_public" ON public.arena_competitions
  FOR SELECT TO public
  USING (validation_status <> 'rejeitada');

DROP POLICY IF EXISTS "arena_competitions_write_admin" ON public.arena_competitions;
CREATE POLICY "arena_competitions_write_admin" ON public.arena_competitions
  FOR ALL TO authenticated
  USING (is_current_user_admin() = true)
  WITH CHECK (is_current_user_admin() = true);

CREATE OR REPLACE TRIGGER arena_competitions_touch_updated_at
  BEFORE UPDATE ON public.arena_competitions
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- Regra do projeto: migrations reemitem os GRANTs de service_role das tabelas
-- news_* e app_configs, que costumam ser revogados por migrations posteriores.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.arena_broadcasts TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_configs TO service_role;
GRANT SELECT ON public.arena_competitions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.arena_competitions TO authenticated;
