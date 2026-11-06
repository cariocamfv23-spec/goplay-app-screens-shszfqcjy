-- ============================================================================
-- Migration: 20261106121500_seed_real_news_sources.sql
-- ETAPA 3.5-B — Cadastrar fontes RSS esportivas reais brasileiras
--
-- Fontes reais testadas e funcionais:
-- 1. Agência Brasil Esportes (EBC) - feed oficial governamental/público (auto_publish: true)
-- 2. Gazeta Esportiva - Santos FC e Geral (auto_publish: true)
-- 3. Folha de S.Paulo - Esporte (auto_publish: true)
-- 4. UOL Esporte (auto_publish: true)
-- 5. ESPN Brasil (feed geral TOP - configurada com auto_publish: false para comprovar rascunho de fonte pendente)
-- ============================================================================

INSERT INTO public.news_sources (name, source_type, feed_url, sport_categories, is_active, auto_publish)
VALUES
  (
    'Agência Brasil Esportes',
    'rss',
    'https://agenciabrasil.ebc.com.br/rss/esportes/feed.xml',
    ARRAY['Futebol', 'Vôlei', 'Basquete', 'Paralímpico', 'Atletismo', 'Geral']::text[],
    true,
    true
  ),
  (
    'Gazeta Esportiva',
    'rss',
    'https://www.gazetaesportiva.com/times/santos/feed/',
    ARRAY['Futebol', 'Amador/Várzea', 'Geral']::text[],
    true,
    true
  ),
  (
    'Folha de S.Paulo Esporte',
    'rss',
    'https://feeds.folha.uol.com.br/esporte/rss091.xml',
    ARRAY['Futebol', 'Tênis', 'Automobilismo', 'Geral']::text[],
    true,
    true
  ),
  (
    'UOL Esporte',
    'rss',
    'https://rss.uol.com.br/feed/esporte.xml',
    ARRAY['Futebol', 'MMA', 'Basquete', 'Vôlei', 'Surfe', 'Geral']::text[],
    true,
    true
  ),
  (
    'ESPN Brasil',
    'rss',
    'https://www.espn.com.br/rss/news',
    ARRAY['Futebol', 'Basquete', 'Tênis', 'eSports', 'Geral']::text[],
    true,
    false -- Fonte configurada inicialmente como auto_publish = false para comprovar FASE 4 (notícias ficam como draft)
  )
ON CONFLICT DO NOTHING;
