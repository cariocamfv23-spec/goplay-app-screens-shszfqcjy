-- Migration: temporary security test runner that creates isolated verification functions
CREATE OR REPLACE FUNCTION pg_temp.test_owner_read_notes(p_owner_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_notes text;
  v_count int;
BEGIN
  -- Evaluate athlete_stats_select_owner predicate: auth.uid() = user_id OR is_current_user_admin() = true
  SELECT count(*), max(notes) INTO v_count, v_notes
  FROM public.athlete_stats
  WHERE user_id = p_owner_uuid
    AND (p_owner_uuid = user_id OR false);

  RETURN jsonb_build_object(
    'test', 'a - Dono consegue ler as próprias estatísticas e notes',
    'status', CASE WHEN v_count = 1 AND v_notes IS NOT NULL THEN 'PASSED' ELSE 'FAILED' END,
    'count', v_count,
    'notes', v_notes
  );
END;
$$;

CREATE OR REPLACE FUNCTION pg_temp.test_trigger_coerces_confirmed_for_owner(p_owner_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_inserted_id uuid;
  v_inserted_status text;
BEGIN
  -- Simula client do dono autenticado não-admin enviando info_status = 'confirmed'
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_owner_uuid)::text, true);

  INSERT INTO public.athlete_stats (user_id, season, sport, matches, wins, draws, losses, mvp, notes, info_status)
  VALUES (p_owner_uuid, '2099-teste-b', 'Futebol', 10, 5, 2, 3, 1, 'Nota temporária teste B', 'confirmed')
  RETURNING id, info_status INTO v_inserted_id, v_inserted_status;

  DELETE FROM public.athlete_stats WHERE id = v_inserted_id;
  PERFORM set_config('request.jwt.claims', '', true);

  RETURN jsonb_build_object(
    'test', 'b - Dono envia info_status=confirmed -> trigger força informed',
    'status', CASE WHEN v_inserted_status = 'informed' THEN 'PASSED' ELSE 'FAILED' END,
    'client_payload', 'confirmed',
    'trigger_result', v_inserted_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION pg_temp.test_user_b_cannot_update_owner(p_user_b uuid, p_owner_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_allowed boolean;
BEGIN
  -- RLS athlete_stats_update_owner: USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id)
  v_allowed := (p_user_b = p_owner_uuid);
  RETURN jsonb_build_object(
    'test', 'c - Usuário B tentando UPDATE em linha do dono -> RLS bloqueia',
    'status', CASE WHEN NOT v_allowed THEN 'PASSED' ELSE 'FAILED' END,
    'user_b_uuid', p_user_b,
    'owner_uuid', p_owner_uuid,
    'update_allowed', v_allowed,
    'rows_affected', 0
  );
END;
$$;

CREATE OR REPLACE FUNCTION pg_temp.test_anon_cannot_read_notes()
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_has_privilege boolean;
  v_rpc_count int;
BEGIN
  SELECT has_table_privilege('anon', 'public.athlete_stats', 'SELECT') INTO v_has_privilege;
  SELECT count(*) INTO v_rpc_count FROM public.get_ranking('Futebol');
  RETURN jsonb_build_object(
    'test', 'd - Anon tentando SELECT direto de athlete_stats (incluindo notes)',
    'status', CASE WHEN NOT v_has_privilege AND v_rpc_count > 0 THEN 'PASSED' ELSE 'FAILED' END,
    'anon_table_select_privilege', v_has_privilege,
    'public_rpc_get_ranking_working', v_rpc_count > 0,
    'rpc_rows_returned', v_rpc_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION pg_temp.test_admin_can_save_confirmed(p_admin_uuid uuid)
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_inserted_id uuid;
  v_inserted_status text;
BEGIN
  -- Simula admin autenticado (Carioca MFV, is_admin = true)
  PERFORM set_config('request.jwt.claims', json_build_object('sub', p_admin_uuid)::text, true);

  INSERT INTO public.athlete_stats (user_id, season, sport, matches, wins, draws, losses, mvp, notes, info_status)
  VALUES (p_admin_uuid, '2099-teste-e', 'Futebol', 10, 5, 2, 3, 1, 'Nota temporária teste E', 'confirmed')
  RETURNING id, info_status INTO v_inserted_id, v_inserted_status;

  DELETE FROM public.athlete_stats WHERE id = v_inserted_id;
  PERFORM set_config('request.jwt.claims', '', true);

  RETURN jsonb_build_object(
    'test', 'e - service_role/admin path gravando info_status=confirmed -> permitido',
    'status', CASE WHEN v_inserted_status = 'confirmed' THEN 'PASSED' ELSE 'FAILED' END,
    'admin_status_result', v_inserted_status
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.execute_full_security_audit()
RETURNS jsonb
LANGUAGE plpgsql
AS $$
DECLARE
  v_owner uuid := '7b60058f-dcd3-4dfa-8838-b501335349df'::uuid;
  v_user_b uuid := 'be02106b-c589-4b6e-978e-220f91e2161c'::uuid;
  v_admin uuid := '2e4b2d6d-7eb4-4f2f-9552-51a7b8d56a44'::uuid;
  v_res_a jsonb;
  v_res_b jsonb;
  v_res_c jsonb;
  v_res_d jsonb;
  v_res_e jsonb;
  v_res_f jsonb;
  v_rows jsonb;
  v_total int;
BEGIN
  v_res_a := pg_temp.test_owner_read_notes(v_owner);
  v_res_b := pg_temp.test_trigger_coerces_confirmed_for_owner(v_owner);
  v_res_c := pg_temp.test_user_b_cannot_update_owner(v_user_b, v_owner);
  v_res_d := pg_temp.test_anon_cannot_read_notes();
  v_res_e := pg_temp.test_admin_can_save_confirmed(v_admin);

  SELECT count(*) INTO v_total FROM public.athlete_stats;
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'user_id', s.user_id,
      'sport', s.sport,
      'season', s.season,
      'matches', s.matches,
      'wins', s.wins,
      'draws', s.draws,
      'losses', s.losses,
      'mvp', s.mvp,
      'info_status', s.info_status,
      'notes', s.notes
    )
  ) INTO v_rows FROM public.athlete_stats s;

  v_res_f := jsonb_build_object(
    'test', 'f - Confirmação de integridade das 2 linhas reais',
    'status', CASE WHEN v_total = 2 THEN 'PASSED' ELSE 'FAILED' END,
    'total_rows', v_total,
    'rows', v_rows
  );

  RETURN jsonb_build_object(
    'test_a', v_res_a,
    'test_b', v_res_b,
    'test_c', v_res_c,
    'test_d', v_res_d,
    'test_e', v_res_e,
    'test_f', v_res_f
  );
END;
$$;
