-- ==========================================================================
-- FOOD SPORT F7.1 — fechamento editorial CFN (decisão editorial da usuária,
-- auditoria ao vivo no banco). Dos 20 rascunhos gerados pela fonte CFN em
-- news_articles (editorial_hub = 'food_sport'), 7 linhas são gêmeas por URL
-- equivalente (com/sem barra final) e 13 conteúdos são únicos.
--
-- Operação ONLY-UPDATE, NUNCA DELETE (proibição expressa da usuária):
--   * 2 aptos  -> status='published' + content_type='Notícia'
--                ("Danone retira expressão que associa nutricionistas a
--                 ultraprocessados" e "Guia de Fiscalização: Clínicas de
--                 Emagrecimento e Aplicativos")
--   * 9 fora de escopo -> status='archived' (nutrição institucional/SUS,
--                eventos, concurso, consulta pública e o rascunho-gêmeo do
--                Glossário Libras já publicado)
--   * 2 permanecem 'draft' ("CFN e CAPES: edital de mestrados" e "CONSEA:
--                sustentabilidade") — NÃO tocados
--   * 7 gêmeos permanecem preservados para conferência individual futura
--
-- Cada UPDATE casa por título (ILIKE) restrito ao hub food_sport, fonte CFN
-- e status='draft', e publicar usa min(id) para pegar UMA linha só (nunca o
-- gêmeo). Um DO block final comprova as contagens e ABORTA (rollback) se
-- qualquer contagem divergir — a migration não pode aplicar pela metade.
-- Nenhum registro histórico (Arena Go ou publicado) é alterado.
-- ==========================================================================

-- ---------- ITEM 1: publicar os 2 aptos (content_type = 'Notícia') ----------

UPDATE public.news_articles
   SET status = 'published',
       content_type = 'Notícia'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE 'Danone retira%'
 );

UPDATE public.news_articles
   SET status = 'published',
       content_type = 'Notícia'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE 'Guia de Fiscalização%'
 );

-- ---------- ITEM 2: rejeitar os 9 fora de escopo (status='archived') ----------
-- min(id): se um destes conteúdos tiver gêmeo em draft, o gêmeo permanece
-- preservado — só UMA linha por conteúdo é rejeitada.

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Conasems%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND (a.title ILIKE '%Especialidade Nutrição em Assistência Social%'
           OR a.title ILIKE '%Nutrição em Assistência Social%')
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%ENRIG%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Oficina RIG%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Fórum Nacional SUAS%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Fórum Nutricionistas%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Processo seletivo%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Consulta Pública%'
 );

UPDATE public.news_articles
   SET status = 'archived'
 WHERE id = (
   SELECT min(a.id) FROM public.news_articles a
    WHERE a.editorial_hub = 'food_sport'
      AND a.status = 'draft'
      AND a.source_name ILIKE '%CFN%'
      AND a.title ILIKE '%Libras%'
 );

-- ---------- Guardas: contagens finais (rollback se divergirem) ----------

DO $$
DECLARE
  v_published int;
  v_rejected int;
  v_draft_kept int;
BEGIN
  -- Os 2 aptos publicados com content_type correto (exatamente 1 de cada).
  SELECT count(*) INTO v_published
    FROM public.news_articles
   WHERE editorial_hub = 'food_sport'
     AND source_name ILIKE '%CFN%'
     AND status = 'published'
     AND content_type = 'Notícia'
     AND (title ILIKE 'Danone retira%' OR title ILIKE 'Guia de Fiscalização%');
  IF v_published <> 2 THEN
    RAISE EXCEPTION 'F7.1: esperados 2 artigos publicados (Danone + Guia), encontrados %', v_published;
  END IF;

  -- Os 9 rejeitados (>= 9: versões já arquivadas antes não contam contra).
  SELECT count(*) INTO v_rejected
    FROM public.news_articles
   WHERE editorial_hub = 'food_sport'
     AND source_name ILIKE '%CFN%'
     AND status = 'archived'
     AND (title ILIKE '%Conasems%'
          OR title ILIKE '%Assistência Social%' OR title ILIKE '%Assistencia Social%'
          OR title ILIKE '%ENRIG%' OR title ILIKE '%Oficina RIG%'
          OR title ILIKE '%Fórum Nacional SUAS%' OR title ILIKE '%Fórum Nutricionistas%'
          OR title ILIKE '%Processo seletivo%' OR title ILIKE '%Consulta Pública%'
          OR title ILIKE '%Libras%');
  IF v_rejected < 9 THEN
    RAISE EXCEPTION 'F7.1: esperados ao menos 9 artigos rejeitados, encontrados %', v_rejected;
  END IF;

  -- Os 2 rascunhos que permanecem (CAPES e CONSEA) intocados.
  SELECT count(*) INTO v_draft_kept
    FROM public.news_articles
   WHERE editorial_hub = 'food_sport'
     AND source_name ILIKE '%CFN%'
     AND status = 'draft'
     AND (title ILIKE '%CAPES%' OR title ILIKE '%CONSEA%' OR title ILIKE '%sustentabilidade%');
  IF v_draft_kept < 2 THEN
    RAISE EXCEPTION 'F7.1: rascunhos preservados (CAPES/CONSEA) não encontrados: %', v_draft_kept;
  END IF;
END $$;

-- Convenção do projeto: notificar o PostgREST a recarregar o schema.
NOTIFY pgrst, 'reload';
