-- Migration: create athlete_stats table for athlete performance foundation
-- Created at 2026-11-02T16:20:00Z
-- Explicit RLS: public read (professional athlete showcase), owner-only insert/update/delete

CREATE TABLE IF NOT EXISTS public.athlete_stats (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  season TEXT NOT NULL,
  sport TEXT NOT NULL,
  matches INTEGER CHECK (matches >= 0),
  wins INTEGER CHECK (wins >= 0),
  draws INTEGER CHECK (draws >= 0),
  losses INTEGER CHECK (losses >= 0),
  mvp INTEGER CHECK (mvp >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_athlete_stats_user_id ON public.athlete_stats(user_id);
CREATE INDEX IF NOT EXISTS idx_athlete_stats_season ON public.athlete_stats(season);
CREATE INDEX IF NOT EXISTS idx_athlete_stats_created_at ON public.athlete_stats(created_at DESC);

-- Enable RLS
ALTER TABLE public.athlete_stats ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- 1. Leitura pública para visualização profissional do perfil do atleta
DROP POLICY IF EXISTS "athlete_stats_select_public" ON public.athlete_stats;
CREATE POLICY "athlete_stats_select_public" ON public.athlete_stats
  FOR SELECT TO public USING (true);

-- 2. Atleta autenticado cria SOMENTE as próprias estatísticas
DROP POLICY IF EXISTS "athlete_stats_insert_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_insert_owner" ON public.athlete_stats
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 3. Atleta autenticado edita SOMENTE as próprias estatísticas
DROP POLICY IF EXISTS "athlete_stats_update_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_update_owner" ON public.athlete_stats
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 4. Atleta autenticado remove SOMENTE as próprias estatísticas
DROP POLICY IF EXISTS "athlete_stats_delete_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_delete_owner" ON public.athlete_stats
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Grants
GRANT SELECT ON public.athlete_stats TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.athlete_stats TO authenticated;
