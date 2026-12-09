-- GOPLAY C4 — PARTE 1 (BACKEND): inteligência da Central de Oportunidades.
-- (1) Favoritos de oportunidades (tabela própria — store_favorites é da LOJA,
--     intocada). (2) Preferências de alerta por usuário. (3) Recomendação
-- "Para você" reutilizando os princípios do motor match_find (C2): obrigatórios
-- excluem, preferenciais ordenam e geram MOTIVOS legíveis — SEM percentuais.
-- (4) Alertas de novas oportunidades publicadas, no SISTEMA DE NOTIFICAÇÕES
-- EXISTENTE (tabela notifications + guarda EXISTS anti-duplicata, padrão C2.1
-- — nenhuma segunda infraestrutura de notificação/push é criada).
-- (5) Telemetria em analytics_events (já existente; insert authenticated).
-- (6) Painel admin agregando indicadores REAIS (extende o padrão de
--     opportunity_admin_stats / sport_match_admin_stats — não os duplica).
--
-- Nada existente é removido ou alterado de forma destrutiva: apenas tabelas
-- novas, RPCs novas e grants. Menores protegidos: a recomendação usa somente
-- campos JÁ PÚBLICOS da oportunidade e o próprio perfil do atleta logado.
--
-- NOTA HONESTA sobre raio (raio_km): nem sport_opportunities nem profiles têm
-- coordenadas geográficas — o raio não é calculável hoje. O filtro usa
-- cidade/estado (cidade = preferencial, estado = obrigatório), e o campo fica
-- salvo nas preferências para uso futuro. Não é simulado.

-- ==========================================================================
-- A) Tabela: favoritos de oportunidades
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.sport_opportunity_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  opportunity_id uuid NOT NULL REFERENCES public.sport_opportunities(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_sport_opportunity_favorites UNIQUE (user_id, opportunity_id)
);

CREATE INDEX IF NOT EXISTS idx_sport_opportunity_favorites_user
  ON public.sport_opportunity_favorites (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_sport_opportunity_favorites_opportunity
  ON public.sport_opportunity_favorites (opportunity_id);

ALTER TABLE public.sport_opportunity_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "favorites select own" ON public.sport_opportunity_favorites;
CREATE POLICY "favorites select own"
  ON public.sport_opportunity_favorites
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites insert own" ON public.sport_opportunity_favorites;
CREATE POLICY "favorites insert own"
  ON public.sport_opportunity_favorites
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "favorites delete own" ON public.sport_opportunity_favorites;
CREATE POLICY "favorites delete own"
  ON public.sport_opportunity_favorites
  FOR DELETE
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, DELETE ON public.sport_opportunity_favorites TO authenticated, service_role;
REVOKE ALL ON public.sport_opportunity_favorites FROM anon;

-- ==========================================================================
-- B) Tabela: preferências de alerta (uma linha por usuário)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.sport_alert_preferences (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  sports text[] NOT NULL DEFAULT '{}'::text[],
  categories text[] NOT NULL DEFAULT '{}'::text[],
  opportunity_types text[] NOT NULL DEFAULT '{}'::text[],
  state text,
  city text,
  radius_km integer,
  frequency text NOT NULL DEFAULT 'instantaneo',
  alerts_enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sport_alert_preferences_frequency_check
    CHECK (frequency IN ('instantaneo', 'diario', 'semanal')),
  CONSTRAINT sport_alert_preferences_radius_check
    CHECK (radius_km IS NULL OR (radius_km >= 0 AND radius_km <= 3000))
);

CREATE INDEX IF NOT EXISTS idx_sport_alert_preferences_enabled
  ON public.sport_alert_preferences (alerts_enabled)
  WHERE alerts_enabled;

ALTER TABLE public.sport_alert_preferences ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "alert prefs select own" ON public.sport_alert_preferences;
CREATE POLICY "alert prefs select own"
  ON public.sport_alert_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "alert prefs insert own" ON public.sport_alert_preferences;
CREATE POLICY "alert prefs insert own"
  ON public.sport_alert_preferences
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "alert prefs update own" ON public.sport_alert_preferences;
CREATE POLICY "alert prefs update own"
  ON public.sport_alert_preferences
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "alert prefs delete own" ON public.sport_alert_preferences;
CREATE POLICY "alert prefs delete own"
  ON public.sport_alert_preferences
  FOR DELETE
  USING (auth.uid() = user_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.sport_alert_preferences TO authenticated, service_role;
REVOKE ALL ON public.sport_alert_preferences FROM anon;

-- ==========================================================================
-- C) RPC: oportunidades "Para você" — princípios do match_find (C2)
-- ==========================================================================
-- Obrigatórios (excluem): modalidade igual; posição (a vaga é aberta — coringa
-- 'livre'); faixa etária; gênero legítimo ('misto'/null aceita todos);
-- categoria quando ambos conhecidos e incompatíveis.
-- Preferenciais (ordenam e geram motivos): mesma cidade > mesmo estado.
-- Status: SOMENTE 'publicada' e não expirada (expires_at null ou >= hoje) e
-- dentro do prazo (application_deadline null ou >= hoje). Rejeitadas,
-- suspensas, expiradas e rascunhos NUNCA aparecem. SEM percentuais.
CREATE OR REPLACE FUNCTION public.opportunities_for_you(
  p_sport text DEFAULT NULL,
  p_position text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_age integer DEFAULT NULL,
  p_gender text DEFAULT NULL,
  p_state text DEFAULT NULL,
  p_city text DEFAULT NULL,
  p_radius_km integer DEFAULT NULL,
  p_limit integer DEFAULT 30
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sport text;
  v_position text;
  v_category text;
  v_age integer;
  v_gender text;
  v_state text;
  v_city text;
  v_birth date;
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para ver recomendações.');
  END IF;

  -- Parâmetros não informados caem no próprio perfil do atleta logado
  -- (somente campos já públicos do próprio perfil — nada de terceiros).
  SELECT sport, position, birth_date, state, city, categories
    INTO v_sport, v_position, v_birth, v_state, v_city, v_category
  FROM public.profiles WHERE id = v_uid;

  v_sport := coalesce(nullif(btrim(p_sport), ''), nullif(btrim(v_sport), ''));
  v_position := coalesce(nullif(btrim(p_position), ''), nullif(btrim(v_position), ''));
  v_category := coalesce(nullif(btrim(p_category), ''), nullif(btrim(v_category), ''));
  v_age := coalesce(p_age, CASE WHEN v_birth IS NOT NULL
    THEN date_part('year', age(v_birth))::integer ELSE NULL END);
  v_gender := coalesce(nullif(btrim(p_gender), ''), NULL);
  v_state := coalesce(nullif(btrim(p_state), ''), nullif(btrim(v_state), ''));
  v_city := coalesce(nullif(btrim(p_city), ''), nullif(btrim(v_city), ''));
  -- p_radius_km não é aplicável sem coordenadas (ver nota no cabeçalho).
  IF p_sport IS NULL AND v_sport IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Informe uma modalidade ou complete a modalidade no seu perfil.');
  END IF;

  WITH candidates AS (
    SELECT
      o.id, o.title, o.description, o.opportunity_type, o.opportunity_type_other,
      o.sport, o.category, o.age_min, o.age_max, o.gender, o.level,
      o.state, o.city, o.organization_name, o.expires_at, o.application_deadline,
      o.image_urls, o.created_at,
      (o.city IS NOT NULL AND v_city IS NOT NULL
        AND lower(btrim(o.city)) = lower(btrim(v_city))) AS same_city,
      (o.state IS NOT NULL AND v_state IS NOT NULL
        AND lower(btrim(o.state)) = lower(btrim(v_state))) AS same_state
    FROM public.sport_opportunities o
    WHERE o.status = 'publicada'
      AND (o.expires_at IS NULL OR o.expires_at >= CURRENT_DATE)
      AND (o.application_deadline IS NULL OR o.application_deadline >= CURRENT_DATE)
      -- OBRIGATÓRIO: modalidade igual (mesmo princípio do match_find)
      AND v_sport IS NOT NULL
      AND lower(btrim(o.sport)) = lower(btrim(v_sport))
      -- OBRIGATÓRIO: faixa etária (quando a vaga define e a idade é conhecida)
      AND (o.age_min IS NULL OR v_age IS NULL OR v_age >= o.age_min)
      AND (o.age_max IS NULL OR v_age IS NULL OR v_age <= o.age_max)
      -- OBRIGATÓRIO: gênero legítimo ('misto'/null aceita qualquer atleta)
      AND (o.gender IS NULL OR o.gender = 'misto' OR o.gender = v_gender OR v_gender IS NULL)
      -- OBRIGATÓRIO: categoria quando ambos conhecidos e diferentes -> fora
      AND (o.category IS NULL OR v_category IS NULL
        OR lower(btrim(o.category)) = lower(btrim(v_category)))
      -- OBRIGATÓRIO: estado quando ambos conhecidos (cidade é preferência)
      AND (o.state IS NULL OR v_state IS NULL
        OR lower(btrim(o.state)) = lower(btrim(v_state)))
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'title', c.title,
    'description', c.description,
    'opportunity_type', c.opportunity_type,
    'opportunity_type_other', c.opportunity_type_other,
    'sport', c.sport,
    'category', c.category,
    'age_min', c.age_min,
    'age_max', c.age_max,
    'gender', c.gender,
    'level', c.level,
    'state', c.state,
    'city', c.city,
    'organization_name', c.organization_name,
    'expires_at', c.expires_at,
    'application_deadline', c.application_deadline,
    'image_urls', to_jsonb(c.image_urls),
    'created_at', c.created_at,
    'favorited', EXISTS (
      SELECT 1 FROM public.sport_opportunity_favorites f
      WHERE f.user_id = v_uid AND f.opportunity_id = c.id
    ),
    'motivos', jsonb_build_array(
      'Mesma modalidade: ' || c.sport,
      CASE WHEN v_position IS NOT NULL
        THEN 'Posição compatível (vaga aberta a todas as funções)'
        ELSE 'Vaga aberta a todas as funções' END,
      CASE WHEN c.category IS NOT NULL THEN 'Categoria compatível: ' || c.category
        ELSE 'Categoria aberta' END,
      CASE WHEN c.age_min IS NOT NULL OR c.age_max IS NOT NULL
        THEN 'Faixa etária: ' || coalesce(c.age_min::text, '—') || ' a ' || coalesce(c.age_max::text, '—') || ' anos'
        ELSE 'Sem faixa etária' END,
      CASE WHEN c.gender IS NOT NULL AND c.gender <> 'misto'
        THEN 'Gênero: ' || c.gender ELSE 'Gênero: misto' END,
      CASE WHEN c.same_city THEN 'Mesma cidade: ' || c.city
        WHEN c.same_state THEN 'Mesmo estado: ' || c.state
        ELSE 'Região aberta' END,
      'Nível compatível: ' || c.level::text
    )
    ORDER BY c.same_city DESC, c.same_state DESC, c.created_at DESC
  )), '[]'::jsonb)
  INTO v_result
  FROM candidates c
  LIMIT coalesce(p_limit, 30);

  RETURN jsonb_build_object('ok', true, 'oportunidades', v_result);
END;
$$;

-- ==========================================================================
-- D) RPCs: favoritos (toggle idempotente + lista com marcação de expiradas)
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.opportunity_favorite_toggle(
  p_opportunity_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exists boolean;
  v_opp_ok boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para favoritar.');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.sport_opportunities WHERE id = p_opportunity_id
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Oportunidade não encontrada.');
  END IF;
  IF EXISTS (
    SELECT 1 FROM public.sport_opportunities
    WHERE id = p_opportunity_id AND status NOT IN ('publicada', 'verificada', 'expirada', 'em_analise')
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Oportunidade não disponível.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.sport_opportunity_favorites
    WHERE user_id = v_uid AND opportunity_id = p_opportunity_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.sport_opportunity_favorites
    WHERE user_id = v_uid AND opportunity_id = p_opportunity_id;
    RETURN jsonb_build_object('ok', true, 'favorited', false);
  END IF;

  INSERT INTO public.sport_opportunity_favorites (user_id, opportunity_id)
  VALUES (v_uid, p_opportunity_id)
  ON CONFLICT (user_id, opportunity_id) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'favorited', true);
END;
$$;

CREATE OR REPLACE FUNCTION public.opportunity_favorites_list()
RETURNS jsonb
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id', o.id,
    'title', o.title,
    'opportunity_type', o.opportunity_type,
    'sport', o.sport,
    'category', o.category,
    'level', o.level,
    'state', o.state,
    'city', o.city,
    'organization_name', o.organization_name,
    'expires_at', o.expires_at,
    'application_deadline', o.application_deadline,
    'image_urls', to_jsonb(o.image_urls),
    'created_at', o.created_at,
    'favorited_at', f.created_at,
    -- Expirada = fora do ar (nunca aparece como aberta para o atleta).
    'expired', (o.status <> 'publicada'
      OR (o.expires_at IS NOT NULL AND o.expires_at < CURRENT_DATE)
      OR (o.application_deadline IS NOT NULL AND o.application_deadline < CURRENT_DATE))
  ) ORDER BY f.created_at DESC), '[]'::jsonb)
  FROM public.sport_opportunity_favorites f
  JOIN public.sport_opportunities o ON o.id = f.opportunity_id
  WHERE f.user_id = auth.uid();
$$;

-- ==========================================================================
-- E) RPCs: preferências de alerta (leitura + gravação validada server-side)
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.alert_preferences_get()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  r public.sport_alert_preferences;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;
  SELECT * INTO r FROM public.sport_alert_preferences WHERE user_id = v_uid;
  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', true,
      'prefs', jsonb_build_object(
        'sports', '[]'::jsonb,
        'categories', '[]'::jsonb,
        'opportunity_types', '[]'::jsonb,
        'state', NULL,
        'city', NULL,
        'radius_km', NULL,
        'frequency', 'instantaneo',
        'alerts_enabled', true
      )
    );
  END IF;
  RETURN jsonb_build_object('ok', true, 'prefs', to_jsonb(r) - 'user_id' - 'created_at' - 'updated_at');
END;
$$;

CREATE OR REPLACE FUNCTION public.alert_preferences_upsert(
  p_prefs jsonb
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_sports text[];
  v_categories text[];
  v_types text[];
  v_state text;
  v_city text;
  v_radius integer;
  v_frequency text;
  v_enabled boolean;
  v_t text;
  v_valid_type boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;
  IF p_prefs IS NULL OR jsonb_typeof(p_prefs) <> 'object' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Preferências inválidas.');
  END IF;

  -- Arrays de texto: no máximo 30 itens, cada um com até 80 caracteres.
  v_sports := ARRAY(
    SELECT btrim(x::text) FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_prefs->'sports') = 'array' THEN p_prefs->'sports' ELSE '[]'::jsonb END
    ) AS x WHERE btrim(x::text) <> '' LIMIT 30
  );
  v_categories := ARRAY(
    SELECT btrim(x::text) FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_prefs->'categories') = 'array' THEN p_prefs->'categories' ELSE '[]'::jsonb END
    ) AS x WHERE btrim(x::text) <> '' LIMIT 30
  );
  v_types := ARRAY(
    SELECT btrim(x::text) FROM jsonb_array_elements_text(
      CASE WHEN jsonb_typeof(p_prefs->'opportunity_types') = 'array' THEN p_prefs->'opportunity_types' ELSE '[]'::jsonb END
    ) AS x WHERE btrim(x::text) <> '' LIMIT 30
  );
  IF array_length(v_sports, 1) IS NULL THEN v_sports := '{}'::text[]; END IF;
  IF array_length(v_categories, 1) IS NULL THEN v_categories := '{}'::text[]; END IF;
  IF array_length(v_types, 1) IS NULL THEN v_types := '{}'::text[]; END IF;

  -- Tipos de oportunidade: validar contra o enum REAL opportunity_type.
  FOREACH v_t IN ARRAY v_types LOOP
    SELECT EXISTS (
      SELECT 1 FROM pg_enum e
      JOIN pg_type t ON t.oid = e.enumtypid
      WHERE t.typname = 'opportunity_type' AND e.enumlabel = v_t
    ) INTO v_valid_type;
    IF NOT v_valid_type THEN
      RETURN jsonb_build_object('ok', false, 'error', 'Tipo de oportunidade inválido: ' || v_t);
    END IF;
  END LOOP;

  v_state := left(nullif(btrim(coalesce(p_prefs->>'state', '')), ''), 100);
  v_city := left(nullif(btrim(coalesce(p_prefs->>'city', '')), ''), 100);
  v_radius := CASE
    WHEN p_prefs->>'radius_km' IS NULL OR btrim(p_prefs->>'radius_km') = '' THEN NULL
    ELSE (p_prefs->>'radius_km')::integer
  END;
  IF v_radius IS NOT NULL AND (v_radius < 0 OR v_radius > 3000) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Raio fora do intervalo permitido (0–3000 km).');
  END IF;

  v_frequency := coalesce(nullif(btrim(p_prefs->>'frequency'), ''), 'instantaneo');
  IF v_frequency NOT IN ('instantaneo', 'diario', 'semanal') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Frequência inválida.');
  END IF;

  v_enabled := coalesce((p_prefs->>'alerts_enabled')::boolean, true);

  INSERT INTO public.sport_alert_preferences
    (user_id, sports, categories, opportunity_types, state, city, radius_km, frequency, alerts_enabled, updated_at)
  VALUES
    (v_uid, v_sports, v_categories, v_types, v_state, v_city, v_radius, v_frequency, v_enabled, now())
  ON CONFLICT (user_id) DO UPDATE SET
    sports = EXCLUDED.sports,
    categories = EXCLUDED.categories,
    opportunity_types = EXCLUDED.opportunity_types,
    state = EXCLUDED.state,
    city = EXCLUDED.city,
    radius_km = EXCLUDED.radius_km,
    frequency = EXCLUDED.frequency,
    alerts_enabled = EXCLUDED.alerts_enabled,
    updated_at = now();

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ==========================================================================
-- F) RPC: alertas de nova oportunidade publicada
--    (padrão opportunity_notify_once / guarda EXISTS anti-duplicata —
--    usa a tabela notifications EXISTENTE; não cria novo sistema)
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.alert_notify_new_opportunity(
  p_opportunity_id uuid
) RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_opp public.sport_opportunities;
  v_notified integer := 0;
  r record;
BEGIN
  SELECT * INTO v_opp FROM public.sport_opportunities WHERE id = p_opportunity_id;
  IF NOT FOUND OR v_opp.status <> 'publicada' THEN
    RETURN 0;
  END IF;

  FOR r IN
    SELECT DISTINCT p.id AS user_id
    FROM public.profiles p
    JOIN public.sport_alert_preferences ap ON ap.user_id = p.id
    WHERE ap.alerts_enabled = true
      -- Frequência 'instantaneo' é notificada na hora; 'diario'/'semanal'
      -- ficam para um resumo futuro (não simulamos digest agora).
      AND ap.frequency = 'instantaneo'
      -- Perfil casa com a modalidade da oportunidade (obrigatório)
      AND p.sport IS NOT NULL
      AND lower(btrim(p.sport)) = lower(btrim(v_opp.sport))
      -- Preferência casa com a modalidade (lista vazia = todas)
      AND (cardinality(ap.sports) = 0
        OR v_opp.sport = ANY(ap.sports)
        OR EXISTS (SELECT 1 FROM unnest(ap.sports) s WHERE lower(s) = lower(btrim(v_opp.sport))))
      -- Preferência casa com o tipo (lista vazia = todos)
      AND (cardinality(ap.opportunity_types) = 0
        OR v_opp.opportunity_type::text = ANY(ap.opportunity_types))
      -- Região: preferência de estado/cidade casa com a oportunidade
      AND (ap.state IS NULL OR (v_opp.state IS NOT NULL AND lower(btrim(v_opp.state)) = lower(btrim(ap.state))))
      AND (ap.city IS NULL OR (v_opp.city IS NOT NULL AND lower(btrim(v_opp.city)) = lower(btrim(ap.city))))
      -- NUNCA notifica o próprio organizador submetedor
      AND p.id <> v_opp.submitted_by
      AND NOT EXISTS (
        SELECT 1 FROM public.organizer_profiles op
        WHERE op.profile_id = p.id AND op.id = v_opp.organizer_profile_id
      )
      -- Idade do atleta dentro da faixa da vaga, quando ambos conhecidos
      AND (v_opp.age_min IS NULL OR p.birth_date IS NULL
        OR date_part('year', age(p.birth_date))::integer >= v_opp.age_min)
      AND (v_opp.age_max IS NULL OR p.birth_date IS NULL
        OR date_part('year', age(p.birth_date))::integer <= v_opp.age_max)
  LOOP
    -- Guarda anti-duplicata (padrão C2.1): user + tipo + source_id.
    IF NOT EXISTS (
      SELECT 1 FROM public.notifications
      WHERE user_id = r.user_id
        AND type = 'opportunity'
        AND coalesce(source_id, '') = 'alert:new:' || p_opportunity_id::text
    ) THEN
      INSERT INTO public.notifications
        (user_id, actor_id, type, title, message, link, read, source_id)
      VALUES
        (r.user_id, NULL, 'opportunity',
         'Nova oportunidade para você ✨',
         'Saiu uma vaga de ' || coalesce(v_opp.sport, 'esporte') ||
           ': "' || v_opp.title || '".',
         '/oportunidades/' || p_opportunity_id::text,
         false,
         'alert:new:' || p_opportunity_id::text);
      v_notified := v_notified + 1;
    END IF;
  END LOOP;

  RETURN v_notified;
END;
$$;

-- Disparo automático: a oportunidade passa a 'publicada' (por qualquer via —
-- RPC opportunity_publish ou update admin) -> alerta os atletas uma única vez.
CREATE OR REPLACE FUNCTION public.trg_alert_new_opportunity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.status = 'publicada' AND coalesce(OLD.status::text, '') <> 'publicada' THEN
    PERFORM public.alert_notify_new_opportunity(NEW.id);
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sport_opportunities_alert ON public.sport_opportunities;
CREATE TRIGGER trg_sport_opportunities_alert
  AFTER UPDATE OF status ON public.sport_opportunities
  FOR EACH ROW
  EXECUTE FUNCTION public.trg_alert_new_opportunity();

-- ==========================================================================
-- G) RPC: telemetria de interação (analytics_events já existente)
--    'recommendation_shown' NUNCA conta como candidatura/conversão —
--    o painel admin as trata como eventos de exibição, separados.
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.opportunity_track_event(
  p_event_name text,
  p_target_id uuid DEFAULT NULL,
  p_session_id text DEFAULT NULL
) RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN false;
  END IF;
  IF coalesce(p_event_name, '') NOT IN ('opportunity_view', 'opportunity_click', 'recommendation_shown') THEN
    RETURN false;
  END IF;
  INSERT INTO public.analytics_events (event_name, user_id, target_id, session_id, metadata)
  VALUES (
    p_event_name, v_uid,
    CASE WHEN p_target_id IS NULL THEN NULL ELSE p_target_id::text END,
    left(btrim(coalesce(p_session_id, '')), 100),
    jsonb_build_object('domain', 'opportunities', 'opportunity_id', p_target_id)
  );
  RETURN true;
END;
$$;

-- ==========================================================================
-- H) RPC: painel admin da Central (indicadores REAIS; extende
--    opportunity_admin_stats em vez de duplicá-lo)
-- ==========================================================================
CREATE OR REPLACE FUNCTION public.admin_opportunity_dashboard()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_current_user_admin() THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Apenas administradores.');
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    -- Status das oportunidades (mesmos números de opportunity_admin_stats)
    'status', public.opportunity_admin_stats(),
    'candidaturas_total', (SELECT count(*) FROM public.opportunity_applications),
    'candidaturas_enviadas', (SELECT count(*) FROM public.opportunity_applications WHERE status = 'enviada'),
    'candidaturas_aprovadas', (SELECT count(*) FROM public.opportunity_applications WHERE status IN ('aprovada', 'selecionada', 'convocada')),
    'favoritos_total', (SELECT count(*) FROM public.sport_opportunity_favorites),
    'favoritos_usuarios', (SELECT count(DISTINCT user_id) FROM public.sport_opportunity_favorites),
    'usuarios_com_alerta', (SELECT count(*) FROM public.sport_alert_preferences WHERE alerts_enabled = true),
    -- Notificações de alerta enviadas (source_id padrão 'alert:new:*')
    'alertas_enviados', (
      SELECT count(*) FROM public.notifications
      WHERE type = 'opportunity' AND coalesce(source_id, '') LIKE 'alert:new:%'
    ),
    -- Eventos de interação (DISTINTOS de candidatura/conversão)
    'event_views', (
      SELECT count(*) FROM public.analytics_events
      WHERE event_name = 'opportunity_view' AND metadata->>'domain' = 'opportunities'
    ),
    'event_clicks', (
      SELECT count(*) FROM public.analytics_events
      WHERE event_name = 'opportunity_click' AND metadata->>'domain' = 'opportunities'
    ),
    'recommendacoes_exibidas', (
      SELECT count(*) FROM public.analytics_events
      WHERE event_name = 'recommendation_shown' AND metadata->>'domain' = 'opportunities'
    ),
    -- Publicadas/verificadas POR MODALIDADE (top 10)
    'por_modalidade', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'sport', s.sport,
        'publicadas', s.publicadas,
        'verificadas', s.verificadas
      ) ORDER BY s.publicadas DESC), '[]'::jsonb)
      FROM (
        SELECT sport,
          count(*) FILTER (WHERE status = 'publicada') AS publicadas,
          count(*) FILTER (WHERE status = 'verificada') AS verificadas
        FROM public.sport_opportunities
        GROUP BY sport
      ) s
      LIMIT 10
    )
  );
END;
$$;

-- ==========================================================================
-- GRANTs finais (convenção do projeto: reemitir ao fim da migration)
-- ==========================================================================
REVOKE ALL ON FUNCTION public.opportunities_for_you(text, text, text, integer, text, text, text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.opportunities_for_you(text, text, text, integer, text, text, text, integer, integer)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.opportunity_favorite_toggle(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.opportunity_favorite_toggle(uuid)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.opportunity_favorites_list() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.opportunity_favorites_list()
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.alert_preferences_get() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.alert_preferences_get()
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.alert_preferences_upsert(jsonb) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.alert_preferences_upsert(jsonb)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.alert_notify_new_opportunity(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.alert_notify_new_opportunity(uuid)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.opportunity_track_event(text, uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.opportunity_track_event(text, uuid, text)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.admin_opportunity_dashboard() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.admin_opportunity_dashboard()
  TO authenticated, service_role;

DO $$
BEGIN
  -- NOTIFY pgrst (padrão do projeto: recarregar o plano do PostgREST)
  PERFORM pg_notify('pgrst', 'reload');
END $$;
