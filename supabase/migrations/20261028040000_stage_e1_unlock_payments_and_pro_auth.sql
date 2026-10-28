-- Migration: Etapa E1 - Estrutura de banco e autorização para futuros desbloqueios pagos
-- Sem conectar gateway, sem cobranças, sem secrets, sem preços, sem ativar pagamentos reais.
-- Versão: 20261028040000_stage_e1_unlock_payments_and_pro_auth.sql

-- 1. Cria a tabela public.unlock_payments
CREATE TABLE IF NOT EXISTS public.unlock_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  accessor_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  gateway text,
  gateway_reference text UNIQUE NOT NULL,
  amount_cents integer NOT NULL CHECK (amount_cents > 0),
  currency text NOT NULL DEFAULT 'BRL',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'failed', 'refunded')),
  paid_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unlock_payments_no_self_payment CHECK (accessor_id <> athlete_id)
);

COMMENT ON TABLE public.unlock_payments IS
  'Histórico e idempotência de pagamentos de desbloqueio profissional. Inserções e atualizações são restritas a webhooks/service-role (backend seguro). Nenhuma política INSERT/UPDATE/DELETE para clientes finais.';

-- Índices em athlete_id, accessor_id, status
CREATE INDEX IF NOT EXISTS idx_unlock_payments_athlete_id ON public.unlock_payments (athlete_id);
CREATE INDEX IF NOT EXISTS idx_unlock_payments_accessor_id ON public.unlock_payments (accessor_id);
CREATE INDEX IF NOT EXISTS idx_unlock_payments_status ON public.unlock_payments (status);

-- Gatilho para atualizar updated_at (reutilizando handle_updated_at existente)
DROP TRIGGER IF EXISTS on_unlock_payments_updated ON public.unlock_payments;
CREATE TRIGGER on_unlock_payments_updated
  BEFORE UPDATE ON public.unlock_payments
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS para unlock_payments
ALTER TABLE public.unlock_payments ENABLE ROW LEVEL SECURITY;

-- Conceder permissão de SELECT apenas para authenticated (para respeitar a RLS)
GRANT SELECT ON public.unlock_payments TO authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.unlock_payments FROM authenticated, anon;

-- SELECT apenas para accessor_id = auth.uid() OU athlete_id = auth.uid() OU admin
DROP POLICY IF EXISTS "unlock_payments_select_authorized" ON public.unlock_payments;
CREATE POLICY "unlock_payments_select_authorized" ON public.unlock_payments
  FOR SELECT TO authenticated
  USING (
    accessor_id = auth.uid()
    OR athlete_id = auth.uid()
    OR public.is_current_user_admin()
  );

-- IMPORTANTE: NENHUMA política INSERT/UPDATE/DELETE criada para usuários finais (anon/authenticated).
-- Gravações futuras serão exclusivamente via service role / webhook seguro.

-- 2. Ampliar o CHECK de public.profile_unlocks.mode para aceitar 'paid' além de 'test'
-- Usando DROP CONSTRAINT + ADD CONSTRAINT ... NOT VALID + VALIDATE CONSTRAINT
DO $$
BEGIN
  -- Remover constraint antiga se existir
  IF EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profile_unlocks'::regclass
      AND conname = 'profile_unlocks_mode_check'
  ) THEN
    ALTER TABLE public.profile_unlocks DROP CONSTRAINT profile_unlocks_mode_check;
  END IF;

  -- Adicionar nova restrição aceitando 'test' e 'paid' como NOT VALID inicialmente para não bloquear
  ALTER TABLE public.profile_unlocks
    ADD CONSTRAINT profile_unlocks_mode_check
    CHECK (mode IN ('test', 'paid')) NOT VALID;

  -- Validar a restrição
  ALTER TABLE public.profile_unlocks
    VALIDATE CONSTRAINT profile_unlocks_mode_check;
END $$;

-- 3. Ajustar a RPC public.get_athlete_pro_details (SECURITY DEFINER, search_path fixo)
-- Preservar assinatura e comportamento atual:
-- - caller é o próprio atleta (owner) -> autorizado
-- - caller é admin -> autorizado
-- - caller tem desbloqueio ativo (status = 'active') e athlete.pro_info_enabled = true:
--     * Se mode = 'test' -> autorizado (comportamento idêntico ao atual)
--     * Se mode = 'paid' -> autorizado APENAS se existir linha em public.unlock_payments
--       com accessor_id = caller, athlete_id = p_athlete_id e status = 'confirmed'
-- - Menores de idade (is_minor): mantida regra idêntica de proteção e cálculo por birth_date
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
  v_pro_enabled boolean;
  v_unlock_record record;
  v_has_active_unlock boolean := false;
  v_unlock_authorized boolean := false;
  v_can_view boolean := false;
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

  -- Fetch active unlock for caller if any
  SELECT id, mode, status
  INTO v_unlock_record
  FROM public.profile_unlocks
  WHERE athlete_id = p_athlete_id
    AND accessor_id = v_caller_id
    AND status = 'active'
  LIMIT 1;

  IF FOUND THEN
    v_has_active_unlock := true;

    IF v_unlock_record.mode = 'test' THEN
      v_unlock_authorized := true;
    ELSIF v_unlock_record.mode = 'paid' THEN
      -- Mode paid: conceder acesso APENAS se existir pagamento confirmado
      SELECT EXISTS (
        SELECT 1 FROM public.unlock_payments
        WHERE accessor_id = v_caller_id
          AND athlete_id = p_athlete_id
          AND status = 'confirmed'
      ) INTO v_unlock_authorized;
    ELSE
      v_unlock_authorized := false;
    END IF;
  ELSE
    v_has_active_unlock := false;
    v_unlock_authorized := false;
  END IF;

  -- Authorization rule:
  -- Caller is the athlete itself, OR admin, OR (unlock authorized AND pro_info_enabled = true)
  v_can_view := v_is_owner OR v_is_admin OR (v_unlock_authorized AND v_pro_enabled);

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

-- 4. Garantia explícita: A política de INSERT existente de profile_unlocks
-- PERMANECE restringindo mode = 'test' para usuários finais.
-- Nenhum usuário final pode criar desbloqueio 'paid' direto.
-- Reafirmamos idempotentemente a política:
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
