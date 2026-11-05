-- Test storage RLS simulation with SET LOCAL ROLE
DO $$
DECLARE
  v_admin_id uuid := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_regular_id uuid := '11111111-0000-0000-0000-000000000003'::uuid;
  v_test_obj_id uuid;
  v_count int;
BEGIN
  -- 1. Test: Anon cannot insert into public-assets/store/
  BEGIN
    PERFORM set_config('role', 'anon', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', 'anon', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'store/test-anon.jpg', NULL);

    RAISE EXCEPTION 'ERR_ANON_INSERT_SUCCEEDED';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM = 'ERR_ANON_INSERT_SUCCEEDED' THEN
        RAISE EXCEPTION 'Security violation: anon insert into public-assets/store/ succeeded';
      END IF;
  END;

  -- 2. Test: Regular authenticated user cannot insert into public-assets under store/
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'store/test-regular.jpg', v_regular_id);

    RAISE EXCEPTION 'ERR_REGULAR_INSERT_SUCCEEDED';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM = 'ERR_REGULAR_INSERT_SUCCEEDED' THEN
        RAISE EXCEPTION 'Security violation: regular user insert into public-assets/store/ succeeded';
      END IF;
  END;

  -- 3. Test: Admin CANNOT insert outside store/ prefix (e.g. root or other-folder/ in public-assets)
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner)
    VALUES (gen_random_uuid(), 'public-assets', 'other-folder/test-admin-outside.jpg', v_admin_id);

    RAISE EXCEPTION 'ERR_ADMIN_OUTSIDE_STORE_SUCCEEDED';
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM = 'ERR_ADMIN_OUTSIDE_STORE_SUCCEEDED' THEN
        RAISE EXCEPTION 'Security violation: admin insert outside store/ succeeded';
      END IF;
  END;

  -- 4. Test: Admin CAN insert into public-assets under store/
  v_test_obj_id := gen_random_uuid();
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    INSERT INTO storage.objects (id, bucket_id, name, owner, metadata)
    VALUES (v_test_obj_id, 'public-assets', 'store/test-admin-product.jpg', v_admin_id, '{"mimetype": "image/jpeg"}'::jsonb);
  EXCEPTION WHEN OTHERS THEN
    RAISE EXCEPTION 'Admin store insert failed: %', SQLERRM;
  END;

  -- 5. Test: Public (anon) SELECT can see the inserted store object
  BEGIN
    PERFORM set_config('role', 'anon', true);
    PERFORM set_config('request.jwt.claim.sub', '', true);
    PERFORM set_config('request.jwt.claim.role', 'anon', true);

    SELECT count(*) INTO v_count
    FROM storage.objects
    WHERE bucket_id = 'public-assets' AND id = v_test_obj_id;

    IF v_count <> 1 THEN
      RAISE EXCEPTION 'Public select failed: object not visible to public';
    END IF;
  END;

  -- 6. Test: Regular user cannot UPDATE the store object
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    UPDATE storage.objects
    SET metadata = '{"mimetype": "image/png"}'::jsonb
    WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ERR_REGULAR_UPDATE_SUCCEEDED';
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM = 'ERR_REGULAR_UPDATE_SUCCEEDED' THEN
        RAISE EXCEPTION 'Security violation: regular user updated store object';
      END IF;
  END;

  -- 7. Test: Regular user cannot DELETE the store object
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_regular_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    DELETE FROM storage.objects WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count > 0 THEN
      RAISE EXCEPTION 'ERR_REGULAR_DELETE_SUCCEEDED';
    END IF;
  EXCEPTION
    WHEN OTHERS THEN
      IF SQLERRM = 'ERR_REGULAR_DELETE_SUCCEEDED' THEN
        RAISE EXCEPTION 'Security violation: regular user deleted store object';
      END IF;
  END;

  -- 8. Test: Admin CAN UPDATE the store object
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    UPDATE storage.objects
    SET metadata = '{"mimetype": "image/webp"}'::jsonb
    WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'Admin update failed: 0 rows affected';
    END IF;
  END;

  -- 9. Test: Admin CAN DELETE the store object
  BEGIN
    PERFORM set_config('role', 'authenticated', true);
    PERFORM set_config('request.jwt.claim.sub', v_admin_id::text, true);
    PERFORM set_config('request.jwt.claim.role', 'authenticated', true);

    DELETE FROM storage.objects WHERE id = v_test_obj_id;

    GET DIAGNOSTICS v_count = ROW_COUNT;
    IF v_count <> 1 THEN
      RAISE EXCEPTION 'Admin delete failed: 0 rows affected';
    END IF;
  END;

  -- Reset role and claims back to migration runner
  RESET ROLE;
  PERFORM set_config('request.jwt.claim.sub', '', true);
  PERFORM set_config('request.jwt.claim.role', '', true);

  -- Final cleanup: ensure test object is deleted
  DELETE FROM storage.objects WHERE id = v_test_obj_id;
END $$;
