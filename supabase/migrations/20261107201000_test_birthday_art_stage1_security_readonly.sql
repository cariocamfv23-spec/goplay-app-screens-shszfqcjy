-- Migration: test_birthday_art_stage1_security_readonly
-- Purpose: Read-only evaluation of Stage 1 security, policies, and constraints.
-- Can be called safely from db_query without write statements.

DROP FUNCTION IF EXISTS public.run_birthday_art_security_tests();

CREATE OR REPLACE FUNCTION public.run_birthday_art_security_tests_readonly()
RETURNS jsonb
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'storage', 'auth'
AS $$
DECLARE
  v_bucket_exists boolean := false;
  v_bucket_is_public boolean := false;
  v_seed_count int := 0;
  v_pending_count int := 0;
  v_active_count int := 0;
  v_lib_policies_count int := 0;
  v_req_policies_count int := 0;
  v_storage_policies_count int := 0;
  v_uq_active_idx_exists boolean := false;
  v_uq_inflight_idx_exists boolean := false;
  v_results jsonb;
BEGIN
  -- 1. Check storage bucket
  SELECT true, public INTO v_bucket_exists, v_bucket_is_public
  FROM storage.buckets
  WHERE id = 'birthday-art';

  -- 2. Check seeds in birthday_art_library
  SELECT count(*) INTO v_seed_count FROM public.birthday_art_library;
  SELECT count(*) INTO v_pending_count FROM public.birthday_art_library WHERE status = 'pendente';
  SELECT count(*) INTO v_active_count FROM public.birthday_art_library WHERE status = 'ativa';

  -- 3. Check RLS policies on tables
  SELECT count(*) INTO v_lib_policies_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'birthday_art_library';

  SELECT count(*) INTO v_req_policies_count
  FROM pg_policies
  WHERE schemaname = 'public' AND tablename = 'birthday_art_requests';

  SELECT count(*) INTO v_storage_policies_count
  FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname LIKE 'birthday_art%';

  -- 4. Check Partial Unique Indexes
  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'birthday_art_library'
      AND indexname = 'uq_birthday_art_library_active_modality'
  ) INTO v_uq_active_idx_exists;

  SELECT EXISTS (
    SELECT 1 FROM pg_indexes
    WHERE schemaname = 'public'
      AND tablename = 'birthday_art_requests'
      AND indexname = 'uq_birthday_art_requests_in_flight'
  ) INTO v_uq_inflight_idx_exists;

  v_results := jsonb_build_object(
    'bucket_exists', COALESCE(v_bucket_exists, false),
    'bucket_is_public', COALESCE(v_bucket_is_public, false),
    'seed_count', v_seed_count,
    'pending_count', v_pending_count,
    'active_count', v_active_count,
    'lib_policies_count', v_lib_policies_count,
    'req_policies_count', v_req_policies_count,
    'storage_policies_count', v_storage_policies_count,
    'uq_active_idx_exists', v_uq_active_idx_exists,
    'uq_inflight_idx_exists', v_uq_inflight_idx_exists,
    'all_ok', (
      v_bucket_exists = true AND
      v_bucket_is_public = true AND
      v_seed_count = 4 AND
      v_pending_count = 4 AND
      v_active_count = 0 AND
      v_lib_policies_count >= 4 AND
      v_req_policies_count >= 4 AND
      v_storage_policies_count >= 4 AND
      v_uq_active_idx_exists = true AND
      v_uq_inflight_idx_exists = true
    )
  );

  RETURN v_results;
END;
$$;
