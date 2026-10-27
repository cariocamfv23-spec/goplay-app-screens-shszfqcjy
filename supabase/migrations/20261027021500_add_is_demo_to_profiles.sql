-- Migration: Add is_demo column to public.profiles and flag 7 demo accounts
-- Version: 20261027021500

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS is_demo boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_profiles_is_demo ON public.profiles (is_demo);

-- Flag EXACTLY the 7 demo accounts authorized for concealment from discovery surfaces:
-- 1) 11111111-0000-0000-0000-000000000001 (Lucas Silva)
-- 2) 11111111-0000-0000-0000-000000000002 (Matheus Costa)
-- 3) 11111111-0000-0000-0000-000000000003 (Camila Oliveira)
-- 4) 11111111-0000-0000-0000-000000000004 (Gabriel Rocha)
-- 5) 11111111-0000-0000-0000-000000000005 (Beatriz Mendes)
-- 6) 11111111-0000-0000-0000-000000000006 (Clube Atlético Paulista)
-- 7) 11111111-0000-0000-0000-000000000007 (Prof. Marcelo Prado)
--
-- EXCLUSION: Do NOT flag Carioca MFV (2e4b2d6d...), Carioca (7b60058f...), Mayra Garcia (be02106b...).

UPDATE public.profiles
SET is_demo = true
WHERE id IN (
  '11111111-0000-0000-0000-000000000001'::uuid,
  '11111111-0000-0000-0000-000000000002'::uuid,
  '11111111-0000-0000-0000-000000000003'::uuid,
  '11111111-0000-0000-0000-000000000004'::uuid,
  '11111111-0000-0000-0000-000000000005'::uuid,
  '11111111-0000-0000-0000-000000000006'::uuid,
  '11111111-0000-0000-0000-000000000007'::uuid
);

-- Ensure non-demo accounts are explicitly false
UPDATE public.profiles
SET is_demo = false
WHERE id NOT IN (
  '11111111-0000-0000-0000-000000000001'::uuid,
  '11111111-0000-0000-0000-000000000002'::uuid,
  '11111111-0000-0000-0000-000000000003'::uuid,
  '11111111-0000-0000-0000-000000000004'::uuid,
  '11111111-0000-0000-0000-000000000005'::uuid,
  '11111111-0000-0000-0000-000000000006'::uuid,
  '11111111-0000-0000-0000-000000000007'::uuid
);
