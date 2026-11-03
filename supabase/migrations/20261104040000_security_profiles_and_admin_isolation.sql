-- Goplay Etapa 2.5 - Fase 2: Correções de Segurança e Privacidade
-- R-01: Proteção dos dados pessoais dos perfis (phone, contact_info, isolamento de consultas anônimas/terceiros)
-- R-02: Isolamento da flag e privilégios administrativos (tabela admin_users, proteção contra auto-escalada)

-- 1. Tabela segura para isolamento de privilégios de administradores (R-02)
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  granted_by UUID REFERENCES auth.users(id)
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

-- Admins ou o próprio titular podem consultar seu status na tabela admin_users
DROP POLICY IF EXISTS "admin_users_select" ON public.admin_users;
CREATE POLICY "admin_users_select" ON public.admin_users
  FOR SELECT USING (
    auth.uid() = user_id OR
    EXISTS (SELECT 1 FROM public.admin_users au WHERE au.user_id = auth.uid())
  );

-- Modificações em admin_users apenas via backend/service_role
DROP POLICY IF EXISTS "admin_users_insert" ON public.admin_users;
CREATE POLICY "admin_users_insert" ON public.admin_users
  FOR INSERT WITH CHECK (false);

DROP POLICY IF EXISTS "admin_users_update" ON public.admin_users;
CREATE POLICY "admin_users_update" ON public.admin_users
  FOR UPDATE USING (false);

DROP POLICY IF EXISTS "admin_users_delete" ON public.admin_users;
CREATE POLICY "admin_users_delete" ON public.admin_users
  FOR DELETE USING (false);

-- Popular admin_users com os administradores atuais legítimos de public.profiles
INSERT INTO public.admin_users (user_id)
SELECT id FROM public.profiles WHERE is_admin = true
ON CONFLICT (user_id) DO NOTHING;

-- 2. Atualizar is_current_user_admin() para verificar a tabela protegida admin_users e fallback em profiles
CREATE OR REPLACE FUNCTION public.is_current_user_admin()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN false;
  END IF;

  RETURN EXISTS (
    SELECT 1 FROM public.admin_users WHERE user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.profiles WHERE id = auth.uid() AND is_admin = true
  );
END;
$$;

-- 3. Trigger para impedir auto-escalada de is_admin na tabela profiles (R-02)
CREATE OR REPLACE FUNCTION public.prevent_self_admin_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.is_admin IS DISTINCT FROM OLD.is_admin THEN
    -- Apenas administradores já autenticados ou chamadas do sistema (service_role sem auth.uid()) podem alterar is_admin
    IF auth.uid() IS NOT NULL AND NOT public.is_current_user_admin() THEN
      RAISE EXCEPTION 'Acesso negado: usuários comuns não podem alterar privilégios administrativos.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_admin_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_admin_escalation
  BEFORE UPDATE OF is_admin ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_self_admin_escalation();

-- 4. Tabela segura para dados privados de contato (R-01: phone, contact_info)
CREATE TABLE IF NOT EXISTS public.profile_private_info (
  id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  phone TEXT,
  contact_info TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profile_private_info ENABLE ROW LEVEL SECURITY;

-- Leitura restrita: somente o próprio titular ou administrador
DROP POLICY IF EXISTS "profile_private_info_select" ON public.profile_private_info;
CREATE POLICY "profile_private_info_select" ON public.profile_private_info
  FOR SELECT USING (
    auth.uid() = id OR public.is_current_user_admin()
  );

-- Atualização restrita: somente o próprio titular ou administrador
DROP POLICY IF EXISTS "profile_private_info_update" ON public.profile_private_info;
CREATE POLICY "profile_private_info_update" ON public.profile_private_info
  FOR UPDATE USING (
    auth.uid() = id OR public.is_current_user_admin()
  ) WITH CHECK (
    auth.uid() = id OR public.is_current_user_admin()
  );

-- Inserção restrita: somente o próprio titular ou administrador
DROP POLICY IF EXISTS "profile_private_info_insert" ON public.profile_private_info;
CREATE POLICY "profile_private_info_insert" ON public.profile_private_info
  FOR INSERT WITH CHECK (
    auth.uid() = id OR public.is_current_user_admin()
  );

-- Migrar dados existentes de phone e contact_info para profile_private_info
INSERT INTO public.profile_private_info (id, phone, contact_info)
SELECT id, phone, contact_info FROM public.profiles
WHERE phone IS NOT NULL OR contact_info IS NOT NULL
ON CONFLICT (id) DO UPDATE SET
  phone = COALESCE(EXCLUDED.phone, public.profile_private_info.phone),
  contact_info = COALESCE(EXCLUDED.contact_info, public.profile_private_info.contact_info),
  updated_at = now();

-- Limpar phone e contact_info da tabela profiles pública para eliminar vazamento em select direto
UPDATE public.profiles
SET phone = NULL, contact_info = NULL
WHERE phone IS NOT NULL OR contact_info IS NOT NULL;

-- 5. Trigger em profiles para sincronizar gravações de phone e contact_info diretamente para a tabela segura
CREATE OR REPLACE FUNCTION public.handle_profile_private_info_sync()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.phone IS NOT NULL OR NEW.contact_info IS NOT NULL THEN
    IF auth.uid() = NEW.id OR public.is_current_user_admin() OR auth.uid() IS NULL THEN
      INSERT INTO public.profile_private_info (id, phone, contact_info, updated_at)
      VALUES (NEW.id, NEW.phone, NEW.contact_info, now())
      ON CONFLICT (id) DO UPDATE SET
        phone = COALESCE(EXCLUDED.phone, public.profile_private_info.phone),
        contact_info = COALESCE(EXCLUDED.contact_info, public.profile_private_info.contact_info),
        updated_at = now();
    END IF;
    -- Forçar NULL na coluna pública para manter a proteção
    NEW.phone := NULL;
    NEW.contact_info := NULL;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profile_private_info_sync ON public.profiles;
CREATE TRIGGER trg_profile_private_info_sync
  BEFORE INSERT OR UPDATE OF phone, contact_info ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_profile_private_info_sync();

-- 6. View pública sanitizada de perfis (R-01)
CREATE OR REPLACE VIEW public.public_profiles AS
SELECT
  id,
  full_name,
  avatar_url,
  cover_url,
  cover_type,
  cover_position_x,
  cover_position_y,
  cover_zoom,
  account_type,
  sport,
  position,
  city,
  state,
  bio,
  experience,
  previous_clubs,
  sports_goals,
  club_name,
  institutional_description,
  categories,
  specialties,
  certifications,
  is_demo,
  pro_info_enabled,
  referral_code,
  created_at,
  updated_at
FROM public.profiles;

GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- 7. RPC segura para o titular recuperar seu perfil completo incluindo dados privados de contato
CREATE OR REPLACE FUNCTION public.get_my_private_profile()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_prof RECORD;
  v_priv RECORD;
BEGIN
  IF v_user_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_prof FROM public.profiles WHERE id = v_user_id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  SELECT * INTO v_priv FROM public.profile_private_info WHERE id = v_user_id;

  RETURN to_jsonb(v_prof) || jsonb_build_object(
    'phone', v_priv.phone,
    'contact_info', v_priv.contact_info
  );
END;
$$;
