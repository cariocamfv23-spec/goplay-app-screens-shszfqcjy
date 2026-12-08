-- GOPLAY C3 — Candidatura inteligente e acompanhamento de oportunidades.
-- Padrões herdados (20261208000000 C2.1): guarda anti-duplicata para
-- notificações (EXISTS por tipo/origem/destinatário), NOTIFY pgrst, GRANTs
-- reemitidos ao fim. Nada existente é apagado: só adicionamos valores ao enum,
-- tabela de histórico, RPCs e a política SELECT do organizador.
--
-- ALTER TYPE ... ADD VALUE roda em DO block idempotente por valor.

-- ============ A) ENUM application_status: novos valores do fluxo C3 ============
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'application_status' AND e.enumlabel = 'pre_selecionada'
  ) THEN
    ALTER TYPE application_status ADD VALUE 'pre_selecionada';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'application_status' AND e.enumlabel = 'convocada'
  ) THEN
    ALTER TYPE application_status ADD VALUE 'convocada';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'application_status' AND e.enumlabel = 'selecionada'
  ) THEN
    ALTER TYPE application_status ADD VALUE 'selecionada';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'application_status' AND e.enumlabel = 'nao_selecionada'
  ) THEN
    ALTER TYPE application_status ADD VALUE 'nao_selecionada';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'application_status' AND e.enumlabel = 'encerrada'
  ) THEN
    ALTER TYPE application_status ADD VALUE 'encerrada';
  END IF;
END $$;

-- ============ Tabela de histórico de status ============
CREATE TABLE IF NOT EXISTS public.opportunity_application_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  application_id uuid NOT NULL REFERENCES public.opportunity_applications(id) ON DELETE CASCADE,
  previous_status application_status,
  new_status application_status NOT NULL,
  decided_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS opportunity_application_history_application_idx
  ON public.opportunity_application_history (application_id, created_at);

ALTER TABLE public.opportunity_application_history ENABLE ROW LEVEL SECURITY;

-- Dono da candidatura, organizador da oportunidade e admin podem LER.
DROP POLICY IF EXISTS "history select applicant or organizer or admin" ON public.opportunity_application_history;
CREATE POLICY "history select applicant or organizer or admin"
  ON public.opportunity_application_history
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.opportunity_applications a
      WHERE a.id = opportunity_application_history.application_id
        AND a.applicant_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1
      FROM public.opportunity_applications a
      JOIN public.sport_opportunities so ON so.id = a.opportunity_id
      JOIN public.organizer_profiles op ON op.id = so.organizer_profile_id
      WHERE a.id = opportunity_application_history.application_id
        AND op.profile_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.profiles p
      WHERE p.id = auth.uid() AND p.is_admin = true
    )
  );

-- Escrita somente server-side (SECURITY DEFINER nas RPCs).
DROP POLICY IF EXISTS "history insert server-side only" ON public.opportunity_application_history;
CREATE POLICY "history insert server-side only"
  ON public.opportunity_application_history
  FOR INSERT
  WITH CHECK (false);

GRANT SELECT ON public.opportunity_application_history TO anon, authenticated, service_role;

-- ============ D) RLS: organizador lê candidaturas das PRÓPRIAS oportunidades ============
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'opportunity_applications'
      AND policyname = 'applications select organizer own opportunities'
  ) THEN
    CREATE POLICY "applications select organizer own opportunities"
      ON public.opportunity_applications
      FOR SELECT
      USING (
        EXISTS (
          SELECT 1
          FROM public.sport_opportunities so
          JOIN public.organizer_profiles op ON op.id = so.organizer_profile_id
          WHERE so.id = opportunity_applications.opportunity_id
            AND op.profile_id = auth.uid()
        )
      );
  END IF;
END $$;

-- ============ Helpers anti-duplicata de notificação (padrão C2.1) ============
-- Tabela notifications REAL: (user_id, actor_id, type, title, message, link,
-- read, source_id, reason) — coluna source_id é a chave natural da guarda
-- anti-duplicata (padrão C2.1: EXISTS por user/type/link/source).
CREATE OR REPLACE FUNCTION public.opportunity_notify_once(
  p_user_id uuid,
  p_actor_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_link text,
  p_source_id text
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_source_id IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.notifications
    WHERE user_id = p_user_id
      AND type = p_type
      AND coalesce(source_id, '') = p_source_id
  ) THEN
    RETURN;
  END IF;

  INSERT INTO public.notifications (user_id, actor_id, type, title, message, link, read, source_id)
  VALUES (p_user_id, p_actor_id, p_type, p_title, p_message, p_link, false, p_source_id);
END;
$$;

-- ============ B) RPC application_submit ============
CREATE OR REPLACE FUNCTION public.application_submit(
  p_opportunity_id uuid,
  p_message text DEFAULT NULL,
  p_contact_phone text DEFAULT NULL,
  p_contact_email text DEFAULT NULL,
  p_document_urls text[] DEFAULT NULL,
  p_passport_share_consent boolean DEFAULT false,
  p_guardian_consent boolean DEFAULT false,
  p_guardian_name text DEFAULT NULL,
  p_guardian_contact text DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_opp public.sport_opportunities;
  v_profile public.profiles;
  v_age integer;
  v_minor boolean;
  v_application_id uuid;
  v_org_user_id uuid;
  v_birth date;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  -- Perfil do candidato
  SELECT * INTO v_profile FROM public.profiles WHERE id = v_user_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  -- Oportunidade: publicada, não expirada, dentro do prazo de candidatura.
  SELECT * INTO v_opp FROM public.sport_opportunities WHERE id = p_opportunity_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'OPPORTUNITY_NOT_FOUND';
  END IF;
  IF v_opp.status <> 'publicada' THEN
    RAISE EXCEPTION 'OPPORTUNITY_NOT_OPEN';
  END IF;
  IF v_opp.expires_at IS NOT NULL AND v_opp.expires_at < CURRENT_DATE THEN
    RAISE EXCEPTION 'OPPORTUNITY_EXPIRED';
  END IF;
  IF v_opp.application_deadline IS NOT NULL AND v_opp.application_deadline < CURRENT_DATE THEN
    RAISE EXCEPTION 'OPPORTUNITY_DEADLINE_PASSED';
  END IF;

  -- Elegibilidade básica: modalidade obrigatória quando especificada.
  IF v_opp.sport IS NOT NULL AND v_opp.sport <> '' AND v_profile.sport IS NOT NULL AND v_profile.sport <> '' THEN
    IF lower(trim(v_profile.sport)) <> lower(trim(v_opp.sport)) THEN
      RAISE EXCEPTION 'SPORT_MISMATCH';
    END IF;
  END IF;

  -- Idade mínima/máxima obrigatórias quando especificadas.
  v_birth := v_profile.birth_date;
  IF v_birth IS NOT NULL AND (v_opp.age_min IS NOT NULL OR v_opp.age_max IS NOT NULL) THEN
    v_age := date_part('year', age(v_birth))::integer;
    IF v_opp.age_min IS NOT NULL AND v_age < v_opp.age_min THEN
      RAISE EXCEPTION 'AGE_OUT_OF_RANGE';
    END IF;
    IF v_opp.age_max IS NOT NULL AND v_age > v_opp.age_max THEN
      RAISE EXCEPTION 'AGE_OUT_OF_RANGE';
    END IF;
  END IF;

  -- Menor de idade: exigir consentimento do responsável legal.
  v_minor := v_birth IS NOT NULL AND date_part('year', age(v_birth))::integer < 18;
  IF v_minor AND (p_guardian_consent IS NOT TRUE OR coalesce(trim(p_guardian_name), '') = '') THEN
    RAISE EXCEPTION 'GUARDIAN_CONSENT_REQUIRED';
  END IF;

  -- Duplicata: UNIQUE(opportunity_id, applicant_id) já protege no banco.
  IF EXISTS (
    SELECT 1 FROM public.opportunity_applications
    WHERE opportunity_id = p_opportunity_id AND applicant_id = v_user_id
  ) THEN
    RAISE EXCEPTION 'ALREADY_APPLIED';
  END IF;

  INSERT INTO public.opportunity_applications (
    opportunity_id,
    applicant_id,
    status,
    message,
    contact_phone,
    contact_email,
    document_urls,
    passport_share_consent,
    passport_share_consent_at,
    guardian_consent,
    guardian_name,
    guardian_contact,
    minor
  ) VALUES (
    p_opportunity_id,
    v_user_id,
    'enviada',
    p_message,
    p_contact_phone,
    p_contact_email,
    p_document_urls,
    p_passport_share_consent,
    CASE WHEN p_passport_share_consent THEN now() ELSE NULL END,
    v_minor AND p_guardian_consent,
    CASE WHEN v_minor THEN p_guardian_name ELSE NULL END,
    CASE WHEN v_minor THEN p_guardian_contact ELSE NULL END,
    v_minor
  )
  ON CONFLICT (opportunity_id, applicant_id) DO NOTHING
  RETURNING id INTO v_application_id;

  IF v_application_id IS NULL THEN
    RAISE EXCEPTION 'ALREADY_APPLIED';
  END IF;

  -- Histórico inicial
  INSERT INTO public.opportunity_application_history (application_id, previous_status, new_status, decided_by, reason)
  VALUES (v_application_id, NULL, 'enviada', v_user_id, 'Candidatura enviada pelo atleta');

  -- Notificar o organizador (dono da oportunidade), anti-duplicata.
  SELECT p.id INTO v_org_user_id
  FROM public.sport_opportunities so
  JOIN public.organizer_profiles op ON op.id = so.organizer_profile_id
  WHERE so.id = p_opportunity_id;

  IF v_org_user_id IS NOT NULL THEN
    PERFORM public.opportunity_notify_once(
      v_org_user_id,
      v_user_id,
      'opportunity',
      'Nova candidatura recebida',
      coalesce(v_profile.full_name, 'Um atleta') || ' se candidatou a "' || coalesce(v_opp.title, 'sua oportunidade') || '".',
      '/organizer/candidaturas',
      'application:new:' || v_application_id::text
    );
  END IF;

  -- NOTIFY pgrst (padrão C2.1)
  PERFORM pg_notify('pgrst', 'reload');

  RETURN v_application_id;
END;
$$;

-- ============ C) RPC application_cancel ============
CREATE OR REPLACE FUNCTION public.application_cancel(
  p_application_id uuid
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_app public.opportunity_applications;
  v_org_user_id uuid;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT * INTO v_app FROM public.opportunity_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APPLICATION_NOT_FOUND';
  END IF;
  IF v_app.applicant_id <> v_user_id THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  -- Idempotente: já cancelada, não faz nada.
  IF v_app.status = 'cancelada' THEN
    RETURN;
  END IF;

  -- Regra: só cancelar enquanto não houver decisão favorável.
  IF v_app.status NOT IN ('enviada', 'em_analise', 'pre_selecionada') THEN
    RAISE EXCEPTION 'CANNOT_CANCEL';
  END IF;

  UPDATE public.opportunity_applications
  SET status = 'cancelada', updated_at = now()
  WHERE id = p_application_id;

  INSERT INTO public.opportunity_application_history (application_id, previous_status, new_status, decided_by, reason)
  VALUES (p_application_id, v_app.status, 'cancelada', v_user_id, 'Cancelada pelo atleta');

  -- Notificar o organizador
  SELECT p.id INTO v_org_user_id
  FROM public.opportunity_applications a
  JOIN public.sport_opportunities so ON so.id = a.opportunity_id
  JOIN public.organizer_profiles op ON op.id = so.organizer_profile_id
  WHERE a.id = p_application_id;

  IF v_org_user_id IS NOT NULL THEN
    PERFORM public.opportunity_notify_once(
      v_org_user_id,
      v_user_id,
      'opportunity',
      'Candidatura cancelada',
      'O atleta cancelou a candidatura a "' || (SELECT coalesce(title, 'oportunidade') FROM public.sport_opportunities WHERE id = v_app.opportunity_id) || '".',
      '/organizer/candidaturas',
      'application:cancel:' || p_application_id::text
    );
  END IF;

  PERFORM pg_notify('pgrst', 'reload');
END;
$$;

-- ============ A) RPC application_status_update (organizador/admin) ============
CREATE OR REPLACE FUNCTION public.application_status_update(
  p_application_id uuid,
  p_new_status application_status,
  p_reason text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id uuid := auth.uid();
  v_app public.opportunity_applications;
  v_opp public.sport_opportunities;
  v_is_admin boolean;
  v_is_organizer boolean;
  v_allowed boolean;
BEGIN
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT * INTO v_app FROM public.opportunity_applications WHERE id = p_application_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'APPLICATION_NOT_FOUND';
  END IF;

  SELECT * INTO v_opp FROM public.sport_opportunities WHERE id = v_app.opportunity_id;

  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE id = v_user_id AND is_admin = true
  ) INTO v_is_admin;

  SELECT EXISTS (
    SELECT 1
    FROM public.sport_opportunities so
    JOIN public.organizer_profiles op ON op.id = so.organizer_profile_id
    WHERE so.id = v_app.opportunity_id AND op.profile_id = v_user_id
  ) INTO v_is_organizer;

  IF NOT (v_is_admin OR v_is_organizer) THEN
    RAISE EXCEPTION 'FORBIDDEN';
  END IF;

  -- Idempotência
  IF v_app.status = p_new_status THEN
    RETURN;
  END IF;

  -- Transições coerentes: organizador não pula de enviada para encerrada.
  v_allowed := CASE p_new_status
    WHEN 'em_analise' THEN v_app.status IN ('enviada', 'pre_selecionada')
    WHEN 'pre_selecionada' THEN v_app.status IN ('enviada', 'em_analise')
    WHEN 'convocada' THEN v_app.status IN ('enviada', 'em_analise', 'pre_selecionada')
    WHEN 'selecionada' THEN v_app.status IN ('enviada', 'em_analise', 'pre_selecionada', 'convocada')
    WHEN 'aprovada' THEN v_app.status IN ('enviada', 'em_analise', 'pre_selecionada')
    WHEN 'reprovada' THEN v_app.status IN ('enviada', 'em_analise', 'pre_selecionada', 'convocada')
    WHEN 'nao_selecionada' THEN v_app.status IN ('enviada', 'em_analise', 'pre_selecionada', 'convocada')
    WHEN 'encerrada' THEN true -- qualquer estado ativo pode ser encerrado
    WHEN 'cancelada' THEN v_is_admin -- só admin cancela em nome do atleta
    WHEN 'enviada' THEN v_is_admin -- reabrir é exceção de admin
    WHEN 'rascunho' THEN false
    ELSE false
  END;

  IF NOT v_allowed THEN
    RAISE EXCEPTION 'INVALID_TRANSITION';
  END IF;

  UPDATE public.opportunity_applications
  SET status = p_new_status,
      reviewed_by = v_user_id,
      reviewed_at = now(),
      updated_at = now()
  WHERE id = p_application_id;

  INSERT INTO public.opportunity_application_history (application_id, previous_status, new_status, decided_by, reason)
  VALUES (p_application_id, v_app.status, p_new_status, v_user_id, p_reason);

  -- Notificação ao atleta (anti-duplicata, padrão C2.1)
  PERFORM public.opportunity_notify_once(
    v_app.applicant_id,
    v_user_id,
    'opportunity',
    CASE p_new_status
      WHEN 'enviada' THEN 'Candidatura recebida'
      WHEN 'em_analise' THEN 'Candidatura em análise'
      WHEN 'pre_selecionada' THEN 'Você foi pré-selecionado ✨'
      WHEN 'convocada' THEN 'Você foi CONVOCADO ✨'
      WHEN 'selecionada' THEN 'PARABÉNS! Você foi selecionado 🎉'
      WHEN 'aprovada' THEN 'Candidatura aprovada ✨'
      WHEN 'reprovada' THEN 'Não selecionado desta vez'
      WHEN 'nao_selecionada' THEN 'Não selecionado desta vez'
      WHEN 'cancelada' THEN 'Candidatura cancelada'
      WHEN 'encerrada' THEN 'Oportunidade encerrada'
      ELSE 'Candidatura atualizada'
    END,
    coalesce(p_reason, 'A situação da sua candidatura a "' || coalesce(v_opp.title, 'uma oportunidade') || '" mudou para: ' || p_new_status::text || '.'),
    '/oportunidades/candidaturas',
    'application:status:' || p_application_id::text || ':' || p_new_status::text
  );

  PERFORM pg_notify('pgrst', 'reload');
END;
$$;

-- ============ GRANTs reemitidos (padrão do projeto) ============
GRANT EXECUTE ON FUNCTION public.application_submit(uuid, text, text, text, text[], boolean, boolean, text, text)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.application_cancel(uuid)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.application_status_update(uuid, application_status, text)
  TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.opportunity_notify_once(uuid, uuid, text, text, text, text, text)
  TO anon, authenticated, service_role;
