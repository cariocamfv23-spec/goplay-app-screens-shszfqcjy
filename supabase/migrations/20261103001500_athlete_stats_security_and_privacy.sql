-- Migration: protection of athlete_stats info_status and notes column privacy
-- 1. BEFORE INSERT OR UPDATE trigger to prevent owners from self-promoting info_status to 'confirmed'
--    - If caller is service_role or authorized admin (is_current_user_admin()), 'confirmed' is allowed.
--    - For authenticated owners / regular clients, info_status is strictly forced to 'informed' (safe coercion).
-- 2. Notes privacy: athlete_stats SELECT is restricted to the owner (auth.uid() = user_id) or authorized admins (is_current_user_admin()).
--    - Public viewers consume ranking via secure RPC get_ranking (which does NOT expose notes).
--    - Owner continues to read/write their own records including notes in /profile/stats.
--    - All existing rows and notes data are strictly preserved.

-- 1. Trigger function to enforce info_status
CREATE OR REPLACE FUNCTION public.handle_athlete_stats_protect_info_status()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_is_admin boolean := false;
  v_role text := current_setting('role', true);
BEGIN
  -- Normalize season if not provided
  IF NEW.season_normalized IS NULL OR trim(NEW.season_normalized) = '' THEN
    NEW.season_normalized := COALESCE(
      substring(trim(NEW.season) from '\m(20\d{2}|19\d{2})\M'),
      trim(NEW.season)
    );
  END IF;

  -- Check if caller is service_role (backend edge functions / migrations)
  IF v_role = 'service_role' THEN
    v_is_admin := true;
  ELSE
    -- Check if authenticated user is admin
    BEGIN
      v_is_admin := public.is_current_user_admin();
    EXCEPTION WHEN OTHERS THEN
      v_is_admin := false;
    END;
  END IF;

  -- If not admin/service_role, force info_status to 'informed'
  IF NOT v_is_admin THEN
    NEW.info_status := 'informed';
  ELSE
    -- For admin/service_role, ensure default if null/empty
    IF NEW.info_status IS NULL OR trim(NEW.info_status) = '' THEN
      NEW.info_status := 'informed';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Replace existing season normalization trigger or attach protection
DROP TRIGGER IF EXISTS trg_athlete_stats_normalize_season ON public.athlete_stats;
DROP TRIGGER IF EXISTS trg_athlete_stats_protect_info_status ON public.athlete_stats;

CREATE TRIGGER trg_athlete_stats_protect_info_status
  BEFORE INSERT OR UPDATE ON public.athlete_stats
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_athlete_stats_protect_info_status();

-- 2. Restrict SELECT on athlete_stats to owner and admin only (protects notes column from public exposure)
-- Public ranking access continues via SECURITY DEFINER get_ranking RPC.
DROP POLICY IF EXISTS "athlete_stats_select_public" ON public.athlete_stats;
DROP POLICY IF EXISTS "athlete_stats_select_owner" ON public.athlete_stats;

CREATE POLICY "athlete_stats_select_owner" ON public.athlete_stats
  FOR SELECT TO authenticated
  USING (
    auth.uid() = user_id
    OR public.is_current_user_admin() = true
  );

-- Revoke direct table SELECT from anon (anon queries ranking strictly through RPC)
REVOKE SELECT ON public.athlete_stats FROM anon;
GRANT SELECT ON public.athlete_stats TO authenticated;
