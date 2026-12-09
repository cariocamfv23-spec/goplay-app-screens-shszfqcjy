-- GOPLAY FOOD SPORT — ETAPA F1: FUNDAÇÃO BACKEND REAL.
-- Somente backend: tabelas + RLS + RPCs security definer + bucket de storage.
-- NADA de frontend muda nesta etapa (visual de FoodSport.tsx preservado).
-- Nenhum dado fictício é inserido; nenhuma área existente é removida ou
-- alterada de forma destrutiva (sem DROP/ALTER em objetos que não sejam os
-- novos desta migration).
--
-- Padrões reutilizados (C2/C3/C4):
--   * referência de usuário: public.profiles(id) (mesma de submitted_by em
--     sport_opportunities);
--   * admin: public.is_current_user_admin() (tabela admin_users protegida);
--   * updated_at por trigger local (padrão *_touch_updated_at);
--   * contadores NUNCA armazenados — sempre calculados por agregação em F2;
--   * grants (inclusive service_role) reemitidos ao FINAL da migration;
--   * NOTIFY pgrst para recarregar o schema do PostgREST.
--
-- Status de moderação (enum food_moderation_status): publicado | em_analise |
-- rejeitado | removido | arquivado. Conteúdo 'removido' por moderação não é
-- reativável pelo dono (guarda em trigger + policy). Exclusão é LÓGICA
-- (is_deleted) — nada é apagado fisicamente pelas RPCs.
--
-- NOTA HONESTA: não existe tabela real de tribos no banco (nexus é mockado),
-- portanto food_posts NÃO tem tribe_id — não se cria referência a tabela
-- inexistente. Nutricionista verificado: explicitamente NÃO modelado (fora de
-- escopo; F3 decidirá se houver verificação real).

-- ==========================================================================
-- A) Enums
-- ==========================================================================
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'food_content_type' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.food_content_type AS ENUM
      ('texto', 'imagem', 'video', 'receita', 'noticia', 'estudo', 'experiencia');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'food_moderation_status' AND n.nspname = 'public'
  ) THEN
    CREATE TYPE public.food_moderation_status AS ENUM
      ('publicado', 'em_analise', 'rejeitado', 'removido', 'arquivado');
  END IF;
END $$;

-- ==========================================================================
-- B) Tabela: food_posts
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.food_posts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content text NOT NULL DEFAULT '' CONSTRAINT food_posts_content_len CHECK (char_length(content) <= 10000),
  content_type public.food_content_type NOT NULL DEFAULT 'texto',
  sport text,
  category text,
  media_urls text[] NOT NULL DEFAULT '{}'::text[],
  source_url text,
  source_type text,
  status public.food_moderation_status NOT NULL DEFAULT 'publicado',
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT food_posts_sport_len CHECK (sport IS NULL OR char_length(sport) <= 80),
  CONSTRAINT food_posts_category_len CHECK (category IS NULL OR char_length(category) <= 80),
  CONSTRAINT food_posts_source_url_len CHECK (source_url IS NULL OR char_length(source_url) <= 2048),
  CONSTRAINT food_posts_source_type_len CHECK (source_type IS NULL OR char_length(source_type) <= 40)
);

CREATE INDEX IF NOT EXISTS idx_food_posts_feed
  ON public.food_posts (status, created_at DESC) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_food_posts_author
  ON public.food_posts (author_id, created_at DESC);

ALTER TABLE public.food_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "food_posts_select" ON public.food_posts;
CREATE POLICY "food_posts_select" ON public.food_posts
  FOR SELECT
  USING (
    (status = 'publicado' AND NOT is_deleted)
    OR auth.uid() = author_id
    OR public.is_current_user_admin()
  );

-- Cliente não define autor nem status de moderação: insert só no próprio nome
-- e nascendo 'publicado' (a moderação muda status depois, por admin/RPC).
DROP POLICY IF EXISTS "food_posts_insert" ON public.food_posts;
CREATE POLICY "food_posts_insert" ON public.food_posts
  FOR INSERT
  WITH CHECK (auth.uid() = author_id AND status = 'publicado' AND NOT is_deleted);

DROP POLICY IF EXISTS "food_posts_update" ON public.food_posts;
CREATE POLICY "food_posts_update" ON public.food_posts
  FOR UPDATE
  USING (auth.uid() = author_id OR public.is_current_user_admin())
  WITH CHECK (auth.uid() = author_id OR public.is_current_user_admin());

-- Dono não apaga fisicamente conteúdo removido por moderação (retido para a
-- moderação); admin pode.
DROP POLICY IF EXISTS "food_posts_delete" ON public.food_posts;
CREATE POLICY "food_posts_delete" ON public.food_posts
  FOR DELETE
  USING ((auth.uid() = author_id AND status <> 'removido') OR public.is_current_user_admin());

-- Guarda: autor não muda author_id, não define status de moderação e não
-- reativa conteúdo 'removido'. Admin e chamadas service (sem auth.uid())
-- passam sem restrição.
CREATE OR REPLACE FUNCTION public.food_posts_guard_owner_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- contexto service_role/manutenção
  END IF;
  IF public.is_current_user_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION 'O autor do post não pode ser alterado.';
  END IF;
  IF OLD.status = 'removido' AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Conteúdo removido por moderação não pode ser reativado pelo autor.';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status::text NOT IN ('publicado', 'arquivado') THEN
    RAISE EXCEPTION 'Status de moderação não pode ser definido pelo autor.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_food_posts_guard_owner ON public.food_posts;
CREATE TRIGGER trg_food_posts_guard_owner
  BEFORE UPDATE ON public.food_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.food_posts_guard_owner_update();

CREATE OR REPLACE FUNCTION public.food_posts_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_food_posts_touch ON public.food_posts;
CREATE TRIGGER trg_food_posts_touch
  BEFORE UPDATE ON public.food_posts
  FOR EACH ROW
  EXECUTE FUNCTION public.food_posts_touch_updated_at();

-- ==========================================================================
-- C) Tabela: food_post_reactions — UMA reação por usuário por post
--    (UNIQUE(user_id, post_id); trocar reação = UPDATE da linha; tipos
--    temáticos EXATOS da interface: carne, vegetais, frutas, abacate)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.food_post_reactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.food_posts(id) ON DELETE CASCADE,
  reaction_type text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_food_post_reaction UNIQUE (user_id, post_id),
  CONSTRAINT food_post_reactions_type_check
    CHECK (reaction_type IN ('carne', 'vegetais', 'frutas', 'abacate'))
);

CREATE INDEX IF NOT EXISTS idx_food_post_reactions_post
  ON public.food_post_reactions (post_id);
CREATE INDEX IF NOT EXISTS idx_food_post_reactions_user
  ON public.food_post_reactions (user_id, created_at DESC);

ALTER TABLE public.food_post_reactions ENABLE ROW LEVEL SECURITY;

-- Padrão C4 para favoritos: leitura somente do PRÓPRIO usuário (agregações
-- públicas de contagem viram RPC security definer — contagem nunca fica
-- exposta linha a linha).
DROP POLICY IF EXISTS "food_post_reactions_select_own" ON public.food_post_reactions;
CREATE POLICY "food_post_reactions_select_own" ON public.food_post_reactions
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_current_user_admin());

DROP POLICY IF EXISTS "food_post_reactions_insert_own" ON public.food_post_reactions;
CREATE POLICY "food_post_reactions_insert_own" ON public.food_post_reactions
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "food_post_reactions_update_own" ON public.food_post_reactions;
CREATE POLICY "food_post_reactions_update_own" ON public.food_post_reactions
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "food_post_reactions_delete_own" ON public.food_post_reactions;
CREATE POLICY "food_post_reactions_delete_own" ON public.food_post_reactions
  FOR DELETE
  USING (auth.uid() = user_id);

-- ==========================================================================
-- D) Tabela: food_post_comments
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.food_post_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id uuid NOT NULL REFERENCES public.food_posts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id uuid REFERENCES public.food_post_comments(id) ON DELETE CASCADE,
  content text NOT NULL CONSTRAINT food_post_comments_content_len CHECK (char_length(content) BETWEEN 1 AND 2000),
  status public.food_moderation_status NOT NULL DEFAULT 'publicado',
  is_deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_food_post_comments_post
  ON public.food_post_comments (post_id, created_at) WHERE NOT is_deleted;
CREATE INDEX IF NOT EXISTS idx_food_post_comments_user
  ON public.food_post_comments (user_id, created_at DESC);

ALTER TABLE public.food_post_comments ENABLE ROW LEVEL SECURITY;

-- Público (inclusive anônimo) vê comentário 'publicado' e não deletado de um
-- post publicado; dono vê os próprios em qualquer status; admin modera.
DROP POLICY IF EXISTS "food_post_comments_select" ON public.food_post_comments;
CREATE POLICY "food_post_comments_select" ON public.food_post_comments
  FOR SELECT
  USING (
    (
      status = 'publicado'
      AND NOT is_deleted
      AND EXISTS (
        SELECT 1 FROM public.food_posts p
        WHERE p.id = post_id AND p.status = 'publicado' AND NOT p.is_deleted
      )
    )
    OR auth.uid() = user_id
    OR public.is_current_user_admin()
  );

DROP POLICY IF EXISTS "food_post_comments_insert" ON public.food_post_comments;
CREATE POLICY "food_post_comments_insert" ON public.food_post_comments
  FOR INSERT
  WITH CHECK (
    auth.uid() = user_id
    AND status = 'publicado'
    AND NOT is_deleted
    AND EXISTS (
      SELECT 1 FROM public.food_posts p
      WHERE p.id = post_id AND p.status = 'publicado' AND NOT p.is_deleted
    )
    AND (
      parent_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.food_post_comments pc
        WHERE pc.id = parent_id AND pc.post_id = post_id
          AND pc.status = 'publicado' AND NOT pc.is_deleted
      )
    )
  );

DROP POLICY IF EXISTS "food_post_comments_update" ON public.food_post_comments;
CREATE POLICY "food_post_comments_update" ON public.food_post_comments
  FOR UPDATE
  USING (auth.uid() = user_id OR public.is_current_user_admin())
  WITH CHECK (auth.uid() = user_id OR public.is_current_user_admin());

DROP POLICY IF EXISTS "food_post_comments_delete" ON public.food_post_comments;
CREATE POLICY "food_post_comments_delete" ON public.food_post_comments
  FOR DELETE
  USING ((auth.uid() = user_id AND status <> 'removido') OR public.is_current_user_admin());

-- Guarda: autor não muda user_id, não define status de moderação e não
-- reativa comentário 'removido'. Admin e contexto service passam.
CREATE OR REPLACE FUNCTION public.food_post_comments_guard_owner_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN NEW; -- contexto service_role/manutenção
  END IF;
  IF public.is_current_user_admin() THEN
    RETURN NEW;
  END IF;
  IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
    RAISE EXCEPTION 'O autor do comentário não pode ser alterado.';
  END IF;
  IF OLD.status = 'removido' AND NEW.status IS DISTINCT FROM OLD.status THEN
    RAISE EXCEPTION 'Comentário removido por moderação não pode ser reativado pelo autor.';
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status
     AND NEW.status::text NOT IN ('publicado', 'arquivado') THEN
    RAISE EXCEPTION 'Status de moderação não pode ser definido pelo autor.';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_food_post_comments_guard_owner ON public.food_post_comments;
CREATE TRIGGER trg_food_post_comments_guard_owner
  BEFORE UPDATE ON public.food_post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.food_post_comments_guard_owner_update();

CREATE OR REPLACE FUNCTION public.food_post_comments_touch_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_food_post_comments_touch ON public.food_post_comments;
CREATE TRIGGER trg_food_post_comments_touch
  BEFORE UPDATE ON public.food_post_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.food_post_comments_touch_updated_at();

-- ==========================================================================
-- E) Tabela: food_post_favorites — UNIQUE(user_id, post_id)
-- ==========================================================================
CREATE TABLE IF NOT EXISTS public.food_post_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id uuid NOT NULL REFERENCES public.food_posts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_food_post_favorite UNIQUE (user_id, post_id)
);

CREATE INDEX IF NOT EXISTS idx_food_post_favorites_user
  ON public.food_post_favorites (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_food_post_favorites_post
  ON public.food_post_favorites (post_id);

ALTER TABLE public.food_post_favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "food_post_favorites_select_own" ON public.food_post_favorites;
CREATE POLICY "food_post_favorites_select_own" ON public.food_post_favorites
  FOR SELECT
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "food_post_favorites_insert_own" ON public.food_post_favorites;
CREATE POLICY "food_post_favorites_insert_own" ON public.food_post_favorites
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "food_post_favorites_delete_own" ON public.food_post_favorites;
CREATE POLICY "food_post_favorites_delete_own" ON public.food_post_favorites
  FOR DELETE
  USING (auth.uid() = user_id);

-- ==========================================================================
-- F) RPCs (security definer, padrão C3/C4): validação no servidor, retorno
--    jsonb com ok/error legível. Nenhuma cria contadores armazenados.
-- ==========================================================================

-- ---------- food_post_create ----------
CREATE OR REPLACE FUNCTION public.food_post_create(
  p_content text DEFAULT NULL,
  p_content_type text DEFAULT 'texto',
  p_sport text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_media_urls text[] DEFAULT NULL,
  p_source_url text DEFAULT NULL,
  p_source_type text DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_content text := coalesce(btrim(p_content), '');
  v_type text := coalesce(nullif(btrim(p_content_type), ''), 'texto');
  v_type_ok boolean;
  v_media text[];
  v_m text;
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para publicar.');
  END IF;

  -- content_type: validar contra o enum REAL (padrão alert_preferences_upsert)
  SELECT EXISTS (
    SELECT 1 FROM pg_enum e
    JOIN pg_type t ON t.oid = e.enumtypid
    WHERE t.typname = 'food_content_type' AND e.enumlabel = v_type
  ) INTO v_type_ok;
  IF NOT v_type_ok THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Tipo de conteúdo inválido: ' || v_type);
  END IF;

  IF char_length(v_content) > 10000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Conteúdo excede o limite de 10.000 caracteres.');
  END IF;

  -- Mídia: no máximo 6 URLs https (a publicação definitiva de arquivo é F2;
  -- aqui a infra de storage já existe).
  IF p_media_urls IS NOT NULL THEN
    v_media := ARRAY(
      SELECT btrim(x) FROM unnest(p_media_urls) AS x
      WHERE btrim(x) <> '' LIMIT 6
    );
    FOREACH v_m IN ARRAY v_media LOOP
      IF char_length(v_m) > 2048 OR left(v_m, 8) <> 'https://' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'URL de mídia inválida (use https).');
      END IF;
    END LOOP;
  END IF;

  IF v_content = '' AND (v_media IS NULL OR array_length(v_media, 1) IS NULL) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Informe um texto ou ao menos uma mídia.');
  END IF;

  INSERT INTO public.food_posts
    (author_id, content, content_type, sport, category, media_urls, source_url, source_type, status)
  VALUES (
    v_uid,
    v_content,
    v_type::public.food_content_type,
    left(nullif(btrim(p_sport), ''), 80),
    left(nullif(btrim(p_category), ''), 80),
    coalesce(v_media, '{}'::text[]),
    CASE WHEN nullif(btrim(p_source_url), '') IS NULL THEN NULL
         ELSE left(btrim(p_source_url), 2048) END,
    left(nullif(btrim(p_source_type), ''), 40),
    'publicado'
  )
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

-- ---------- food_post_update (só dono, campos editáveis) ----------
CREATE OR REPLACE FUNCTION public.food_post_update(
  p_post_id uuid,
  p_content text DEFAULT NULL,
  p_sport text DEFAULT NULL,
  p_category text DEFAULT NULL,
  p_media_urls text[] DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_author uuid;
  v_status public.food_moderation_status;
  v_deleted boolean;
  v_media text[];
  v_m text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;

  SELECT author_id, status, is_deleted INTO v_author, v_status, v_deleted
  FROM public.food_posts WHERE id = p_post_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Post não encontrado.');
  END IF;
  IF v_author <> v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Somente o autor pode editar o post.');
  END IF;
  IF v_status = 'removido' THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Conteúdo removido por moderação não pode ser editado.');
  END IF;
  IF v_deleted THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Post excluído.');
  END IF;

  IF p_media_urls IS NOT NULL THEN
    v_media := ARRAY(
      SELECT btrim(x) FROM unnest(p_media_urls) AS x WHERE btrim(x) <> '' LIMIT 6
    );
    FOREACH v_m IN ARRAY v_media LOOP
      IF char_length(v_m) > 2048 OR left(v_m, 8) <> 'https://' THEN
        RETURN jsonb_build_object('ok', false, 'error', 'URL de mídia inválida (use https).');
      END IF;
    END LOOP;
  END IF;

  UPDATE public.food_posts SET
    content = CASE WHEN p_content IS NULL THEN content
                   ELSE left(btrim(p_content), 10000) END,
    sport = CASE WHEN p_sport IS NULL THEN sport
                 ELSE left(nullif(btrim(p_sport), ''), 80) END,
    category = CASE WHEN p_category IS NULL THEN category
                    ELSE left(nullif(btrim(p_category), ''), 80) END,
    media_urls = CASE WHEN p_media_urls IS NULL THEN media_urls
                      ELSE coalesce(v_media, '{}'::text[]) END
  WHERE id = p_post_id AND author_id = v_uid;

  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ---------- food_post_archive / food_post_delete (lógicos, só dono) ----------
CREATE OR REPLACE FUNCTION public.food_post_archive(
  p_post_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;
  UPDATE public.food_posts SET status = 'arquivado'
  WHERE id = p_post_id AND author_id = v_uid AND status <> 'removido';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Post não encontrado, não é seu ou está removido por moderação.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'status', 'arquivado');
END;
$$;

CREATE OR REPLACE FUNCTION public.food_post_delete(
  p_post_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;
  -- Exclusão LÓGICA: nada é apagado fisicamente.
  UPDATE public.food_posts SET is_deleted = true, status = 'arquivado'
  WHERE id = p_post_id AND author_id = v_uid AND status <> 'removido';
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error',
      'Post não encontrado, não é seu ou está removido por moderação.');
  END IF;
  RETURN jsonb_build_object('ok', true, 'deleted', true);
END;
$$;

-- ---------- food_post_react (upsert idempotente; troca de tipo permitida) ----------
CREATE OR REPLACE FUNCTION public.food_post_react(
  p_post_id uuid,
  p_reaction_type text
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_reaction text := coalesce(btrim(p_reaction_type), '');
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para reagir.');
  END IF;
  IF v_reaction NOT IN ('carne', 'vegetais', 'frutas', 'abacate') THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Reação inválida.');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.food_posts
    WHERE id = p_post_id AND status = 'publicado' AND NOT is_deleted
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Post não disponível.');
  END IF;

  -- Uma reação por usuário por post (UNIQUE): reagir de novo troca o tipo.
  INSERT INTO public.food_post_reactions (user_id, post_id, reaction_type)
  VALUES (v_uid, p_post_id, v_reaction)
  ON CONFLICT (user_id, post_id) DO UPDATE
    SET reaction_type = EXCLUDED.reaction_type
    WHERE public.food_post_reactions.reaction_type IS DISTINCT FROM EXCLUDED.reaction_type;

  RETURN jsonb_build_object('ok', true, 'reaction', v_reaction);
END;
$$;

CREATE OR REPLACE FUNCTION public.food_post_unreact(
  p_post_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;
  DELETE FROM public.food_post_reactions
  WHERE user_id = v_uid AND post_id = p_post_id;
  -- Idempotente: remover quando não existe ainda retorna ok.
  RETURN jsonb_build_object('ok', true);
END;
$$;

-- ---------- food_comment_create ----------
CREATE OR REPLACE FUNCTION public.food_comment_create(
  p_post_id uuid,
  p_content text,
  p_parent_id uuid DEFAULT NULL
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_content text := coalesce(btrim(p_content), '');
  v_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para comentar.');
  END IF;
  IF v_content = '' OR char_length(v_content) > 2000 THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Comentário deve ter entre 1 e 2000 caracteres.');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.food_posts
    WHERE id = p_post_id AND status = 'publicado' AND NOT is_deleted
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Post não disponível para comentários.');
  END IF;
  IF p_parent_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.food_post_comments
    WHERE id = p_parent_id AND post_id = p_post_id
      AND status = 'publicado' AND NOT is_deleted
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Comentário original não disponível.');
  END IF;

  INSERT INTO public.food_post_comments (post_id, user_id, parent_id, content, status)
  VALUES (p_post_id, v_uid, p_parent_id, v_content, 'publicado')
  RETURNING id INTO v_id;

  RETURN jsonb_build_object('ok', true, 'id', v_id);
END;
$$;

-- ---------- food_comment_delete (dono = lógico; admin = moderação) ----------
CREATE OR REPLACE FUNCTION public.food_comment_delete(
  p_comment_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_author uuid;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login.');
  END IF;

  SELECT user_id INTO v_author FROM public.food_post_comments WHERE id = p_comment_id;
  IF NOT FOUND THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Comentário não encontrado.');
  END IF;

  IF public.is_current_user_admin() THEN
    -- Moderação: marca como removido (fica visível só para admin/dono).
    UPDATE public.food_post_comments
    SET status = 'removido', is_deleted = true
    WHERE id = p_comment_id;
    RETURN jsonb_build_object('ok', true, 'moderated', true);
  END IF;

  IF v_author <> v_uid THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Somente o autor ou um administrador pode excluir.');
  END IF;

  -- Dono: exclusão lógica (mantém histórico para moderação).
  UPDATE public.food_post_comments SET is_deleted = true
  WHERE id = p_comment_id AND user_id = v_uid;
  RETURN jsonb_build_object('ok', true, 'deleted', true);
END;
$$;

-- ---------- food_favorite_toggle (idempotente, padrão opportunity_favorite_toggle) ----------
CREATE OR REPLACE FUNCTION public.food_favorite_toggle(
  p_post_id uuid
) RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_exists boolean;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Faça login para favoritar.');
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM public.food_posts
    WHERE id = p_post_id AND status IN ('publicado', 'arquivado') AND NOT is_deleted
  ) THEN
    RETURN jsonb_build_object('ok', false, 'error', 'Post não disponível.');
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.food_post_favorites
    WHERE user_id = v_uid AND post_id = p_post_id
  ) INTO v_exists;

  IF v_exists THEN
    DELETE FROM public.food_post_favorites
    WHERE user_id = v_uid AND post_id = p_post_id;
    RETURN jsonb_build_object('ok', true, 'favorited', false);
  END IF;

  INSERT INTO public.food_post_favorites (user_id, post_id)
  VALUES (v_uid, p_post_id)
  ON CONFLICT (user_id, post_id) DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'favorited', true);
END;
$$;

-- ==========================================================================
-- G) STORAGE: bucket dedicado 'food-posts' (público para leitura — posts são
--    públicos; limite e MIME restritos no bucket, que é o mecanismo real de
--    enforcement). Os buckets existentes ('posts' = feed social geral,
--    'public-assets' = arena/loja admin) não têm o MIME/limite exato exigido
--    aqui; policies de escrita são por-dono via user_id no path.
-- ==========================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'food-posts', 'food-posts', true,
  15728640, -- 15 MB
  ARRAY['image/jpeg', 'image/png', 'image/webp', 'video/mp4']::text[]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "food posts public read" ON storage.objects;
CREATE POLICY "food posts public read" ON storage.objects
  FOR SELECT
  TO public
  USING (bucket_id = 'food-posts');

DROP POLICY IF EXISTS "food posts owner insert" ON storage.objects;
CREATE POLICY "food posts owner insert" ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'food-posts'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

DROP POLICY IF EXISTS "food posts owner update" ON storage.objects;
CREATE POLICY "food posts owner update" ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'food-posts'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  )
  WITH CHECK (
    bucket_id = 'food-posts'
    AND (storage.foldername(name))[1] = (auth.uid())::text
  );

DROP POLICY IF EXISTS "food posts owner delete" ON storage.objects;
CREATE POLICY "food posts owner delete" ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'food-posts'
    AND ((storage.foldername(name))[1] = (auth.uid())::text
         OR public.is_current_user_admin())
  );

-- ==========================================================================
-- H) GRANTs finais (convenção do projeto: reemitir ao fim da migration —
--    inclusive service_role, que já custou retrabalho antes)
-- ==========================================================================
GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_posts TO authenticated, service_role;
GRANT SELECT ON public.food_posts TO anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_post_reactions TO authenticated, service_role;
REVOKE ALL ON public.food_post_reactions FROM anon;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.food_post_comments TO authenticated, service_role;
GRANT SELECT ON public.food_post_comments TO anon;

GRANT SELECT, INSERT, DELETE ON public.food_post_favorites TO authenticated, service_role;
REVOKE ALL ON public.food_post_favorites FROM anon;

REVOKE ALL ON FUNCTION public.food_post_create(text, text, text, text, text[], text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_create(text, text, text, text, text[], text, text)
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_post_update(uuid, text, text, text, text[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_update(uuid, text, text, text, text[])
  TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_post_archive(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_archive(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_post_delete(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_delete(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_post_react(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_react(uuid, text) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_post_unreact(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_post_unreact(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_comment_create(uuid, text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_comment_create(uuid, text, uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_comment_delete(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_comment_delete(uuid) TO authenticated, service_role;

REVOKE ALL ON FUNCTION public.food_favorite_toggle(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.food_favorite_toggle(uuid) TO authenticated, service_role;

DO $$
BEGIN
  -- NOTIFY pgrst (padrão do projeto: recarregar o plano do PostgREST)
  PERFORM pg_notify('pgrst', 'reload');
END $$;
