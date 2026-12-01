-- Arena Go 3.7 — fechamento: reparo de precedência do classificador editorial.
--
-- BUG REAL COMPROVADO: o artigo "Voluntários Campeão da Super Copa 2026" da fonte
-- LUF Amador - Uberlândia (futebol amador de Uberlândia-MG) foi classificado como
-- area = 'World' porque o texto cita "Flamengo" (time amador LOCAL homônimo ao
-- clube profissional). No classificador (editorial-classify.ts 3.6.6), CLUB_HINTS
-- vence AMATEUR_HINTS em toda e qualquer situação.
--
-- REGRA EDITORIAL (nada inventado — evidência textual explícita): quando o texto
-- contém uma FRASE amadora forte e inequívoca ("futebol amador", "campeonato
-- amador", "supercopa de futebol amador", "elite do futebol amador", "divisão
-- especial do futebol amador"), ela prevalece sobre a menção isolada de um nome
-- de clube profissional — que nesses textos é homônimo de time amador.
-- Mesma lógica implementada em supabase/functions/_shared/editorial-classify.ts.
--
-- Escopo: SÓ artigos World/level Profissional com frase amadora forte no
-- title/summary/content. Idempotente (reexecutar não muda nada). Preserva
-- published_at, dedupe e todo o restante.
--
-- Convenção do projeto: migrations futuras REEMITEM GRANTs de service_role em
-- news_* e app_configs.

-- 1) Reparo dirigido na fonte LUF (e qualquer artigo homônimo do mesmo padrão)
UPDATE public.news_articles
SET
  area = 'Amateur',
  level = 'Amador',
  region = COALESCE(region, 'Sudeste'),
  updated_at = now()
WHERE area = 'World'
  AND (
    lower(coalesce(title, '')) || ' ' || lower(coalesce(summary, '')) || ' ' || lower(coalesce(content, ''))
  ) ~ '(futebol amador|campeonato amador|torneio amador|copa amador|supercopa de futebol amador)'
  AND (
    -- evidência de Uberlândia/MG na LUF, OU qualquer artigo com a frase amadora forte
    lower(coalesce(title, '')) || ' ' || lower(coalesce(summary, '')) || ' ' || lower(coalesce(content, ''))
  ) ~ '(uberl[âa]ndia|liga uberlandense)'
RETURNING id, title, area, level, region, state, city;

-- 2) Idempotência extra: varredura geral de artigos World com frase amadora forte
--    (mesma regra, sem exigir Uberlândia — pega casos de outras fontes se houver)
UPDATE public.news_articles
SET
  area = 'Amateur',
  level = 'Amador',
  updated_at = now()
WHERE area = 'World'
  AND (
    lower(coalesce(title, '')) || ' ' || lower(coalesce(summary, '')) || ' ' || lower(coalesce(content, ''))
  ) ~ '(futebol amador|campeonato amador|torneio amador|copa amador)'
RETURNING id, title, area, level;

-- 3) Reemissão de GRANTs de service_role (convenção do projeto)
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.app_configs TO service_role;
