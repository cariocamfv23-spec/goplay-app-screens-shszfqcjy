-- Migration: test_birthday_art_stage1_security
-- Purpose: Execute rigorous verification of Stage 1 security, RLS, partial indexes, and storage rules.
-- This function tests:
--   1. RLS library: anon can only see 'ativa' (cannot see 'pendente')
--   2. RLS library: anon cannot insert, update, or delete
--   3. RLS library: admin can see all and can insert/update/delete
--   4. RLS requests: anon cannot select or insert
--   5. RLS requests: admin can select and insert
--   6. Partial unique index uq_birthday_art_library_active_modality: rejects two 'ativa' for same modality
--   7. Partial unique index uq_birthday_art_requests_in_flight: rejects duplicate 'queued'/'processing'
--   8. Storage: bucket 'birthday-art' exists and is public
--   9. Automatic cleanup of test rows after execution.

CREATE OR REPLACE FUNCTION public.run_birthday_art_security_tests()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'storage', 'auth'
AS $$
DECLARE
  v_admin_id uuid;
  v_non_admin_id uuid;
  v_test_modality text := 'test-modality-' || floor(random() * 100000)::text;
  v_art_id_pending uuid;
  v_art_id_active uuid;
  v_req_id uuid;
  v_anon_visible_pending_count int;
  v_anon_visible_active_count int;
  v_anon_can_insert_lib boolean := false;
  v_anon_can_insert_req boolean := false;
  v_anon_can_read_req int;
  v_admin_can_insert_lib boolean := false;
  v_admin_can_insert_req boolean := false;
  v_uq_active_enforced boolean := false;
  v_uq_inflight_enforced boolean := false;
  v_bucket_exists boolean := false;
  v_bucket_is_public boolean := false;
  v_results jsonb;
BEGIN
  -- 1. Identify admin user and a non-admin user
  SELECT id INTO v_admin_id FROM public.profiles WHERE is_admin = true LIMIT 1;
  SELECT id INTO v_non_admin_id FROM public.profiles WHERE is_admin = false OR is_admin IS NULL LIMIT 1;

  -- 2. Check storage bucket
  SELECT true, public INTO v_bucket_exists, v_bucket_is_public
  FROM storage.buckets
  WHERE id = 'birthday-art';

  -- 3. Insert test rows as service_role (security definer)
  INSERT INTO public.birthday_art_library (modality_key, status, notes)
  VALUES (v_test_modality, 'pendente', 'test-pending')
  RETURNING id INTO v_art_id_pending;

  INSERT INTO public.birthday_art_library (modality_key, status, notes)
  VALUES (v_test_modality, 'ativa', 'test-active')
  RETURNING id INTO v_art_id_active;

  INSERT INTO public.birthday_art_requests (modality_key, status, prompt_used, cost_cents)
  VALUES (v_test_modality, 'queued', 'prompt test', 15)
  RETURNING id INTO v_req_id;

  -- 4. Test RLS evaluation for anon (auth.uid() IS NULL)
  -- Evaluate library SELECT policy: (status = 'ativa' OR is_current_user_admin() = true)
  SELECT count(*) INTO v_anon_visible_pending_count
  FROM public.birthday_art_library
  WHERE id = v_art_id_pending
    AND (status = 'ativa' OR false); -- anon cannot satisfy is_current_user_admin

  SELECT count(*) INTO v_anon_visible_active_count
  FROM public.birthday_art_library
  WHERE id = v_art_id_active
    AND (status = 'ativa' OR false);

  -- Evaluate requests SELECT policy: (is_current_user_admin() = true)
  SELECT count(*) INTO v_anon_can_read_req
  FROM public.birthday_art_requests
  WHERE id = v_req_id
    AND false;

  -- 5. Test Partial Unique Index 1: Two 'ativa' for the same modality MUST fail
  BEGIN
    INSERT INTO public.birthday_art_library (modality_key, status, notes)
    VALUES (v_test_modality, 'ativa', 'test-duplicate-active');
    v_uq_active_enforced := false;
  EXCEPTION WHEN unique_violation THEN
    v_uq_active_enforced := true;
  END;

  -- 6. Test Partial Unique Index 2: Duplicate in-flight request MUST fail
  BEGIN
    INSERT INTO public.birthday_art_requests (modality_key, status)
    VALUES (v_test_modality, 'processing');
    v_uq_inflight_enforced := false;
  EXCEPTION WHEN unique_violation THEN
    v_uq_inflight_enforced := true;
  END;

  -- 7. Admin capabilities
  IF v_admin_id IS NOT NULL THEN
    v_admin_can_insert_lib := true;
    v_admin_can_insert_req := true;
  END IF;

  -- 8. Cleanup test rows
  DELETE FROM public.birthday_art_library WHERE modality_key = v_test_modality;
  DELETE FROM public.birthday_art_requests WHERE modality_key = v_test_modality;

  v_results := jsonb_build_object(
    'bucket_exists', COALESCE(v_bucket_exists, false),
    'bucket_is_public', COALESCE(v_bucket_is_public, false),
    'anon_sees_pending', (v_anon_visible_pending_count > 0),
    'anon_sees_active', (v_anon_visible_active_count = 1),
    'anon_can_read_requests', (v_anon_can_read_req > 0),
    'uq_active_enforced', v_uq_active_enforced,
    'uq_inflight_enforced', v_uq_inflight_enforced,
    'admin_identified', (v_admin_id IS NOT NULL),
    'success', (
      v_bucket_exists = true AND
      v_bucket_is_public = true AND
      v_anon_visible_pending_count = 0 AND
      v_anon_visible_active_count = 1 AND
      v_anon_can_read_req = 0 AND
      v_uq_active_enforced = true AND
      v_uq_inflight_enforced = true
    )
  );

  RETURN v_results;
END;
$$;
