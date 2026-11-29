-- ============================================================================
-- Migration: 20261201130000_seed_amateur_sources.sql
-- Arena Go 3.6.6 — Fontes de esporte amador/escolar REAIS para a aba Amateur
--
-- Aba Amateur estava curta (só 2 notícias de clubes profissionais). Fontes
-- candidatas VALIDADAS antes do cadastro (resposta 200 com itens esportivos):
--   1. CBDE (Confederação Brasileira do Desporto Escolar) — feed WordPress
--      https://www.cbde.org.br/feed/ — JEBs, Gymnasiade, futebol escolar.
--   2. LINFA (Liga Nacional de Futebol Amador) — feed Blogger
--      https://www.linfabrasil.org/feeds/posts/default — futebol amador/várzea.
-- Nenhuma URL inventada; auto_publish = true (padrão das demais fontes ativas;
-- a classificação de área continua passando pelo classificador editorial).
-- ============================================================================

INSERT INTO public.news_sources
  (name, source_type, feed_url, sport_categories, is_active, auto_publish,
   coverage_region, coverage_state, collection_method, approval_status)
VALUES
  (
    'CBDE - Desporto Escolar',
    'rss',
    'https://www.cbde.org.br/feed/',
    ARRAY['Futebol', 'Futsal', 'Basquete', 'Vôlei', 'Atletismo', 'Judô', 'Natação', 'Amador/Várzea', 'Geral']::text[],
    true,
    true,
    'Brasil',
    NULL,
    'rss',
    'approved'
  ),
  (
    'LINFA - Futebol Amador',
    'rss',
    'https://www.linfabrasil.org/feeds/posts/default',
    ARRAY['Futebol', 'Amador/Várzea', 'Geral']::text[],
    true,
    true,
    'Brasil',
    NULL,
    'rss',
    'approved'
  )
ON CONFLICT DO NOTHING;
