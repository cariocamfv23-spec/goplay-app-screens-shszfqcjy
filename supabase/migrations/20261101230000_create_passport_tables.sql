-- Migration: create passport tables with explicit RLS policies
-- Created at 2026-11-01T23:00:00Z

-- 1. Passport Competitions
CREATE TABLE IF NOT EXISTS public.passport_competitions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  date TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Atleta',
  result TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  location TEXT,
  organizer TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Passport Certifications
CREATE TABLE IF NOT EXISTS public.passport_certifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  issuer TEXT NOT NULL,
  date TEXT NOT NULL,
  expiry TEXT,
  verified BOOLEAN NOT NULL DEFAULT false,
  credential_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Passport Goals
CREATE TABLE IF NOT EXISTS public.passport_goals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  target_date TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'achieved')),
  category TEXT NOT NULL DEFAULT 'Carreira',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_passport_comp_user_id ON public.passport_competitions(user_id);
CREATE INDEX IF NOT EXISTS idx_passport_cert_user_id ON public.passport_certifications(user_id);
CREATE INDEX IF NOT EXISTS idx_passport_goals_user_id ON public.passport_goals(user_id);

-- Enable RLS
ALTER TABLE public.passport_competitions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passport_certifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.passport_goals ENABLE ROW LEVEL SECURITY;

-- RLS Policies for passport_competitions
-- Public read: visitors can view any athlete's passport competitions
DROP POLICY IF EXISTS "passport_competitions_select_public" ON public.passport_competitions;
CREATE POLICY "passport_competitions_select_public" ON public.passport_competitions
  FOR SELECT TO public USING (true);

-- Edit only by owner
DROP POLICY IF EXISTS "passport_competitions_insert_owner" ON public.passport_competitions;
CREATE POLICY "passport_competitions_insert_owner" ON public.passport_competitions
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_competitions_update_owner" ON public.passport_competitions;
CREATE POLICY "passport_competitions_update_owner" ON public.passport_competitions
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_competitions_delete_owner" ON public.passport_competitions;
CREATE POLICY "passport_competitions_delete_owner" ON public.passport_competitions
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for passport_certifications
DROP POLICY IF EXISTS "passport_certifications_select_public" ON public.passport_certifications;
CREATE POLICY "passport_certifications_select_public" ON public.passport_certifications
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "passport_certifications_insert_owner" ON public.passport_certifications;
CREATE POLICY "passport_certifications_insert_owner" ON public.passport_certifications
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_certifications_update_owner" ON public.passport_certifications;
CREATE POLICY "passport_certifications_update_owner" ON public.passport_certifications
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_certifications_delete_owner" ON public.passport_certifications;
CREATE POLICY "passport_certifications_delete_owner" ON public.passport_certifications
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- RLS Policies for passport_goals
DROP POLICY IF EXISTS "passport_goals_select_public" ON public.passport_goals;
CREATE POLICY "passport_goals_select_public" ON public.passport_goals
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "passport_goals_insert_owner" ON public.passport_goals;
CREATE POLICY "passport_goals_insert_owner" ON public.passport_goals
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_goals_update_owner" ON public.passport_goals;
CREATE POLICY "passport_goals_update_owner" ON public.passport_goals
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "passport_goals_delete_owner" ON public.passport_goals;
CREATE POLICY "passport_goals_delete_owner" ON public.passport_goals
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Grants
GRANT SELECT ON public.passport_competitions TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.passport_competitions TO authenticated;

GRANT SELECT ON public.passport_certifications TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.passport_certifications TO authenticated;

GRANT SELECT ON public.passport_goals TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.passport_goals TO authenticated;
