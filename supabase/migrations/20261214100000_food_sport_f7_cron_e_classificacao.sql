-- 20261214100000_food_sport_f7_cron_e_classificacao.sql
-- FOOD SPORT F7 — correções pontuais (nada publicado em produção; Loja intocada).
--
-- ITEM 1 — CRON DE INGESTÃO PARADO (o mais grave)
--   Diagnóstico ao vivo: cron.job mostra 'arena-go-ingest-news-2h' active, mas
--   cron.job_run_details não tem run novo desde 11/12 20h (último disparo
--   pg_net id 107, resposta 200) e news_ingestion_runs também para em 11/12.
--   Ou seja: o agendador está configurado e o executor (pg_cron launcher)
--   parou de rodar esse job — estado conhecido do projeto ("Arena Go cron
--   native blocked"): o job 'active' não é garantia de execução.
--   Ação: recriar o job (cron.unschedule + cron.schedule, idempotente, mesmo
--   nome/schedule/comando — mecanismo já usado em 20261205193000), recriar a
--   função de disparo (CREATE OR REPLACE, sem mudança de semântica) e disparar
--   UMA execução imediata de comprovação (a própria função, via PERFORM — o
--   registro em news_ingestion_runs/net._http_response vem da edge, não daqui).
--   Compartilhado com a Arena Go: mesmo job, mesmo endpoint, mesma função —
--   nada da ingestão da Arena Go é quebrado; a edge ingest-news NÃO é alterada
--   em sua lógica de ingestão.
--
-- ITEM 2 — CLASSIFICAÇÃO INCORRETA (correção de DADOS)
--   Artigo 'Glossário bilíngue Libras/Português' (fonte CFN) classificado como
--   category 'Escalação/Convocação' e sport 'Natação' por menção tangencial.
--   Correção: é material educativo sobre glossário Libras/Português, sem
--   modalidade esportiva → category = 'Geral' (fallback legítimo do schema,
--   usado por textos sem pista esportiva), sport = 'Outros' (genérico — a
--   coluna é NOT NULL com CHECK; não existe sport nulo). O artigo permanece
--   publicado. Preserva o conteúdo; só a classificação muda.
--
-- ITEM 3 — CONTENT_TYPE AUSENTE (correção de DADOS)
--   2 dos 3 artigos publicados estavam com content_type vazio. Preencher pelo
--   conteúdo: glossário Libras → 'Educativo/Informativo'; material POF/Vigitel
--   sobre obesidade → 'Notícia'. Só as linhas publicadas e vazias são tocadas.
--
-- F7: ajuste pontual permitido no classificador (mesma causa raiz do item 2):
--   'Escalação/Convocação' agora exige pista REAL de convocação/escalação de
--   equipe — a palavra 'convocação' sozinha (ex.: CFN convocando nutricionistas
--   / 'convocar a sociedade') não classifica mais um texto como escalação.
--   Ajuste em supabase/functions/_shared/editorial-classify.ts (deploy à parte).

-- ---------------------------------------------------------------------------
-- 1) Função de disparo recriada (mesma assinatura/semântica de 20261205193000)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.trigger_arena_news_ingestion()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, net
AS $function$
DECLARE
  v_url text := 'https://xjpzglglpkeggpywqtac.supabase.co/functions/v1/ingest-news';
  v_request bigint;
BEGIN
  -- Chamada assíncrona via pg_net. Sem header Authorization: a edge já trata
  -- chamada sem token como triggered_by='cron' (comportamento existente).
  SELECT net.http_post(
    v_url,
    '{}'::jsonb,
    '{}'::jsonb,
    jsonb_build_object('Content-Type', 'application/json'),
    120000
  ) INTO v_request;

  -- Registro do último disparo bem-sucedido do dispatch (sucesso = requisição
  -- aceita pelo pg_net; o resultado da ingestão fica na telemetria da edge).
  INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
  VALUES (
    'arena_news_cron_last_dispatch',
    NULL,
    to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"'),
    'Último disparo do pg_cron (arena-go-ingest-news-2h) à edge ingest-news.',
    now()
  )
  ON CONFLICT (key) DO UPDATE
  SET value_text = EXCLUDED.value_text,
      updated_at = now();

  -- Dispatch aceito: limpa erro anterior, se houver
  DELETE FROM public.app_configs WHERE key = 'arena_news_cron_last_error';
EXCEPTION WHEN OTHERS THEN
  -- Falha do dispatch (pg_net indisponível, rede etc.): registrar para
  -- diagnóstico. A próxima janela do cron tenta novamente (2h).
  INSERT INTO public.app_configs (key, value_int, value_text, description, updated_at)
  VALUES (
    'arena_news_cron_last_error',
    NULL,
    left(SQLERRM, 500),
    'Erro do último disparo do pg_cron à edge ingest-news (re-tenta na próxima janela).',
    now()
  )
  ON CONFLICT (key) DO UPDATE
  SET value_text = EXCLUDED.value_text,
      updated_at = now();
END;
$function$;

-- ---------------------------------------------------------------------------
-- 2) Job recriado (idempotente: unschedule + schedule, mesmo nome/schedule)
-- ---------------------------------------------------------------------------
DO $do$
BEGIN
  BEGIN
    PERFORM cron.unschedule('arena-go-ingest-news-2h');
  EXCEPTION WHEN OTHERS THEN
    NULL; -- job ainda não existia
  END;

  PERFORM cron.schedule(
    'arena-go-ingest-news-2h',
    '0 */2 * * *',
    $job$SELECT public.trigger_arena_news_ingestion();$job$
  );
END;
$do$;

-- Assert pós-correção: o job tem que existir com o mesmo schedule de 2h
-- (falha a migration se o recriar não tiver funcionado — o pg_cron não pode
--  ficar silenciosamente 'active mas sem executar' de novo).
DO $check$
DECLARE
  v_schedule text;
  v_active boolean;
BEGIN
  SELECT schedule, active INTO v_schedule, v_active
    FROM cron.job WHERE jobname = 'arena-go-ingest-news-2h';
  IF v_schedule IS DISTINCT FROM '0 */2 * * *' OR v_active IS DISTINCT FROM true THEN
    RAISE EXCEPTION 'F7: job arena-go-ingest-news-2h não recriado corretamente (schedule=%, active=%)', v_schedule, v_active;
  END IF;
END;
$check$;

-- ---------------------------------------------------------------------------
-- 3) Execução imediata de comprovação (a edge grava news_ingestion_runs)
-- ---------------------------------------------------------------------------
DO $do$
BEGIN
  PERFORM public.trigger_arena_news_ingestion();
END;
$do$;

-- ---------------------------------------------------------------------------
-- 4) ITEM 2 — reclassificar o artigo do Glossário Libras/Português (CFN)
--    Category coerente com o conteúdo ('Geral') e sport genérico ('Outros').
--    Nenhuma modalidade forçada; artigo permanece publicado.
-- ---------------------------------------------------------------------------
UPDATE public.news_articles
   SET category = 'Geral',
       sport = 'Outros',
       updated_at = now()
 WHERE title ILIKE '%Glossário bilíngue Libras%Português%'
   AND status = 'published';

-- ---------------------------------------------------------------------------
-- 5) ITEM 3 — preencher content_type vazio dos artigos publicados
--    (glossário → Educativo/Informativo; demais publicados vazios → Notícia)
-- ---------------------------------------------------------------------------
UPDATE public.news_articles
   SET content_type = 'Educativo/Informativo',
       updated_at = now()
 WHERE status = 'published'
   AND (content_type IS NULL OR btrim(content_type) = '')
   AND title ILIKE '%Glossário bilíngue Libras%';

UPDATE public.news_articles
   SET content_type = 'Notícia',
       updated_at = now()
 WHERE status = 'published'
   AND (content_type IS NULL OR btrim(content_type) = '');

-- ---------------------------------------------------------------------------
-- 6) Convenção do projeto: reemitir grants (service_role em news_*)
-- ---------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_configs TO service_role;
GRANT SELECT, UPDATE ON public.news_sources TO service_role;

NOTIFY pgrst, 'reload schema';
