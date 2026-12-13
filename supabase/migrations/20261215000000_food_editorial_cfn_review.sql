-- ==========================================================================
-- FOOD SPORT F7.1 — fechamento editorial CFN (decisão editorial expressa da
-- usuária; auditoria ao vivo no banco, IDs verbatim). A fonte CFN gerou 20
-- rascunhos em news_articles; 7 conteúdos têm GÊMEO duplicado (mesmo título,
-- URL com/sem barra final). Rodada ONLY-UPDATE — NUNCA DELETE (proibição
-- expressa): os 7 pares permanecem preservados no banco.
--
-- Operações:
--   * PUBLICAR (item 1): Danone e Guia de Fiscalização — status='published'
--     + content_type='Notícia' + food_relevance='principal'
--     + editorial_hub='food_sport' (o RPC food_editorial_feed só exibe o hub
--     food_sport) + published_at=now(). Título/resumo/autoria/data/fonte/URL
--     originais preservados; textos truncados NÃO completados.
--   * ARQUIVAR como DUPLICATA o gêmeo de cada publicado (mesma decisão
--     rodada a rodada: rejeição editorial = status='archived').
--   * REJEITAR (item 2): 9 conteúdos fora do escopo FOOD SPORT (nutrição
--     institucional SUS, eventos, concurso, consulta pública) + seus gêmeos
--     e o rascunho-gêmeo do Glossário Libras já publicado — status='archived'.
--   * MANTER como draft (NÃO tocar): CAPES e CONSEA (b406caea).
--   * NÃO TOCAR em nenhum publicado anterior (CONSEA, Glossário, IV Fórum AS).
--
-- Correções em relação à versão anterior desta migration (que abortou com
-- ERROR P0001 F7.1 ... encontrados 0):
--   * seleção por IDs EXPLÍCITOS (UPDATE ... WHERE id = '...') — os filtros
--     anteriores procuravam em editorial_hub='food_sport', mas os registros
--     reais estão em 'arena_go';
--   * food_moderation_log respeita os CHECKs: content_type='editorial',
--     action='aprovar'/'descartar', admin_id REAL obrigatório (FK profiles) —
--     se nenhum admin existir, a migration FALHA com mensagem clara (nunca
--     insere nulo nem pula em silêncio);
--   * idempotência: cada UPDATE só roda se a linha ainda está no estado
--     original e cada log só é inserido uma vez (anti-duplicação por
--     content_id + action + justificativa assinada).
-- ==========================================================================

-- ---------- admin_id REAL para o histórico (falha explícita se ausente) ----

DO $$
DECLARE
  v_admin uuid;
BEGIN
  SELECT id INTO v_admin
    FROM public.profiles
   WHERE is_admin = true
   ORDER BY created_at
   LIMIT 1;

  IF v_admin IS NULL THEN
    RAISE EXCEPTION 'F7.1: nenhum admin (profiles.is_admin = true) encontrado — histórico editorial exige admin_id real; abortando sem alterar nada';
  END IF;

  -- Guardar em uma setting de sessão para os blocos seguintes reutilizarem.
  PERFORM set_config('app.f71_admin_id', v_admin::text, false);
END $$;

-- ---------- ITEM 1a: publicar Danone (id explícito) ------------------------

UPDATE public.news_articles
   SET status = 'published',
       content_type = 'Notícia',
       food_relevance = 'principal',
       editorial_hub = 'food_sport',
       published_at = now(),
       updated_at = now()
 WHERE id = '3d2d0b28-2179-44f5-bfcb-231e7da03cef'::uuid
   AND status = 'draft';

-- ---------- ITEM 1b: publicar Guia de Fiscalização (id explícito) ----------

UPDATE public.news_articles
   SET status = 'published',
       content_type = 'Notícia',
       food_relevance = 'principal',
       editorial_hub = 'food_sport',
       published_at = now(),
       updated_at = now()
 WHERE id = '107cdf6a-0a31-4871-a95d-237ff35c1ea6'::uuid
   AND status = 'draft';

-- ---------- ITEM 1c: arquivar gêmeos das publicadas (duplicatas) -----------

UPDATE public.news_articles
   SET status = 'archived',
       updated_at = now()
 WHERE id = '80f00767-4846-400c-bb81-3bf3caeb547a'::uuid
   AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived',
       updated_at = now()
 WHERE id = '48aa1bdc-08ad-47ee-af3e-375b540840fd'::uuid
   AND status = 'draft';

-- ---------- ITEM 2: rejeitar os 9 fora de escopo + gêmeos ------------------
-- status='archived' é o mecanismo editorial existente (CHECK do status só
-- aceita draft/published/archived). NUNCA DELETE: os 7 pares permanecem.

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '07e96e03-00fe-4611-b2c1-f452747716a8'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '59a02f84-3a9c-4aff-b7d1-fd30ebb6b119'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '1b5937bc-e504-4150-8618-40c5414f30f8'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '87c5214c-9783-4ab1-98b6-d54f21825295'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '1eaa911b-b442-4bc9-9047-7eb8f1aa5e0b'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '542a6dcb-1f43-433e-a240-c4ae85a4e082'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '23042515-bab3-45ad-936e-33eb9fdaa95e'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '44e4d89f-341d-4f15-bcb3-ab106cd46456'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = 'd7b3dc8c-aae5-4c11-bc6a-d93600fa6635'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = 'c3d5781c-5a04-4c83-91c5-b418dda7affc'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = 'f274a6d0-fd63-47ab-aadb-38ffd4b4864e'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '6e549a4a-6567-40a0-a4d3-f48ce66b9eff'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = 'b6a6d9b6-0763-42c1-a0c5-5f14f554271a'::uuid AND status = 'draft';

UPDATE public.news_articles
   SET status = 'archived', updated_at = now()
 WHERE id = '8428ef5c-e54a-4c7b-8bc5-2181f85dde35'::uuid AND status = 'draft';

-- ---------- Histórico editorial (append-only, idempotente) ------------------
-- food_moderation_log é o histórico usado pelo painel. CHECKs reais:
--   content_type in ('post','comment','editorial')
--   action in ('aprovar','ocultar','remover','restaurar','descartar')
--   admin_id NOT NULL FK profiles; justification 3..1000 chars.
-- 18 decisões: 2 'aprovar' (publicadas) + 16 'descartar' (rejeitadas +
-- duplicatas). Reexecutar NÃO duplica log (guarda anti-duplicata por
-- content_id + action + justificativa assinada).

DO $$
DECLARE
  v_admin uuid := current_setting('app.f71_admin_id')::uuid;
  v_just_pub  text := 'Rodada editorial CFN (autorização da usuária): aprovado e publicado como Notícia no FOOD SPORT, mantendo título/resumo/autoria/data/fonte/URL originais (textos truncados não foram completados).';
  v_just_rej  text := 'Rodada editorial CFN (autorização da usuária): rejeitado — conteúdo institucional CFN fora do escopo FOOD SPORT; registro preservado, sem exclusão.';
  v_just_dup  text := 'Rodada editorial CFN (autorização da usuária): arquivado como duplicata (gêmeo por URL com/sem barra final já decidido); registro preservado, sem exclusão.';
  v_existing int;
BEGIN
  -- 2 aprovados
  INSERT INTO public.food_moderation_log
    (report_id, admin_id, content_id, content_type, action, justification)
  SELECT NULL, v_admin, a.id, 'editorial', 'aprovar', v_just_pub
    FROM public.news_articles a
   WHERE a.id IN (
           '3d2d0b28-2179-44f5-bfcb-231e7da03cef'::uuid,
           '107cdf6a-0a31-4871-a95d-237ff35c1ea6'::uuid
         )
     AND a.status = 'published'
     AND NOT EXISTS (
           SELECT 1 FROM public.food_moderation_log l
            WHERE l.content_id = a.id AND l.action = 'aprovar'
              AND l.admin_id = v_admin
         );

  -- 14 rejeitados (fora de escopo)
  INSERT INTO public.food_moderation_log
    (report_id, admin_id, content_id, content_type, action, justification)
  SELECT NULL, v_admin, a.id, 'editorial', 'descartar', v_just_rej
    FROM public.news_articles a
   WHERE a.id IN (
           '07e96e03-00fe-4611-b2c1-f452747716a8'::uuid,
           '59a02f84-3a9c-4aff-b7d1-fd30ebb6b119'::uuid,
           '1b5937bc-e504-4150-8618-40c5414f30f8'::uuid,
           '87c5214c-9783-4ab1-98b6-d54f21825295'::uuid,
           '1eaa911b-b442-4bc9-9047-7eb8f1aa5e0b'::uuid,
           '542a6dcb-1f43-433e-a240-c4ae85a4e082'::uuid,
           '23042515-bab3-45ad-936e-33eb9fdaa95e'::uuid,
           '44e4d89f-341d-4f15-bcb3-ab106cd46456'::uuid,
           'd7b3dc8c-aae5-4c11-bc6a-d93600fa6635'::uuid,
           'c3d5781c-5a04-4c83-91c5-b418dda7affc'::uuid,
           'f274a6d0-fd63-47ab-aadb-38ffd4b4864e'::uuid,
           '6e549a4a-6567-40a0-a4d3-f48ce66b9eff'::uuid,
           'b6a6d9b6-0763-42c1-a0c5-5f14f554271a'::uuid,
           '8428ef5c-e54a-4c7b-8bc5-2181f85dde35'::uuid
         )
     AND a.status = 'archived'
     AND NOT EXISTS (
           SELECT 1 FROM public.food_moderation_log l
            WHERE l.content_id = a.id AND l.action = 'descartar'
              AND l.admin_id = v_admin
              AND l.justification = v_just_rej
         );

  -- 2 duplicatas (gêmeos dos publicados)
  INSERT INTO public.food_moderation_log
    (report_id, admin_id, content_id, content_type, action, justification)
  SELECT NULL, v_admin, a.id, 'editorial', 'descartar', v_just_dup
    FROM public.news_articles a
   WHERE a.id IN (
           '80f00767-4846-400c-bb81-3bf3caeb547a'::uuid,
           '48aa1bdc-08ad-47ee-af3e-375b540840fd'::uuid
         )
     AND a.status = 'archived'
     AND NOT EXISTS (
           SELECT 1 FROM public.food_moderation_log l
            WHERE l.content_id = a.id AND l.action = 'descartar'
              AND l.admin_id = v_admin
              AND l.justification = v_just_dup
         );
END $$;

-- ---------- Guardas: contagens finais (rollback se divergirem) -------------

DO $$
DECLARE
  v_published int;
  v_archived int;
  v_draft_kept int;
  v_total int;
BEGIN
  -- (a) exatamente os 2 publicados desta rodada, com todos os campos certos
  SELECT count(*) INTO v_published
    FROM public.news_articles
   WHERE id IN (
           '3d2d0b28-2179-44f5-bfcb-231e7da03cef'::uuid,
           '107cdf6a-0a31-4871-a95d-237ff35c1ea6'::uuid
         )
     AND status = 'published'
     AND content_type = 'Notícia'
     AND food_relevance = 'principal'
     AND editorial_hub = 'food_sport'
     AND published_at IS NOT NULL;
  IF v_published <> 2 THEN
    RAISE EXCEPTION 'F7.1: esperados 2 artigos publicados (Danone + Guia) com content_type/food_relevance/hub/published_at corretos, encontrados %', v_published;
  END IF;

  -- (b) exatamente os 16 desta rodada arquivados
  SELECT count(*) INTO v_archived
    FROM public.news_articles
   WHERE id IN (
           '80f00767-4846-400c-bb81-3bf3caeb547a'::uuid,
           '48aa1bdc-08ad-47ee-af3e-375b540840fd'::uuid,
           '07e96e03-00fe-4611-b2c1-f452747716a8'::uuid,
           '59a02f84-3a9c-4aff-b7d1-fd30ebb6b119'::uuid,
           '1b5937bc-e504-4150-8618-40c5414f30f8'::uuid,
           '87c5214c-9783-4ab1-98b6-d54f21825295'::uuid,
           '1eaa911b-b442-4bc9-9047-7eb8f1aa5e0b'::uuid,
           '542a6dcb-1f43-433e-a240-c4ae85a4e082'::uuid,
           '23042515-bab3-45ad-936e-33eb9fdaa95e'::uuid,
           '44e4d89f-341d-4f15-bcb3-ab106cd46456'::uuid,
           'd7b3dc8c-aae5-4c11-bc6a-d93600fa6635'::uuid,
           'c3d5781c-5a04-4c83-91c5-b418dda7affc'::uuid,
           'f274a6d0-fd63-47ab-aadb-38ffd4b4864e'::uuid,
           '6e549a4a-6567-40a0-a4d3-f48ce66b9eff'::uuid,
           'b6a6d9b6-0763-42c1-a0c5-5f14f554271a'::uuid,
           '8428ef5c-e54a-4c7b-8bc5-2181f85dde35'::uuid
         )
     AND status = 'archived';
  IF v_archived <> 16 THEN
    RAISE EXCEPTION 'F7.1: esperados 16 artigos arquivados (14 rejeitados + 2 duplicatas), encontrados %', v_archived;
  END IF;

  -- (c) rascunhos preservados: CAPES + CONSEA (os ÚNICOS drafts CFN restantes)
  SELECT count(*) INTO v_draft_kept
    FROM public.news_articles
   WHERE source_name ILIKE '%CFN%'
     AND status = 'draft'
     AND id IN (
           'e5a5dd55-bbe8-487d-8feb-46f4eac7575b'::uuid,
           'b406caea-eb18-4f83-8d2f-166ddb4bb4d5'::uuid
         );
  IF v_draft_kept <> 2 THEN
    RAISE EXCEPTION 'F7.1: rascunhos preservados (CAPES/CONSEA) divergem: %', v_draft_kept;
  END IF;

  -- (c2) nenhum outro draft CFN sobrando (todos os 20 rascunhos originais
  --      foram decididos, exceto os 2 preservados)
  SELECT count(*) INTO v_total
    FROM public.news_articles
   WHERE source_name ILIKE '%CFN%'
     AND status = 'draft'
     AND id NOT IN (
           'e5a5dd55-bbe8-487d-8feb-46f4eac7575b'::uuid,
           'b406caea-eb18-4f83-8d2f-166ddb4bb4d5'::uuid
         );
  IF v_total <> 0 THEN
    RAISE EXCEPTION 'F7.1: restaram % rascunhos CFN fora do previsto (só CAPES e CONSEA podem permanecer)', v_total;
  END IF;

  -- (d) nenhum DELETE: os 3 publicados anteriores continuam publicados e os
  --     7 pares gêmeos continuam existindo (23 linhas CFN no total).
  SELECT count(*) INTO v_total
    FROM public.news_articles
   WHERE source_name ILIKE '%CFN%';
  IF v_total <> 23 THEN
    RAISE EXCEPTION 'F7.1: total de linhas CFN divergiu (esperado 23, nunca DELETE): %', v_total;
  END IF;
END $$;

-- Convenção do projeto: notificar o PostgREST a recarregar o schema.
NOTIFY pgrst, 'reload';
