-- Migration: Add unaccent extension and unaccent search helpers to profiles
-- Version: 20261102000000_unaccent_search.sql

CREATE EXTENSION IF NOT EXISTS unaccent;

-- Add immutable unaccent function to be used in indexes or generated columns if needed
CREATE OR REPLACE FUNCTION public.immutable_unaccent(text)
RETURNS text
LANGUAGE sql
IMMUTABLE PARALLEL SAFE STRICT
AS $$
  SELECT public.unaccent($1);
$$;

-- Add normalized search text column on public.profiles generated automatically
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS search_normalized text
GENERATED ALWAYS AS (
  lower(
    public.immutable_unaccent(
      coalesce(full_name, '') || ' ' ||
      coalesce(sport, '') || ' ' ||
      coalesce(position, '') || ' ' ||
      coalesce(city, '') || ' ' ||
      coalesce(state, '') || ' ' ||
      coalesce(club_name, '')
    )
  )
) STORED;

CREATE INDEX IF NOT EXISTS idx_profiles_search_normalized
ON public.profiles USING btree (search_normalized);
