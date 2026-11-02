-- Migration: incremental athlete_stats upgrade and secure RPC get_ranking
-- Version: 20261102184500_ranking_real_v1.sql
-- Description:
-- 1. Adds 'info_status' column with default 'informed' to athlete_stats ('confirmed' reserved for future validation)
-- 2. Adds 'season_normalized' column to athlete_stats without losing original season text
-- 3. Adds composite indexes for (sport, season_normalized) and (sport, season)
-- 4. Re-asserts safe RLS policies: public read, owner-only write
-- 5. Implements secure RPC get_ranking (SECURITY DEFINER, read-only calculation, returns derived rank_position, score and public profile data)

-- 1. Status da informação (default 'informed', 'confirmed' reservado para validação futura)
ALTER TABLE public.athlete_stats
  ADD COLUMN IF NOT EXISTS info_status TEXT NOT NULL DEFAULT 'informed';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'athlete_stats_info_status_check'
  ) THEN
    ALTER TABLE public.athlete_stats
      ADD CONSTRAINT athlete_stats_info_status_check
      CHECK (info_status IN ('informed', 'confirmed'));
  END IF;
END $$;

-- 2. Normalização de temporada (preserva texto original de season)
ALTER TABLE public.athlete_stats
  ADD COLUMN IF NOT EXISTS season_normalized TEXT;

-- Preenche registros existentes com temporada normalizada (extrai 4 dígitos ou valor limpo)
UPDATE public.athlete_stats
SET season_normalized = COALESCE(
  substring(trim(season) from '\m(20\d{2}|19\d{2})\M'),
  trim(season)
)
WHERE season_normalized IS NULL;

-- Garante default para novos registros via trigger leve
CREATE OR REPLACE FUNCTION public.handle_athlete_stats_normalize_season()
RETURNS trigger AS $$
BEGIN
  IF NEW.season_normalized IS NULL OR trim(NEW.season_normalized) = '' THEN
    NEW.season_normalized := COALESCE(
      substring(trim(NEW.season) from '\m(20\d{2}|19\d{2})\M'),
      trim(NEW.season)
    );
  END IF;
  IF NEW.info_status IS NULL OR trim(NEW.info_status) = '' THEN
    NEW.info_status := 'informed';
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_athlete_stats_normalize_season ON public.athlete_stats;
CREATE TRIGGER trg_athlete_stats_normalize_season
  BEFORE INSERT OR UPDATE ON public.athlete_stats
  FOR EACH ROW EXECUTE FUNCTION public.handle_athlete_stats_normalize_season();

-- 3. Índices compostos
CREATE INDEX IF NOT EXISTS idx_athlete_stats_sport_season_norm
  ON public.athlete_stats(sport, season_normalized);

CREATE INDEX IF NOT EXISTS idx_athlete_stats_sport_season
  ON public.athlete_stats(sport, season);

CREATE INDEX IF NOT EXISTS idx_athlete_stats_sport_user
  ON public.athlete_stats(sport, user_id);

-- 4. RLS Re-afirmação (manter padrão seguro: leitura pública, dono escreve)
ALTER TABLE public.athlete_stats ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "athlete_stats_select_public" ON public.athlete_stats;
CREATE POLICY "athlete_stats_select_public" ON public.athlete_stats
  FOR SELECT TO public USING (true);

DROP POLICY IF EXISTS "athlete_stats_insert_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_insert_owner" ON public.athlete_stats
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "athlete_stats_update_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_update_owner" ON public.athlete_stats
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "athlete_stats_delete_owner" ON public.athlete_stats;
CREATE POLICY "athlete_stats_delete_owner" ON public.athlete_stats
  FOR DELETE TO authenticated USING (auth.uid() = user_id);

GRANT SELECT ON public.athlete_stats TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.athlete_stats TO authenticated;

-- 5. RPC get_ranking
-- Regras de pontuação V1 oficiais do GoPlay:
-- - Futebol e Futsal: Vitória 3 pts, Empate 1 pt, MVP 2 pts
-- - Basquete: Vitória 2 pts, MVP 2 pts (sem pontos por derrota)
-- - Vôlei: Vitória 3 pts, MVP 2 pts
-- - Natação, Judô e individuais: NÃO elegíveis para ranking V1 (retorna vazio)
-- - Mínimo de partidas: default 5 (configurável via p_min_matches)
-- - Escopo geográfico: p_city e p_state opcionais usando campos PÚBLICOS de profiles (city, state)

CREATE OR REPLACE FUNCTION public.get_ranking(
  p_sport TEXT,
  p_season TEXT DEFAULT NULL,
  p_city TEXT DEFAULT NULL,
  p_state TEXT DEFAULT NULL,
  p_min_matches INTEGER DEFAULT 5,
  p_limit INTEGER DEFAULT 100,
  p_offset INTEGER DEFAULT 0
)
RETURNS TABLE (
  rank_position BIGINT,
  user_id UUID,
  full_name TEXT,
  avatar_url TEXT,
  sport TEXT,
  city TEXT,
  state TEXT,
  total_points INTEGER,
  matches INTEGER,
  wins INTEGER,
  draws INTEGER,
  losses INTEGER,
  mvp INTEGER,
  info_status TEXT,
  seasons_count BIGINT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_norm_sport TEXT;
  v_norm_season TEXT;
  v_win_pts INTEGER;
  v_draw_pts INTEGER;
  v_mvp_pts INTEGER;
  v_allow_draws BOOLEAN;
BEGIN
  v_norm_sport := trim(COALESCE(p_sport, ''));

  -- Modalidades individuais NÃO têm ranking V1 (fórmula explícita de "Em breve")
  -- Futebol e Futsal
  IF v_norm_sport ILIKE 'Futebol%' OR v_norm_sport ILIKE 'Futsal%' THEN
    v_win_pts := 3;
    v_draw_pts := 1;
    v_mvp_pts := 2;
    v_allow_draws := true;
  -- Basquete
  ELSIF v_norm_sport ILIKE 'Basquete%' OR v_norm_sport ILIKE 'Basketball%' THEN
    v_win_pts := 2;
    v_draw_pts := 0;
    v_mvp_pts := 2;
    v_allow_draws := false;
  -- Vôlei
  ELSIF v_norm_sport ILIKE 'Vôlei%' OR v_norm_sport ILIKE 'Volei%' OR v_norm_sport ILIKE 'Volleyball%' THEN
    v_win_pts := 3;
    v_draw_pts := 0;
    v_mvp_pts := 2;
    v_allow_draws := false;
  ELSE
    -- Natação, Judô e demais modalidades individuais não calculam ranking nesta versão
    RETURN;
  END IF;

  v_norm_season := NULLIF(trim(COALESCE(p_season, '')), '');

  RETURN QUERY
  WITH aggregated_stats AS (
    SELECT
      s.user_id AS a_user_id,
      COALESCE(SUM(s.matches), 0)::INTEGER AS agg_matches,
      COALESCE(SUM(s.wins), 0)::INTEGER AS agg_wins,
      COALESCE(SUM(CASE WHEN v_allow_draws THEN s.draws ELSE 0 END), 0)::INTEGER AS agg_draws,
      COALESCE(SUM(s.losses), 0)::INTEGER AS agg_losses,
      COALESCE(SUM(s.mvp), 0)::INTEGER AS agg_mvp,
      CASE
        WHEN bool_and(s.info_status = 'confirmed') THEN 'confirmed'
        ELSE 'informed'
      END AS agg_info_status,
      COUNT(DISTINCT COALESCE(s.season_normalized, s.season)) AS agg_seasons_count
    FROM public.athlete_stats s
    WHERE s.sport ILIKE (v_norm_sport || '%')
      AND (
        v_norm_season IS NULL
        OR s.season_normalized = v_norm_season
        OR s.season = v_norm_season
      )
    GROUP BY s.user_id
    HAVING COALESCE(SUM(s.matches), 0) >= COALESCE(p_min_matches, 5)
  ),
  scored_athletes AS (
    SELECT
      a.a_user_id AS s_user_id,
      p.full_name AS s_full_name,
      p.avatar_url AS s_avatar_url,
      p.sport AS s_sport,
      p.city AS s_city,
      p.state AS s_state,
      (
        (a.agg_wins * v_win_pts) +
        (a.agg_draws * v_draw_pts) +
        (a.agg_mvp * v_mvp_pts)
      )::INTEGER AS calc_points,
      a.agg_matches AS s_matches,
      a.agg_wins AS s_wins,
      a.agg_draws AS s_draws,
      a.agg_losses AS s_losses,
      a.agg_mvp AS s_mvp,
      a.agg_info_status AS s_info_status,
      a.agg_seasons_count AS s_seasons_count
    FROM aggregated_stats a
    INNER JOIN public.profiles p ON p.id = a.a_user_id
    WHERE (
      p_city IS NULL
      OR trim(p_city) = ''
      OR p.city ILIKE trim(p_city)
    )
    AND (
      p_state IS NULL
      OR trim(p_state) = ''
      OR p.state ILIKE trim(p_state)
    )
  ),
  ranked AS (
    SELECT
      DENSE_RANK() OVER (
        ORDER BY
          sa.calc_points DESC,
          sa.s_wins DESC,
          sa.s_mvp DESC,
          sa.s_matches ASC,
          sa.s_full_name ASC
      ) AS r_position,
      sa.s_user_id,
      sa.s_full_name,
      sa.s_avatar_url,
      COALESCE(sa.s_sport, v_norm_sport) AS r_sport,
      sa.s_city,
      sa.s_state,
      sa.calc_points,
      sa.s_matches,
      sa.s_wins,
      sa.s_draws,
      sa.s_losses,
      sa.s_mvp,
      sa.s_info_status,
      sa.s_seasons_count
    FROM scored_athletes sa
  )
  SELECT
    r.r_position AS rank_position,
    r.s_user_id AS user_id,
    r.s_full_name AS full_name,
    r.s_avatar_url AS avatar_url,
    r.r_sport AS sport,
    r.s_city AS city,
    r.s_state AS state,
    r.calc_points AS total_points,
    r.s_matches AS matches,
    r.s_wins AS wins,
    r.s_draws AS draws,
    r.s_losses AS losses,
    r.s_mvp AS mvp,
    r.s_info_status AS info_status,
    r.s_seasons_count AS seasons_count
  FROM ranked r
  ORDER BY r.r_position ASC
  LIMIT COALESCE(p_limit, 100)
  OFFSET COALESCE(p_offset, 0);
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_ranking(TEXT, TEXT, TEXT, TEXT, INTEGER, INTEGER, INTEGER) TO anon, authenticated;

-- Função auxiliar pública para obter temporadas disponíveis e cidades/estados reais no ranking
CREATE OR REPLACE FUNCTION public.get_ranking_filters(p_sport TEXT DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_seasons JSONB;
  v_locations JSONB;
BEGIN
  SELECT COALESCE(jsonb_agg(DISTINCT s_val ORDER BY s_val DESC), '[]'::jsonb)
  INTO v_seasons
  FROM (
    SELECT COALESCE(season_normalized, season) AS s_val
    FROM public.athlete_stats
    WHERE (p_sport IS NULL OR trim(p_sport) = '' OR sport ILIKE (trim(p_sport) || '%'))
  ) sub
  WHERE s_val IS NOT NULL AND trim(s_val) <> '';

  SELECT COALESCE(jsonb_agg(DISTINCT jsonb_build_object('city', p.city, 'state', p.state)), '[]'::jsonb)
  INTO v_locations
  FROM public.athlete_stats s
  INNER JOIN public.profiles p ON p.id = s.user_id
  WHERE (p_sport IS NULL OR trim(p_sport) = '' OR s.sport ILIKE (trim(p_sport) || '%'))
    AND (p.city IS NOT NULL OR p.state IS NOT NULL);

  RETURN jsonb_build_object(
    'seasons', v_seasons,
    'locations', v_locations
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_ranking_filters(TEXT) TO anon, authenticated;
