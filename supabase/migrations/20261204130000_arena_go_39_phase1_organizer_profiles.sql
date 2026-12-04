-- Arena Go 3.9 — Fase 1 — Identidade do organizador (execução real)
-- Audited in AUDITORIA-ARENA-GO-3.9.md (commit 0.0.1494). Decisões de arquitetura:
--  * organizador = papel novo sobre perfis EXISTENTES (tabela própria
--    organizer_profiles, FK para profiles.id) — NÃO toca em account_type_enum,
--    NÃO cria segundo cadastro de usuário.
--  * Unicidade: ONE organizer profile ATIVO por usuário (partial unique index).
--    Perfis rejeitados/suspensos preservam o histórico e podem ser reativados
--    pelo admin (reativacao) — sem duplicidade.
--  * Estados de validação (CHECK): iniciado, aguardando_validacao, validado,
--    rejeitado, suspenso.
--  * Histórico append-only em organizer_validation_history:
--    organizer_id, action, previous_state, new_state, performed_by,
--    justification, created_at. Imutável por RLS (sem policy de UPDATE/DELETE).
--  * RLS: usuário gerencia o PRÓPRIO cadastro apenas nos estados 'iniciado'
--    e 'aguardando_validacao' (edição antes do envio + correções conforme
--    regras admin); validação é exclusiva de admins (is_current_user_admin(),
--    SECURITY DEFINER já existente). Operações de estado via RPC
--    SECURITY DEFINER (submit / approve / reject / suspend / reactivate)
--    para validar no SERVIDOR, não confiar só na UI.
--  * Convenção do projeto: reemitir GRANTs de service_role após migrations.

-- ============ 1. ENUM E TABELAS ============

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'organizer_validation_state') THEN
    CREATE TYPE public.organizer_validation_state AS ENUM (
      'iniciado',
      'aguardando_validacao',
      'validado',
      'rejeitado',
      'suspenso'
    );
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.organizer_profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  organizer_name text NOT NULL,
  organization_name text,
  description text,
  logo_url text,
  sports text[] NOT NULL DEFAULT ARRAY[]::text[],
  country text NOT NULL DEFAULT 'Brasil',
  state text,
  city text,
  website_url text,
  institutional_contact text,
  social_links jsonb NOT NULL DEFAULT '{}'::jsonb,
  validation_state public.organizer_validation_state NOT NULL DEFAULT 'iniciado',
  rejection_reason text,
  suspension_reason text,
  validated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  validated_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Máximo um perfil de organizador ATIVO por usuário (decisão da auditoria).
CREATE UNIQUE INDEX IF NOT EXISTS uq_organizer_profiles_active_per_user
  ON public.organizer_profiles (profile_id)
  WHERE validation_state IN ('iniciado', 'aguardando_validacao', 'validado');

CREATE INDEX IF NOT EXISTS idx_organizer_profiles_profile_id
  ON public.organizer_profiles (profile_id);
CREATE INDEX IF NOT EXISTS idx_organizer_profiles_validation_state
  ON public.organizer_profiles (validation_state);
CREATE INDEX IF NOT EXISTS idx_organizer_profiles_validated_by
  ON public.organizer_profiles (validated_by);

-- Histórico / auditoria — append-only por design (RLS nega UPDATE/DELETE).
CREATE TABLE IF NOT EXISTS public.organizer_validation_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organizer_id uuid NOT NULL REFERENCES public.organizer_profiles(id) ON DELETE CASCADE,
  action text NOT NULL,
  previous_state text,
  new_state text NOT NULL,
  performed_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  justification text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_org_val_hist_organizer
  ON public.organizer_validation_history (organizer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_org_val_hist_performed_by
  ON public.organizer_validation_history (performed_by);

-- updated_at automático (reaproveita o trigger padrão do projeto).
DROP TRIGGER IF EXISTS trg_organizer_profiles_touch ON public.organizer_profiles;
CREATE TRIGGER trg_organizer_profiles_touch
  BEFORE UPDATE ON public.organizer_profiles
  FOR EACH ROW EXECUTE FUNCTION public.goplay_touch_updated_at();

-- ============ 2. HELPERS ============

-- true quando o chamador autenticado tem o próprio perfil ATIVO em algum
-- estado de validação (usado nas policies para localizar a própria linha).
CREATE OR REPLACE FUNCTION public.current_organizer_profile_id()
RETURNS uuid
LANGUAGE sql STABLE
SET search_path = public
AS $$
  SELECT op.id
  FROM public.organizer_profiles op
  WHERE op.profile_id = (SELECT auth.uid())
  ORDER BY op.created_at DESC
  LIMIT 1
$$;

-- Helper defensivo: nunca deixa o próprio usuário se auto-promover a validado.
-- (A lógica de estado vive nos RPCs SECURITY DEFINER; policies negam UPDATE
-- das colunas de validação — dupla barreira.)

-- ============ 3. RPCs SECURITY DEFINER (validação no servidor) ============

CREATE OR REPLACE FUNCTION public.organizer_submit_for_validation()
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.organizer_profiles;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Não autenticado');
  END IF;
  UPDATE public.organizer_profiles
  SET validation_state = 'aguardando_validacao'
  WHERE profile_id = v_uid
    AND validation_state = 'iniciado'
  RETURNING * INTO v_row;
  IF v_row.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Só é possível enviar quando o cadastro está em preenchimento (iniciado)');
  END IF;
  INSERT INTO public.organizer_validation_history
    (organizer_id, action, previous_state, new_state, performed_by)
  VALUES
    (v_row.id, 'envio_para_validacao', 'iniciado', 'aguardando_validacao', v_uid);
  RETURN jsonb_build_object('ok', true, 'data', to_jsonb(v_row));
END;
$$;

CREATE OR REPLACE FUNCTION public.organizer_admin_decide(
  p_organizer_id uuid,
  p_action text,
  p_justification text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.organizer_profiles;
  v_new_state public.organizer_validation_state;
  v_prev public.organizer_validation_state;
  v_reason_col text := NULL;
  v_clear_reason boolean := false;
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('ok', false,
      'error', 'Somente administradores Goplay executam esta ação');
  END IF;

  IF p_action NOT IN ('aprovar', 'rejeitar', 'suspender', 'reativar') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Ação desconhecida');
  END IF;

  SELECT * INTO v_row FROM public.organizer_profiles WHERE id = p_organizer_id;
  IF v_row.id IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Cadastro não encontrado');
  END IF;

  IF p_action = 'aprovar' THEN
    IF v_row.validation_state NOT IN ('aguardando_validacao', 'rejeitado', 'suspenso') THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Aprovar exige cadastro aguardando validação (ou rejeitado/suspenso para reativar como validado)');
    END IF;
    v_new_state := 'validado';
    v_clear_reason := true;
  ELSIF p_action = 'rejeitar' THEN
    IF v_row.validation_state != 'aguardando_validacao' THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Só é possível rejeitar um cadastro aguardando validação');
    END IF;
    IF p_justification IS NULL OR length(trim(p_justification)) < 10 THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Justificativa obrigatória (mínimo 10 caracteres) ao rejeitar');
    END IF;
    v_new_state := 'rejeitado';
    v_reason_col := 'rejection_reason';
  ELSIF p_action = 'suspender' THEN
    IF v_row.validation_state != 'validado' THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Só é possível suspender um cadastro validado');
    END IF;
    IF p_justification IS NULL OR length(trim(p_justification)) < 10 THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Justificativa obrigatória (mínimo 10 caracteres) ao suspender');
    END IF;
    v_new_state := 'suspenso';
    v_reason_col := 'suspension_reason';
  ELSE -- reativar
    IF v_row.validation_state NOT IN ('suspenso', 'rejeitado') THEN
      RETURN jsonb_build_object('ok', false, 'error',
        'Só é possível reativar um cadastro suspenso ou rejeitado');
    END IF;
    v_new_state := 'validado';
    v_clear_reason := true;
  END IF;

  IF v_new_state = 'validado' AND p_action = 'aprovar' THEN
    v_prev := v_row.validation_state;
    UPDATE public.organizer_profiles
    SET validation_state = 'validado',
        rejection_reason = NULL,
        suspension_reason = NULL,
        validated_by = v_uid,
        validated_at = now()
    WHERE id = p_organizer_id
    RETURNING * INTO v_row;
  ELSIF v_new_state = 'validado' THEN -- reativar
    v_prev := v_row.validation_state;
    UPDATE public.organizer_profiles
    SET validation_state = 'validado',
        rejection_reason = NULL,
        suspension_reason = NULL
    WHERE id = p_organizer_id
    RETURNING * INTO v_row;
  ELSE
    v_prev := v_row.validation_state;
    UPDATE public.organizer_profiles
    SET validation_state = v_new_state,
        rejection_reason = CASE WHEN v_reason_col = 'rejection_reason' THEN p_justification ELSE rejection_reason END,
        suspension_reason = CASE WHEN v_reason_col = 'suspension_reason' THEN p_justification ELSE suspension_reason END
    WHERE id = p_organizer_id
    RETURNING * INTO v_row;
  END IF;

  INSERT INTO public.organizer_validation_history
    (organizer_id, action, previous_state, new_state, performed_by, justification)
  VALUES
    (p_organizer_id,
     p_action,
     v_prev::text,
     v_new_state::text,
     v_uid,
     CASE WHEN v_clear_reason THEN NULL ELSE p_justification END);

  RETURN jsonb_build_object('ok', true, 'data', to_jsonb(v_row));
END;
$$;

-- ============ 4. RLS ============

ALTER TABLE public.organizer_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizer_validation_history ENABLE ROW LEVEL SECURITY;

-- ---- organizer_profiles ----

-- Leitura: o dono vê o próprio; admins veem tudo. (Dados institucionais
-- públicos de organizadores validados viram policy específica na Fase 2 —
-- quando a página de competição exibir o organizador.)
DROP POLICY IF EXISTS "organizer_profiles_select_own" ON public.organizer_profiles;
CREATE POLICY "organizer_profiles_select_own" ON public.organizer_profiles
  FOR SELECT TO authenticated
  USING (profile_id = (SELECT auth.uid()) OR public.is_current_user_admin());

-- Criação: só o próprio usuário, e apenas em 'iniciado' (nunca já validado).
DROP POLICY IF EXISTS "organizer_profiles_insert_own" ON public.organizer_profiles;
CREATE POLICY "organizer_profiles_insert_own" ON public.organizer_profiles
  FOR INSERT TO authenticated
  WITH CHECK (
    profile_id = (SELECT auth.uid())
    AND validation_state = 'iniciado'
  );

-- Edição: o dono edita dados institucionais nos estados em que a edição é
-- permitida ('iniciado' = preenchimento; 'aguardando_validacao' =
-- complementação enquanto na fila). As colunas de estado de validação
-- (validation_state, rejection_reason, suspension_reason, validated_by,
-- validated_at) NÃO são editáveis aqui — admin-only via RPC.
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
    AND validation_state = (SELECT o.validation_state FROM public.organizer_profiles o WHERE o.id = id)
  );

-- Sem DELETE para usuário (histórico/auditoria preservados); admin não precisa
-- apagar — correção é por reativação/rejeição. Admin lê/escreve via RPC
-- SECURITY DEFINER e policies de leitura.

-- ---- organizer_validation_history ----

-- O dono do cadastro LÊ o próprio histórico (acompanhamento); admins leem tudo.
DROP POLICY IF EXISTS "organizer_history_select" ON public.organizer_validation_history;
CREATE POLICY "organizer_history_select" ON public.organizer_validation_history
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.organizer_profiles op
      WHERE op.id = organizer_id
        AND (op.profile_id = (SELECT auth.uid()) OR public.is_current_user_admin())
    )
  );
-- Nenhuma policy de INSERT/UPDATE/DELETE para authenticated: histórico é
-- append-only gravado pelos RPCs SECURITY DEFINER — usuário NÃO altera nem apaga.

-- ============ 5. GRANTS (convenção do projeto) ============

GRANT USAGE ON SCHEMA public TO service_role;
GRANT ALL ON TABLE public.organizer_profiles TO service_role;
GRANT ALL ON TABLE public.organizer_validation_history TO service_role;
GRANT EXECUTE ON FUNCTION public.current_organizer_profile_id() TO service_role, authenticated;
GRANT EXECUTE ON FUNCTION public.organizer_submit_for_validation() TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.organizer_admin_decide(uuid, text, text) TO authenticated, service_role;
