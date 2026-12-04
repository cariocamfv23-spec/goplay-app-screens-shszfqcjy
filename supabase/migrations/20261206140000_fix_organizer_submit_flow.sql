-- ============================================================================
-- Arena Go 3.9 — Fase 1 — Correção do envio do cadastro de organizador
-- (relato do usuário: erro persistente ao enviar /arena/organizador).
--
-- Diagnóstico:
--  * grants de authenticated em organizer_profiles OK (20261206130000, testado
--    via has_table_privilege);
--  * policies SELECT/INSERT/UPDATE corretas e RPC organizer_submit_for_validation
--    presente e correta (não permite auto-aprovação);
--  * tabela organizer_profiles VAZIA mesmo após tentativa do usuário.
--
-- Hipótese restante: cache do plano PostgREST desatualizado (funções/tabelas
-- criadas depois do último reload não expostas, ou grants anteriores ausentes
-- cacheados) — as chamadas falham mesmo com o banco correto.
--
-- Ação desta migration:
--  1. Recarrega o plano PostgREST (NOTIFY pgrst, 'reload schema').
--  2. Reemite GRANTs (convenção do projeto — grants caem após migrations).
--  3. Endurece organizer_submit_for_validation: mensagens de erro claras por
--    estado (nenhuma, várias ou outra linha do próprio usuário) — mesma
--    semântica de transição 'iniciado' -> 'aguardando_validacao', sem brecha
--    de auto-aprovação.
--  4. Política UPDATE com coluna qualificada (organizer_profiles.id = id) —
--    equivalente em resultado, sem ambiguidade de resolução de nomes.
-- ============================================================================

-- 1. Recarregar o plano PostgREST
NOTIFY pgrst, 'reload schema';

-- 2. GRANTs reemitidos (convenção do projeto)
GRANT SELECT, INSERT, UPDATE ON public.organizer_profiles TO authenticated;
GRANT SELECT ON public.organizer_validation_history TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_organizer_profile_id() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.organizer_submit_for_validation() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.organizer_admin_decide(uuid, text, text) TO authenticated, service_role;
GRANT ALL ON TABLE public.organizer_profiles TO service_role;
GRANT ALL ON TABLE public.organizer_validation_history TO service_role;

-- 3. RPC endurecida — somente a transição 'iniciado' -> 'aguardando_validacao'
--    pelo próprio dono. NENHUM caminho para 'validado' pelo dono.
CREATE OR REPLACE FUNCTION public.organizer_submit_for_validation()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid;
  v_count int;
  v_row public.organizer_profiles;
BEGIN
  v_uid := auth.uid();
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para enviar o cadastro.');
  END IF;

  SELECT count(*) INTO v_count
  FROM public.organizer_profiles
  WHERE profile_id = v_uid;

  IF v_count = 0 THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Nenhum cadastro de organizador encontrado — preencha e salve o cadastro primeiro.');
  END IF;

  UPDATE public.organizer_profiles
  SET validation_state = 'aguardando_validacao'
  WHERE profile_id = v_uid
    AND validation_state = 'iniciado'
  RETURNING * INTO v_row;

  IF v_row.id IS NULL THEN
    IF v_count > 1 THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Há mais de um cadastro para sua conta — contacte o suporte Goplay.');
    END IF;
    RETURN jsonb_build_object('ok', false, 'error',
      'Este cadastro já foi enviado para validação ou não está mais em preenchimento.');
  END IF;

  INSERT INTO public.organizer_validation_history
    (organizer_id, action, previous_state, new_state, performed_by)
  VALUES
    (v_row.id, 'envio_para_validacao', 'iniciado', 'aguardando_validacao', v_uid);

  RETURN jsonb_build_object('ok', true, 'data', to_jsonb(v_row));
END;
$$;

-- 4. Política UPDATE com nomes qualificados (sem ambiguidade).
DROP POLICY IF EXISTS "organizer_profiles_update_own" ON public.organizer_profiles;
CREATE POLICY "organizer_profiles_update_own" ON public.organizer_profiles
  FOR UPDATE TO authenticated
  USING (
    profile_id = (SELECT auth.uid())
    AND validation_state IN ('iniciado', 'aguardando_validacao')
  )
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    AND validation_state IN ('iniciado', 'aguardando_validacao')
    AND validation_state = (
      SELECT o.validation_state
      FROM public.organizer_profiles o
      WHERE o.id = organizer_profiles.id
    )
  );
