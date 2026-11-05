-- Test suite function without SECURITY DEFINER so role and auth headers can be simulated, or testing via direct policy evaluation / SECURITY INVOKER
CREATE OR REPLACE FUNCTION public.test_run_storage_public_assets_suite()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path TO 'public', 'storage', 'auth'
AS $$
DECLARE
  v_admin_id uuid := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_regular_id uuid := '11111111-0000-0000-0000-000000000003'::uuid;
  v_test_obj_id uuid;
  v_results jsonb := '[]'::jsonb;
  v_count int;
BEGIN
  -- 1. Test: Unauthenticated / anon (auth.uid() IS NULL) cannot insert into public-assets
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', 'anon', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'store/test-anon.jpg', NULL);

    v_results := v_results || jsonb_build_object('test', '1_anon_insert_denied', 'passed', false, 'detail', 'Anon insert unexpectedly succeeded');
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '1_anon_insert_denied', 'passed', true, 'detail', SQLERRM);
  END;

  -- 2. Test: Regular authenticated user cannot insert into public-assets under store/
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'store/test-regular.jpg', v_regular_id);

    v_results := v_results || jsonb_build_object('test', '2_regular_insert_store_denied', 'passed', false, 'detail', 'Regular user insert unexpectedly succeeded');
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '2_regular_insert_store_denied', 'passed', true, 'detail', SQLERRM);
  END;

  -- 3. Test: Admin CANNOT insert outside store/ prefix (e.g. root or avatars/ in public-assets)
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'other-folder/test-admin-outside.jpg', v_admin_id);

    v_results := v_results || jsonb_build_object('test', '3_admin_insert_outside_store_denied', 'passed', false, 'detail', 'Admin outside store/ unexpectedly succeeded');
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '3_admin_insert_outside_store_denied', 'passed', true, 'detail', SQLERRM);
  END;

  -- 4. Test: Admin CAN insert into public-assets under store/
  v_test_obj_id := gen_random_uuid();
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner, metadata)
    VALUES (v_test_obj_id, 'public-assets', 'store/test-admin-product.jpg', v_admin_id, '{"mimetype": "image/jpeg"}'::jsonb);

    v_results := v_results || jsonb_build_object('test', '4_admin_insert_store_allowed', 'passed', true, 'detail', 'Inserted test object');
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '4_admin_insert_store_allowed', 'passed', false, 'detail', SQLERRM);
  END;

  -- 5. Test: Public (anon) SELECT can see the inserted store object and existing public-assets
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', 'anon', true);

    SELECT count(*) INTO v_count
    FROM storage.objects
    WHERE bucket_id = 'public-assets' AND id = v_test_obj_id;

    IF v_count = 1 THEN
      v_results := v_results || jsonb_build_object('test', '5_public_select_allowed', 'passed', true, 'detail', 'Object visible to public');
    ELSE
      v_results := v_results || jsonb_build_object('test', '5_public_select_allowed', 'passed', false, 'detail', 'Object not visible to public');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '5_public_select_allowed', 'passed', false, 'detail', SQLERRM);
  END;

  -- 6. Test: Regular user cannot UPDATE the store object
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    UPDATE storage.objects
    SET metadata = '{"mimetype": "image/png"}'::jsonb
    WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count > 0 THEN
      v_results := v_results || jsonb_build_object('test', '6_regular_update_denied', 'passed', false, 'detail', 'Regular user updated object');
    ELSE
      v_results := v_results || jsonb_build_object('test', '6_regular_update_denied', 'passed', true, 'detail', 'Zero rows updated');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '6_regular_update_denied', 'passed', true, 'detail', SQLERRM);
  END;

  -- 7. Test: Regular user cannot DELETE the store object
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    DELETE FROM storage.objects WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count > 0 THEN
      v_results := v_results || jsonb_build_object('test', '7_regular_delete_denied', 'passed', false, 'detail', 'Regular user deleted object');
    ELSE
      v_results := v_results || jsonb_build_object('test', '7_regular_delete_denied', 'passed', true, 'detail', 'Zero rows deleted');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '7_regular_delete_denied', 'passed', true, 'detail', SQLERRM);
  END;

  -- 8. Test: Admin CAN UPDATE the store object
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    UPDATE storage.objects
    SET metadata = '{"mimetype": "image/webp"}'::jsonb
    WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count = 1 THEN
      v_results := v_results || jsonb_build_object('test', '8_admin_update_allowed', 'passed', true, 'detail', 'Admin updated object metadata');
    ELSE
      v_results := v_results || jsonb_build_object('test', '8_admin_update_allowed', 'passed', false, 'detail', 'Zero rows updated by admin');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '8_admin_update_allowed', 'passed', false, 'detail', SQLERRM);
  END;

  -- 9. Test: Admin CAN DELETE the store object
  BEGIN
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    DELETE FROM storage.objects WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count = 1 THEN
      v_results := v_results || jsonb_build_object('test', '9_admin_delete_allowed', 'passed', true, 'detail', 'Admin deleted object');
    ELSE
      v_results := v_results || jsonb_build_object('test', '9_admin_delete_allowed', 'passed', false, 'detail', 'Zero rows deleted by admin');
    END IF;
  EXCEPTION WHEN OTHERS THEN
    v_results := v_results || jsonb_build_object('test', '9_admin_delete_allowed', 'passed', false, 'detail', SQLERRM);
  END;

  -- Clean up session config
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', '', true);

  -- Final guarantee cleanup: ensure test object is deleted if any step failed
  DELETE FROM storage.objects WHERE id = v_test_obj_id;

  RETURN jsonb_build_object(
    'success', NOT EXISTS (SELECT 1 FROM jsonb_array_elements(v_results) elem WHERE (elem->>'passed')::boolean = false),
    'results', v_results
  );
END;
$$;
