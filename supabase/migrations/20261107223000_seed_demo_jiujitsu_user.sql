-- Migration: Criação de usuário e perfil demonstrativo de Jiu-Jitsu (DEMO)
-- Idempotente e não-destrutiva
-- ID Auth/Profile: 11111111-0000-0000-0000-000000000008
-- Email: demo.jiujitsu@goplay.test
-- Data de nascimento: 2026-11-07 (HOJE, para disparar experiência de aniversário)
-- Senha criptografada com pgcrypto bf (Skip@Pass padrão de contas demo do projeto)

DO $$
DECLARE
  v_salt text := gen_salt('bf');
  v_pwd text := crypt('Skip@Pass', v_salt);
  v_u_jj uuid := '11111111-0000-0000-0000-000000000008'::uuid;
BEGIN
  -- 1. Inserir em auth.users se não existir
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE email = 'demo.jiujitsu@goplay.test' OR id = v_u_jj) THEN
    INSERT INTO auth.users (
      id, instance_id, email, encrypted_password, email_confirmed_at,
      created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
      is_super_admin, role, aud,
      confirmation_token, recovery_token, email_change_token_new,
      email_change, email_change_token_current,
      phone, phone_change, phone_change_token, reauthentication_token
    ) VALUES (
      v_u_jj,
      '00000000-0000-0000-0000-000000000000',
      'demo.jiujitsu@goplay.test',
      v_pwd,
      NOW(), NOW(), NOW(),
      '{"provider": "email", "providers": ["email"]}',
      '{"name": "Atleta Demo Jiu-Jitsu", "full_name": "Atleta Demo Jiu-Jitsu", "account_type": "athlete", "sport": "Jiu-jítsu", "birth_date": "2026-11-07"}',
      false, 'authenticated', 'authenticated',
      '', '', '', '', '',
      NULL,
      '', '', ''
    );
  END IF;

  -- 2. Garantir perfil em public.profiles com is_demo=true e birth_date hoje
  INSERT INTO public.profiles (
    id, full_name, account_type, sport, position, birth_date,
    city, state, bio, experience, sports_goals,
    avatar_url, is_demo, created_at, updated_at
  ) VALUES (
    v_u_jj,
    'Atleta Demo Jiu-Jitsu',
    'athlete',
    'Jiu-jítsu',
    'Faixa Roxa / Peso Médio (-82kg)',
    '2026-11-07'::date,
    'Rio de Janeiro',
    'RJ',
    'Atleta competidor de Jiu-Jitsu brasileiro, especialista em guarda e finalizações. Perfil de demonstração oficial Goplay.',
    '6 anos de tatame e pódios estaduais CBJJ',
    'Conquistar o Campeonato Brasileiro e o Pan da IBJJF',
    '/avatars/demo-athlete.svg',
    true,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name = EXCLUDED.full_name,
    account_type = EXCLUDED.account_type,
    sport = EXCLUDED.sport,
    position = EXCLUDED.position,
    birth_date = EXCLUDED.birth_date,
    avatar_url = EXCLUDED.avatar_url,
    is_demo = true,
    updated_at = NOW();

END $$;
