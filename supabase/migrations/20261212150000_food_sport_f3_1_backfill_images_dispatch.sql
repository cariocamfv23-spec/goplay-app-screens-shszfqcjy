-- 20261212150000_food_sport_f3_1_backfill_images_dispatch.sql
--
-- FOOD SPORT F3.1 — Complemento: imagens ilustrativas das notícias a partir da fonte.
--
-- Dispara (uma única vez) o modo backfill-images da edge ingest-news com escopo
-- hub=food_sport, via pg_net — o MESMO mecanismo do cron arena-go-ingest-news-2h
-- (trigger_arena_news_ingestion usa net.http_post sem header Authorization; a
-- edge trata chamada sem token como triggered_by='cron').
--
-- O backfill é IDEMPOTENTE na própria edge: só toca em artigos com
-- image_url NULL ou string vazia (filtro .or("image_url.is.null,image_url.eq.")
-- tanto no SELECT quanto no UPDATE) e para cada artigo busca a imagem
-- ilustrativa oficial (og:image/twitter:image; fallback WordPress
-- /wp-content/uploads/) na PÁGINA ORIGINAL publicada pela fonte. Falha ao obter
-- imagem NÃO aborta nada: o artigo segue como está (sem imagem), como hoje.
--
-- O resultado da execução fica na resposta da edge e pode ser conferido no
-- banco: image_url preenchida nos artigos do hub food_sport.
-- Nenhum dado fictício; nenhuma coluna nova; nenhuma tabela nova.

DO $$
DECLARE
  v_url text := 'https://xjpzglglpkeggpywqtac.supabase.co/functions/v1/ingest-news?mode=backfill-images&hub=food_sport';
  v_request bigint;
BEGIN
  SELECT net.http_post(
    v_url,
    '{}'::jsonb,
    '{}'::jsonb,
    jsonb_build_object('Content-Type', 'application/json'),
    120000
  ) INTO v_request;
END $$;

DO $$
BEGIN
  -- NOTIFY pgrst (padrão do projeto: recarregar o plano do PostgREST)
  PERFORM pg_notify('pgrst', 'reload');
END $$;
