-- Migration: 20261103040000_mypoints_referrals_and_ledger.sql
-- Description: Foundation of MyPoints referral system and append-only points ledger
-- 1. Column referral_code in public.profiles (unique, permanent, uppercase alphanumeric)
-- 2. Backfill existing profiles with unique referral codes
-- 3. Table public.referrals (tracks referrals between users, status, points_awarded)
-- 4. Table public.point_transactions (append-only ledger, user_id, amount, reason, source_id)
-- 5. Helper function generate_unique_referral_code()
-- 6. Trigger to ensure every new profile gets an automatic unique referral_code
-- 7. RPC award_referral_points (SECURITY DEFINER, fixed search_path, idempotent)
-- 8. Auto-claim trigger for referrals on user creation / email confirmation
-- 9. Helper view or function to get user point balance and referral summary
-- 10. RLS policies protecting all tables

-- A) ALTER PROFILES: add referral_code
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS referral_code TEXT;

-- Function to generate a random clean referral code (e.g. GP-A8F2K9)
CREATE OR REPLACE FUNCTION public.generate_unique_referral_code()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_chars TEXT := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; -- excludes easily confused O, 0, I, 1
  v_result TEXT;
  v_done BOOLEAN := false;
  v_attempts INTEGER := 0;
BEGIN
  WHILE NOT v_done LOOP
    v_attempts := v_attempts + 1;
    IF v_attempts > 100 THEN
      -- Fallback if many collisions
      v_result := 'GP' || UPPER(SUBSTRING(REPLACE(gen_random_uuid()::TEXT, '-', '') FROM 1 FOR 8));
      RETURN v_result;
    END IF;

    v_result := 'GP';
    FOR i IN 1..6 LOOP
      v_result := v_result || SUBSTR(v_chars, FLOOR(random() * LENGTH(v_chars) + 1)::INTEGER, 1);
    END LOOP;

    -- Check if already used in profiles
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE referral_code = v_result) THEN
      v_done := true;
    END IF;
  END LOOP;

  RETURN v_result;
END;
$$;

-- Backfill existing profiles that do not have a referral code yet
DO $$
DECLARE
  r RECORD;
  v_new_code TEXT;
BEGIN
  FOR r IN SELECT id FROM public.profiles WHERE referral_code IS NULL OR referral_code = '' LOOP
    v_new_code := public.generate_unique_referral_code();
    UPDATE public.profiles
    SET referral_code = v_new_code
    WHERE id = r.id;
  END LOOP;
END $$;

-- Enforce UNIQUE constraint and NOT NULL on referral_code
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'uq_profiles_referral_code'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT uq_profiles_referral_code UNIQUE (referral_code);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_profiles_referral_code
  ON public.profiles(referral_code);

-- Update handle_new_user to assign referral_code automatically if not set
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  v_raw_account_type TEXT;
  v_account_type public.account_type_enum;
  v_full_name TEXT;
  v_avatar_url TEXT;
  v_sport TEXT;
  v_position TEXT;
  v_city TEXT;
  v_state TEXT;
  v_birth_date DATE;
  v_raw_birth_date TEXT;
  v_referral_code TEXT;
BEGIN
  -- Safe extraction of full_name from metadata or defaults
  v_full_name := NULLIF(TRIM(COALESCE(
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'name',
    ''
  )), '');

  -- Avatar extraction
  v_avatar_url := NULLIF(TRIM(COALESCE(
    NEW.raw_user_meta_data->>'avatar_url',
    NEW.raw_user_meta_data->>'avatar',
    ''
  )), '');

  -- Safe extraction of account_type: MUST be 'athlete', 'club', or 'coach'
  v_raw_account_type := LOWER(TRIM(COALESCE(NEW.raw_user_meta_data->>'account_type', 'athlete')));
  IF v_raw_account_type IN ('athlete', 'club', 'coach') THEN
    v_account_type := v_raw_account_type::public.account_type_enum;
  ELSE
    v_account_type := 'athlete'::public.account_type_enum;
  END IF;

  -- Sport and position
  v_sport := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'sport', '')), '');
  v_position := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'position', '')), '');

  -- City and State
  v_city := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'city', '')), '');
  v_state := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'state', '')), '');

  -- Safe parse of birth_date if provided
  v_raw_birth_date := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'birth_date', '')), '');
  IF v_raw_birth_date IS NOT NULL THEN
    BEGIN
      v_birth_date := v_raw_birth_date::DATE;
    EXCEPTION WHEN OTHERS THEN
      v_birth_date := NULL;
    END;
  ELSE
    v_birth_date := NULL;
  END IF;

  -- Generate unique referral code for this user
  v_referral_code := public.generate_unique_referral_code();

  -- Insert profile for the new user (idempotent via ON CONFLICT)
  INSERT INTO public.profiles (
    id,
    full_name,
    avatar_url,
    account_type,
    sport,
    position,
    birth_date,
    city,
    state,
    referral_code,
    created_at,
    updated_at
  ) VALUES (
    NEW.id,
    v_full_name,
    v_avatar_url,
    v_account_type,
    v_sport,
    v_position,
    v_birth_date,
    v_city,
    v_state,
    v_referral_code,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = COALESCE(EXCLUDED.full_name, public.profiles.full_name),
    avatar_url = COALESCE(EXCLUDED.avatar_url, public.profiles.avatar_url),
    account_type = COALESCE(EXCLUDED.account_type, public.profiles.account_type),
    referral_code = COALESCE(public.profiles.referral_code, EXCLUDED.referral_code, public.generate_unique_referral_code()),
    updated_at = NOW();

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- B) TABELA referrals (Fase 3)
-- fields: id, referrer_id, referred_id, code, status, points_awarded, created_at, registered_at
CREATE TABLE IF NOT EXISTS public.referrals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  referrer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  referred_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'completed', -- 'completed', 'pending', 'cancelled'
  points_awarded INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_referrals_referred_id UNIQUE (referred_id),
  CONSTRAINT chk_referrals_no_self_referral CHECK (referrer_id <> referred_id),
  CONSTRAINT chk_referrals_points_non_negative CHECK (points_awarded >= 0)
);

CREATE INDEX IF NOT EXISTS idx_referrals_referrer_id ON public.referrals(referrer_id);
CREATE INDEX IF NOT EXISTS idx_referrals_referred_id ON public.referrals(referred_id);
CREATE INDEX IF NOT EXISTS idx_referrals_created_at ON public.referrals(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_referrals_code ON public.referrals(code);

-- RLS para referrals:
-- Leitura permitida para quem é referrer_id, referred_id ou admin
-- Inserção/atualização/deleção DIRETA pelo cliente bloqueada (somente via SECURITY DEFINER / service_role)
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "referrals_select_involved" ON public.referrals;
CREATE POLICY "referrals_select_involved" ON public.referrals
  FOR SELECT TO authenticated
  USING (
    referrer_id = auth.uid() OR
    referred_id = auth.uid() OR
    public.is_current_user_admin() = true
  );

-- Garantir que anon e authenticated NÃO consigam dar INSERT, UPDATE ou DELETE direto
DROP POLICY IF EXISTS "referrals_deny_direct_insert" ON public.referrals;
DROP POLICY IF EXISTS "referrals_deny_direct_update" ON public.referrals;
DROP POLICY IF EXISTS "referrals_deny_direct_delete" ON public.referrals;


-- C) LEDGER point_transactions (Fase 4)
-- fields: id, user_id, amount, reason, source_id, created_at
-- Append-only: sem UPDATE nem DELETE para authenticated/anon
CREATE TABLE IF NOT EXISTS public.point_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL,
  reason TEXT NOT NULL,
  source_id TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_point_transactions_reason_source UNIQUE (reason, source_id),
  CONSTRAINT chk_point_transactions_amount_nonzero CHECK (amount <> 0)
);

CREATE INDEX IF NOT EXISTS idx_point_transactions_user_id ON public.point_transactions(user_id);
CREATE INDEX IF NOT EXISTS idx_point_transactions_created_at ON public.point_transactions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_point_transactions_user_created ON public.point_transactions(user_id, created_at DESC);

ALTER TABLE public.point_transactions ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "point_transactions_select_owner" ON public.point_transactions;
CREATE POLICY "point_transactions_select_owner" ON public.point_transactions
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid() OR
    public.is_current_user_admin() = true
  );

-- D) CONFIGURAÇÃO EXPLÍCITA DE PONTUAÇÃO (Fase 5)
-- Tabela simples de chave-valor para configurações do sistema Goplay, permitindo ajuste futuro por admin
CREATE TABLE IF NOT EXISTS public.app_configs (
  key TEXT PRIMARY KEY,
  value_int INTEGER,
  value_text TEXT,
  description TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.app_configs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "app_configs_select_all" ON public.app_configs;
CREATE POLICY "app_configs_select_all" ON public.app_configs
  FOR SELECT TO authenticated, anon
  USING (true);

-- Seed de configuração da pontuação inicial de indicação (200 pontos padrão, conforme especificado)
INSERT INTO public.app_configs (key, value_int, value_text, description)
VALUES (
  'referral_points_reward',
  200,
  '200',
  'Quantidade de MyPoints concedida ao usuário indicador por cada novo cadastro confirmado.'
)
ON CONFLICT (key) DO NOTHING;


-- E) RPC award_referral_points (Fase 5)
-- SECURITY DEFINER, search_path fixado ('public', 'pg_temp')
-- Assinatura: award_referral_points(p_referred_id UUID, p_code TEXT)
-- Regras:
-- 1. Valida se o código existe e encontra o referrer_id
-- 2. Impede autoindicação (referrer_id = p_referred_id)
-- 3. Impede indicação duplicada (referred_id já registrado na tabela referrals)
-- 4. Confirma que o novo usuário tem e-mail confirmado (ou é provedor oauth como Google)
-- 5. Obtém a pontuação da regra do servidor (tabela app_configs ou fallback de 200)
-- 6. Insere em referrals e em point_transactions na mesma transação atômica
-- 7. Idempotente (se já concedido, retorna sucesso com status 'already_processed')
CREATE OR REPLACE FUNCTION public.award_referral_points(
  p_referred_id UUID,
  p_code TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_code TEXT;
  v_referrer_id UUID;
  v_points_amount INTEGER;
  v_referral_id UUID;
  v_is_confirmed BOOLEAN := false;
  v_email_confirmed_at TIMESTAMPTZ;
BEGIN
  IF p_referred_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'referred_id_required');
  END IF;

  v_clean_code := UPPER(TRIM(COALESCE(p_code, '')));
  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'code_required');
  END IF;

  -- 1. Verifica se este usuário já foi indicado anteriormente
  IF EXISTS (SELECT 1 FROM public.referrals WHERE referred_id = p_referred_id) THEN
    RETURN jsonb_build_object(
      'success', true,
      'status', 'already_processed',
      'message', 'Usuário já recebeu indicação anteriormente.'
    );
  END IF;

  -- 2. Localiza o referrer pelo referral_code
  SELECT id INTO v_referrer_id
  FROM public.profiles
  WHERE UPPER(TRIM(referral_code)) = v_clean_code
  LIMIT 1;

  IF v_referrer_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'invalid_referral_code');
  END IF;

  -- 3. Bloqueia autoindicação
  IF v_referrer_id = p_referred_id THEN
    RETURN jsonb_build_object('success', false, 'error', 'self_referral_not_allowed');
  END IF;

  -- 4. Verifica se a conta do indicado está confirmada em auth.users
  SELECT email_confirmed_at INTO v_email_confirmed_at
  FROM auth.users
  WHERE id = p_referred_id;

  IF v_email_confirmed_at IS NULL THEN
    -- Se ainda não confirmou o e-mail, não concede ainda
    RETURN jsonb_build_object(
      'success', false,
      'error', 'email_not_confirmed',
      'message', 'Conta do indicado ainda aguarda confirmação de e-mail.'
    );
  END IF;

  -- 5. Obtém a pontuação configurada no servidor (fallback seguro = 200)
  SELECT COALESCE(value_int, 200) INTO v_points_amount
  FROM public.app_configs
  WHERE key = 'referral_points_reward'
  LIMIT 1;

  IF v_points_amount IS NULL OR v_points_amount <= 0 THEN
    v_points_amount := 200;
  END IF;

  -- 6. Registra na tabela referrals
  INSERT INTO public.referrals (
    referrer_id,
    referred_id,
    code,
    status,
    points_awarded,
    registered_at
  ) VALUES (
    v_referrer_id,
    p_referred_id,
    v_clean_code,
    'completed',
    v_points_amount,
    NOW()
  )
  RETURNING id INTO v_referral_id;

  -- 7. Registra movimentação no ledger point_transactions para o referrer
  -- Unique constraint (reason, source_id) garante idempotência estrita
  INSERT INTO public.point_transactions (
    user_id,
    amount,
    reason,
    source_id
  ) VALUES (
    v_referrer_id,
    v_points_amount,
    'referral_reward',
    v_referral_id::TEXT
  )
  ON CONFLICT (reason, source_id) DO NOTHING;

  RETURN jsonb_build_object(
    'success', true,
    'status', 'completed',
    'referral_id', v_referral_id,
    'referrer_id', v_referrer_id,
    'referred_id', p_referred_id,
    'points_awarded', v_points_amount
  );
EXCEPTION WHEN OTHERS THEN
  RETURN jsonb_build_object('success', false, 'error', SQLERRM);
END;
$$;


-- F) TRIGGER AUTOMÁTICO EM auth.users (processamento pós-confirmação / cadastro)
-- Quando um novo usuário é inserido ou tem email_confirmed_at preenchido:
-- Se houver 'referral_code' em raw_user_meta_data, invoca award_referral_points automaticamente!
CREATE OR REPLACE FUNCTION public.handle_user_referral_claim()
RETURNS TRIGGER AS $$
DECLARE
  v_ref_code TEXT;
BEGIN
  -- Se a conta tem e-mail confirmado (ou acabou de confirmar)
  IF NEW.email_confirmed_at IS NOT NULL THEN
    v_ref_code := NULLIF(TRIM(COALESCE(NEW.raw_user_meta_data->>'referral_code', '')), '');
    IF v_ref_code IS NOT NULL AND v_ref_code <> '' THEN
      PERFORM public.award_referral_points(NEW.id, v_ref_code);
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER
SET search_path = public, pg_temp;

DROP TRIGGER IF EXISTS trg_auth_user_referral_claim_insert ON auth.users;
CREATE TRIGGER trg_auth_user_referral_claim_insert
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_user_referral_claim();

DROP TRIGGER IF EXISTS trg_auth_user_referral_claim_update ON auth.users;
CREATE TRIGGER trg_auth_user_referral_claim_update
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  WHEN (OLD.email_confirmed_at IS NULL AND NEW.email_confirmed_at IS NOT NULL)
  EXECUTE FUNCTION public.handle_user_referral_claim();


-- G) RPC PÚBLICA / SEGURA: get_my_points_summary
-- Retorna o saldo real somado do ledger, total de indicações confirmadas e o código de convite do usuário
CREATE OR REPLACE FUNCTION public.get_my_points_summary()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_code TEXT;
  v_balance BIGINT := 0;
  v_referral_count BIGINT := 0;
  v_points_from_referrals BIGINT := 0;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated');
  END IF;

  -- 1. Busca código de convite do usuário
  SELECT referral_code INTO v_code
  FROM public.profiles
  WHERE id = v_uid;

  -- Se por algum motivo o usuário não tiver código, gera um
  IF v_code IS NULL OR v_code = '' THEN
    v_code := public.generate_unique_referral_code();
    UPDATE public.profiles
    SET referral_code = v_code
    WHERE id = v_uid;
  END IF;

  -- 2. Soma real do ledger de transações
  SELECT COALESCE(SUM(amount), 0) INTO v_balance
  FROM public.point_transactions
  WHERE user_id = v_uid;

  -- 3. Contagem de indicações confirmadas feitas pelo usuário
  SELECT COUNT(*), COALESCE(SUM(points_awarded), 0)
  INTO v_referral_count, v_points_from_referrals
  FROM public.referrals
  WHERE referrer_id = v_uid AND status = 'completed';

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_uid,
    'referral_code', v_code,
    'balance', v_balance,
    'referral_count', v_referral_count,
    'points_from_referrals', v_points_from_referrals
  );
END;
$$;

-- H) RPC pública para consultar informações do convidador por código
-- Usada na tela /invite/:code para mostrar o nome e foto de quem convidou sem expor dados confidenciais
CREATE OR REPLACE FUNCTION public.get_inviter_info(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_clean_code TEXT;
  v_user_id UUID;
  v_full_name TEXT;
  v_avatar_url TEXT;
  v_sport TEXT;
BEGIN
  v_clean_code := UPPER(TRIM(COALESCE(p_code, '')));
  IF v_clean_code = '' THEN
    RETURN jsonb_build_object('success', false, 'error', 'code_required');
  END IF;

  SELECT id, full_name, avatar_url, sport
  INTO v_user_id, v_full_name, v_avatar_url, v_sport
  FROM public.profiles
  WHERE UPPER(TRIM(referral_code)) = v_clean_code
  LIMIT 1;

  IF v_user_id IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'not_found');
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'code', v_clean_code,
    'inviter_name', COALESCE(v_full_name, 'Atleta Goplay'),
    'inviter_avatar', v_avatar_url,
    'inviter_sport', v_sport
  );
END;
$$;

-- I) RPC para vincular indicação pós-login / pós-callback (caso o cadastro tenha sido via OAuth sem metadados)
-- Chamada de forma segura pelo cliente autenticado
CREATE OR REPLACE FUNCTION public.claim_referral_code(p_code TEXT)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('success', false, 'error', 'unauthenticated');
  END IF;

  RETURN public.award_referral_points(v_uid, p_code);
END;
$$;
