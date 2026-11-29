-- Arena Go 3.6.1 — Janela inteligente de ingestão POR FONTE.
-- CBDE (desporto escolar/WordPress) e LINFA (futebol amador/Blogger) parseiam
-- sem erro mas tinham 0 artigos: a janela GLOBAL de 7 dias (app_configs.
-- news_ingestion_max_age_days) descartava itens antigos (CBDE 19/11,
-- LINFA 20/08). Fontes comunitárias/escolares publicam com pouca frequência —
-- a janela passa a ser configurável por fonte, com default 7 dias para NÃO
-- alterar o comportamento das fontes profissionais.

ALTER TABLE public.news_sources
  ADD COLUMN IF NOT EXISTS max_age_days integer NOT NULL DEFAULT 7;

-- Fontes amadoras/comunitárias/escolares com janela alargada (escolhida pelo
-- menor valor que cobre as publicações reais: CBDE 19/11 => 90 dias;
-- LINFA 20/08 => 180 dias). Atualização de DADOS, não de código.

UPDATE public.news_sources
SET max_age_days = 90
WHERE name = 'CBDE - Desporto Escolar';

UPDATE public.news_sources
SET max_age_days = 180
WHERE name = 'LINFA - Futebol Amador';

COMMENT ON COLUMN public.news_sources.max_age_days IS
  'Janela de idade (dias) para aceitar itens do feed desta fonte. Default 7; fontes amadoras/escolares podem usar 90-180.';
