-- 20261212120000_food_sport_f3_1_cfn_source.sql
-- FOOD SPORT F3.1 — Expansão de fontes especializadas de nutrição.
-- Cadastra a fonte CFN (Conselho Federal de Nutrição), testada manualmente nesta
-- rodada: https://cfn.org.br/feed/ devolve RSS WordPress real com itens
-- essencialmente de nutrição (resoluções, Guia Alimentar, dados POF/Vigitel).
-- TUDO ADITIVO: um registro em news_sources (idempotente via feed_url), nada
-- destrutivo, nenhuma fonte da Arena Go ou da F3 tocada.
-- Fontes avaliadas e NÃO cadastradas nesta rodada (teste direto da URL real):
--  - Embrapa (https://www.embrapa.br/noticias-rss): devolve PÁGINA HTML de
--    leitor RSS, não XML; variante com categoryId=1730394 e /-/rss/1730394
--    também não devolveram feed parseável → rejeitada.
--  - SciELO Revista de Nutrição (https://www.scielo.br/j/rn/feed/): 404 →
--    rejeitada. (A variante /journal/rn/feed/ devolveu XML ATOM real, mas
--    ficou fora do critério combinado para esta rodada — ver relatório.)

INSERT INTO public.news_sources
  (name, source_type, feed_url, sport_categories, is_active, auto_publish,
   collection_method, approval_status, update_frequency_hours, max_age_days,
   coverage_region)
SELECT 'CFN — Conselho Federal de Nutrição',
       'rss',
       'https://cfn.org.br/feed/',
       '{}'::text[],
       true,
       false,
       'rss',
       'approved',
       6,
       90,
       'Brasil'
 WHERE NOT EXISTS (
   SELECT 1 FROM public.news_sources s WHERE s.feed_url = 'https://cfn.org.br/feed/'
 );

-- Convenção do projeto: reemitir grants de service_role em news_* ao fim da
-- migration (grants já caíram após migrations anteriores).
GRANT SELECT, UPDATE ON public.news_sources TO service_role;
