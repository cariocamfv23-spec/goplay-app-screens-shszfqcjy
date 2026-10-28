-- Migration: Pro Unlock for Athlete Profiles (Test Mode)
-- Date: 2026-10-28

-- 1. Add pro_info_enabled to public.profiles (athlete toggle, default false)
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS pro_info_enabled boolean NOT NULL DEFAULT false;

-- Index on pro_info_enabled for quick lookups
CREATE INDEX IF NOT EXISTS idx_profiles_pro_info_enabled ON public.profiles (pro_info_enabled);

-- 2. Create profile_unlocks table
CREATE TABLE IF NOT EXISTS public.profile_unlocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  accessor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL DEFAULT 'test' CHECK (mode IN ('test')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_profile_unlocks_accessor_athlete UNIQUE (accessor_id, athlete_id)
);

-- Indexes for fast lookup
CREATE INDEX IF NOT EXISTS idx_profile_unlocks_athlete_id ON public.profile_unlocks (athlete_id);
CREATE INDEX IF NOT EXISTS idx_profile_unlocks_accessor_id ON public.profile_unlocks (accessor_id);
CREATE INDEX IF NOT EXISTS idx_profile_unlocks_status ON public.profile_unlocks (status);

-- Enable RLS on profile_unlocks
ALTER TABLE public.profile_unlocks ENABLE ROW LEVEL SECURITY;

-- 3. RLS Policies for profile_unlocks
-- SELECT: athlete owner, accessor owner, or admin
DROP POLICY IF EXISTS "profile_unlocks_select_authorized" ON public.profile_unlocks;
CREATE POLICY "profile_unlocks_select_authorized" ON public.profile_unlocks
  FOR SELECT TO authenticated
  USING (
    athlete_id = auth.uid()
    OR accessor_id = auth.uid()
    OR public.is_current_user_admin()
  );

-- INSERT: Authenticated club or coach, accessor is caller, not self, test mode
DROP POLICY IF EXISTS "profile_unlocks_insert_authorized" ON public.profile_unlocks;
CREATE POLICY "profile_unlocks_insert_authorized" ON public.profile_unlocks
  FOR INSERT TO authenticated
  WITH CHECK (
    accessor_id = auth.uid()
    AND athlete_id <> auth.uid()
    AND mode = 'test'
    AND EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid()
        AND p.account_type IN ('club', 'coach')
    )
  );

-- UPDATE: Only athlete can update (revoke or reinstate status)
DROP POLICY IF EXISTS "profile_unlocks_update_athlete" ON public.profile_unlocks;
CREATE POLICY "profile_unlocks_update_athlete" ON public.profile_unlocks
  FOR UPDATE TO authenticated
  USING (
    athlete_id = auth.uid()
    OR public.is_current_user_admin()
  )
  WITH CHECK (
    athlete_id = auth.uid()
    OR public.is_current_user_admin()
  );

-- DELETE: Only athlete or admin
DROP POLICY IF EXISTS "profile_unlocks_delete_athlete" ON public.profile_unlocks;
CREATE POLICY "profile_unlocks_delete_athlete" ON public.profile_unlocks
  FOR DELETE TO authenticated
  USING (
    athlete_id = auth.uid()
    OR public.is_current_user_admin()
  );

-- Trigger for updated_at on profile_unlocks
DROP TRIGGER IF EXISTS on_profile_unlocks_updated ON public.profile_unlocks;
CREATE TRIGGER on_profile_unlocks_updated
  BEFORE UPDATE ON public.profile_unlocks
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 4. RPC: get_athlete_pro_details(p_athlete_id uuid)
-- Returns jsonb { experience, previous_clubs, sports_goals, is_minor, unlocked, pro_info_enabled }
-- Only exposes experience/previous_clubs/sports_goals if:
--   caller is athlete (p_athlete_id = auth.uid()),
--   OR is_current_user_admin(),
--   OR (active unlock exists for auth.uid() AND athlete has pro_info_enabled = true).
-- Otherwise returns NULL for experience/previous_clubs/sports_goals, but includes status metadata.
CREATE OR REPLACE FUNCTION public.get_athlete_pro_details(p_athlete_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_caller_id uuid;
  v_athlete_record record;
  v_is_minor boolean;
  v_is_admin boolean;
  v_is_owner boolean;
  v_has_active_unlock boolean;
  v_pro_enabled boolean;
  v_can_view boolean;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL THEN
    RETURN NULL;
  END IF;

  IF p_athlete_id IS NULL THEN
    RETURN NULL;
  END IF;

  -- Load athlete profile
  SELECT
    id,
    account_type,
    birth_date,
    experience,
    previous_clubs,
    sports_goals,
    pro_info_enabled
  INTO v_athlete_record
  FROM public.profiles
  WHERE id = p_athlete_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- Calculate minor status: birth_date exists and athlete is under 18
  v_is_minor := (
    v_athlete_record.birth_date IS NOT NULL
    AND v_athlete_record.birth_date >= (CURRENT_DATE - INTERVAL '18 years')::date
  );

  v_is_owner := (v_caller_id = p_athlete_id);
  v_is_admin := public.is_current_user_admin();
  v_pro_enabled := COALESCE(v_athlete_record.pro_info_enabled, false);

  -- Check if caller has active unlock
  SELECT EXISTS (
    SELECT 1 FROM public.profile_unlocks
    WHERE athlete_id = p_athlete_id
      AND accessor_id = v_caller_id
      AND status = 'active'
  ) INTO v_has_active_unlock;

  -- Authorization rule:
  -- Caller is the athlete itself, OR admin, OR (active unlock AND pro_info_enabled = true)
  v_can_view := v_is_owner OR v_is_admin OR (v_has_active_unlock AND v_pro_enabled);

  IF v_can_view THEN
    RETURN jsonb_build_object(
      'authorized', true,
      'is_minor', v_is_minor,
      'pro_info_enabled', v_pro_enabled,
      'has_unlock', v_has_active_unlock,
      'experience', v_athlete_record.experience,
      'previous_clubs', v_athlete_record.previous_clubs,
      'sports_goals', v_athlete_record.sports_goals
    );
  ELSE
    -- Access protected: return null for sensitive fields, return metadata for UI feedback
    RETURN jsonb_build_object(
      'authorized', false,
      'is_minor', v_is_minor,
      'pro_info_enabled', v_pro_enabled,
      'has_unlock', v_has_active_unlock,
      'experience', NULL,
      'previous_clubs', NULL,
      'sports_goals', NULL
    );
  END IF;
END;
$$;

-- 5. RPC: request_pro_unlock(p_athlete_id uuid)
-- Validates: caller authenticated with account_type IN ('club','coach'),
-- caller <> athlete, athlete exists, no active user_blocks in either direction.
-- Upserts profile_unlocks row with status='active', mode='test'.
CREATE OR REPLACE FUNCTION public.request_pro_unlock(p_athlete_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_caller_id uuid;
  v_caller_type text;
  v_athlete_exists boolean;
  v_is_blocked boolean;
  v_existing_status text;
  v_row_id uuid;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unauthenticated');
  END IF;

  IF p_athlete_id IS NULL OR p_athlete_id = v_caller_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_target');
  END IF;

  -- Caller must be club or coach
  SELECT account_type::text INTO v_caller_type
  FROM public.profiles
  WHERE id = v_caller_id;

  IF v_caller_type IS NULL OR v_caller_type NOT IN ('club', 'coach') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unauthorized_account_type');
  END IF;

  -- Athlete profile must exist
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = p_athlete_id
  ) INTO v_athlete_exists;

  IF NOT v_athlete_exists THEN
    RETURN jsonb_build_object('ok', false, 'error', 'athlete_not_found');
  END IF;

  -- Check mutual block
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE (blocker_id = v_caller_id AND blocked_id = p_athlete_id)
       OR (blocker_id = p_athlete_id AND blocked_id = v_caller_id)
  ) INTO v_is_blocked;

  IF v_is_blocked THEN
    RETURN jsonb_build_object('ok', false, 'error', 'blocked');
  END IF;

  -- Upsert unlock
  SELECT status INTO v_existing_status
  FROM public.profile_unlocks
  WHERE accessor_id = v_caller_id AND athlete_id = p_athlete_id;

  IF v_existing_status IS NULL THEN
    INSERT INTO public.profile_unlocks (athlete_id, accessor_id, mode, status)
    VALUES (p_athlete_id, v_caller_id, 'test', 'active')
    RETURNING id INTO v_row_id;
  ELSE
    UPDATE public.profile_unlocks
    SET status = 'active', mode = 'test', updated_at = now()
    WHERE accessor_id = v_caller_id AND athlete_id = p_athlete_id
    RETURNING id INTO v_row_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'mode', 'test',
    'status', 'active',
    'unlock_id', v_row_id
  );
END;
$$;

-- 6. RPC: request_pro_contact(p_athlete_id uuid)
-- Validates: caller authenticated, active unlock exists,
-- not minor (birth_date >= now() - interval '18 years'),
-- not blocked.
-- Idempotent: 24h notification rate limit.
-- Inserts notification: user_id=athlete, actor_id=caller, type='pro_contact_request', link='/profile/{caller_id}'.
CREATE OR REPLACE FUNCTION public.request_pro_contact(p_athlete_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, pg_temp
AS $$
DECLARE
  v_caller_id uuid;
  v_caller_name text;
  v_caller_type text;
  v_athlete_record record;
  v_is_minor boolean;
  v_is_blocked boolean;
  v_has_active_unlock boolean;
  v_recent_notif_exists boolean;
  v_notif_title text;
  v_notif_msg text;
  v_notif_link text;
BEGIN
  v_caller_id := auth.uid();
  IF v_caller_id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unauthenticated');
  END IF;

  IF p_athlete_id IS NULL OR p_athlete_id = v_caller_id THEN
    RETURN jsonb_build_object('ok', false, 'error', 'invalid_target');
  END IF;

  -- Caller info
  SELECT full_name, account_type::text INTO v_caller_name, v_caller_type
  FROM public.profiles
  WHERE id = v_caller_id;

  -- Check active unlock
  SELECT EXISTS (
    SELECT 1 FROM public.profile_unlocks
    WHERE accessor_id = v_caller_id
      AND athlete_id = p_athlete_id
      AND status = 'active'
  ) INTO v_has_active_unlock;

  IF NOT v_has_active_unlock THEN
    RETURN jsonb_build_object('ok', false, 'error', 'unlock_required');
  END IF;

  -- Athlete record
  SELECT id, full_name, birth_date INTO v_athlete_record
  FROM public.profiles
  WHERE id = p_athlete_id;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'athlete_not_found');
  END IF;

  -- Minor check: refusal if under 18
  v_is_minor := (
    v_athlete_record.birth_date IS NOT NULL
    AND v_athlete_record.birth_date >= (CURRENT_DATE - INTERVAL '18 years')::date
  );

  IF v_is_minor THEN
    RETURN jsonb_build_object(
      'ok', false,
      'reason', 'minor',
      'error', 'minor_contact_prohibited'
    );
  END IF;

  -- Block check
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE (blocker_id = v_caller_id AND blocked_id = p_athlete_id)
       OR (blocker_id = p_athlete_id AND blocked_id = v_caller_id)
  ) INTO v_is_blocked;

  IF v_is_blocked THEN
    RETURN jsonb_build_object('ok', false, 'error', 'blocked');
  END IF;

  -- Check if notification sent within last 24h
  SELECT EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = p_athlete_id
      AND actor_id = v_caller_id
      AND type = 'pro_contact_request'
      AND created_at >= (now() - interval '24 hours')
  ) INTO v_recent_notif_exists;

  IF v_recent_notif_exists THEN
    RETURN jsonb_build_object(
      'ok', true,
      'already_requested', true,
      'message', 'Solicitação já enviada nas últimas 24 horas.'
    );
  END IF;

  -- Build notification contents
  v_notif_title := 'Interesse Profissional';
  v_notif_msg := COALESCE(v_caller_name, 'Um olheiro/clube') || ' solicitou contato profissional com você no Goplay!';
  v_notif_link := '/profile/' || v_caller_id::text;

  INSERT INTO public.notifications (
    user_id,
    actor_id,
    type,
    title,
    message,
    link,
    read
  ) VALUES (
    p_athlete_id,
    v_caller_id,
    'pro_contact_request',
    v_notif_title,
    v_notif_msg,
    v_notif_link,
    false
  );

  RETURN jsonb_build_object(
    'ok', true,
    'already_requested', false
  );
END;
$$;
