-- Migration: get_public_athlete_stats secure RPC
-- Restores safe public querying of authorized athlete sports stats after athlete_stats table SELECT restriction.
--
-- Security rules enforced:
-- 1. Requires valid athlete target user_id belonging to an existing profile.
-- 2. Returns ONLY authorized sports fields:
--    id, user_id, season, season_normalized, sport, matches, wins, draws, losses, mvp, info_status, created_at, updated_at
-- 3. NEVER returns notes.
-- 4. NEVER returns email, phone, contact info or private columns.
-- 5. info_status is safely returned as 'informed' or 'confirmed'.
-- 6. SECURITY DEFINER with fixed search_path = public, pg_temp.
-- 7. Executable by anon, authenticated, service_role.

CREATE OR REPLACE FUNCTION public.get_public_athlete_stats(p_athlete_id uuid)
RETURNS TABLE (
  id uuid,
  user_id uuid,
  season text,
  season_normalized text,
  sport text,
  matches integer,
  wins integer,
  draws integer,
  losses integer,
  mvp integer,
  info_status text,
  created_at timestamp with time zone,
  updated_at timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  -- Validate that input is not null
  IF p_athlete_id IS NULL THEN
    RETURN;
  END IF;

  -- Validate that athlete profile exists (eligible profile)
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE profiles.id = p_athlete_id) THEN
    RETURN;
  END IF;

  -- Return only authorized sports statistics, ordered by most recent created_at
  -- Strictly omitting notes and any private user info
  RETURN QUERY
  SELECT
    s.id,
    s.user_id,
    s.season,
    s.season_normalized,
    s.sport,
    s.matches,
    s.wins,
    s.draws,
    s.losses,
    s.mvp,
    COALESCE(s.info_status, 'informed')::text AS info_status,
    s.created_at,
    s.updated_at
  FROM public.athlete_stats s
  WHERE s.user_id = p_athlete_id
  ORDER BY s.created_at DESC;
END;
$$;

-- Standard Supabase grant pattern for public RPCs
GRANT EXECUTE ON FUNCTION public.get_public_athlete_stats(uuid) TO anon, authenticated, service_role, PUBLIC;
