-- Arena Go 3.9.2 (0.0.1475) — pixels pequenos gravados como image_url.
--
-- CAUSA RAIZ (provada por db_query nesta rodada): a ingestão LINFA gravou a
-- URL do Blogger com sufixo de tamanho APÓS "=" no último segmento:
--   .../img/a/AVvX...o0SgXWo=s72-w640-h640-c   →  o "-w640-h640" é a CAIXA do
--   RECORTE (proporção), mas "s72" é a ESCALA: a origem entrega 72×72 de fato
--   (medido por fetch na origem: 72×72, ~3 KB). Ampliado no card 16:9 vira o
--   borrão pixelado do print.
-- O upgrade em runtime (NewsArticleImage.upgradeThumbnailUrl) e o da ingestão
-- (upgradeFeedThumbnail) só cobriam o formato /sNNN-c/ no PATHNAME — o sufixo
-- "=sNNN..." passou reto. A própria origem serve a imagem grande na MESMA URL
-- trocando o sufixo por "=s1600" (comprovado por fetch: 1600×1600).
--
-- Esta migration corrige o DADO gravado (padrão idempotente, seguro a re-run):
-- "=sNNN(-flags)...(-wNNN-hNNN-c)" com escala < 1600 vira "=s1600".
-- Convenção do projeto: reemitir GRANTs service_role ao final.

-- 1) Blogspot clássico: /s72-c/ no PATHNAME (idempotente)
UPDATE public.news_articles
SET image_url = regexp_replace(
      image_url,
      '/s\d{1,4}(-[a-z0-9]+)*/',
      '/s1600/',
      'i'
    ),
    updated_at = now()
WHERE image_url ~ '(googleusercontent|blogspot|ggpht)\.com'
  AND image_url ~* '/s(1?[0-9]{1,3})(-[a-z0-9]+)*/'
  AND ((regexp_match(image_url, '/s(\d{1,4})'))[1])::int < 1600;

-- 2) Google Photos / Blogger novo: sufixo APÓS "=" no fim da URL:
--    ...=s72-w640-h640-c | ...=w400-h300 | ...=s320-c (idempotente)
UPDATE public.news_articles
SET image_url = regexp_replace(
      image_url,
      '=(s|w)\d{1,4}(-[a-z0-9]+)*(-[wh]\d{1,4})*(-c)?$', -- 1º parâmetro de tamanho
      '=s1600',
      'i'
    ),
    updated_at = now()
WHERE image_url ~ '(googleusercontent|blogspot|ggpht)\.com'
  AND image_url ~* '=(s|w)1?[0-9]{1,3}(-[a-z0-9]+)*(-[wh]1?[0-9]{1,3})*(-c)?$'
  AND ((regexp_match(image_url, '=(?:s|w)(\d{1,4})'))[1])::int < 1600;

-- 3) YouTube default.jpg (120×90) → hqdefault.jpg (480×360, sempre existe)
UPDATE public.news_articles
SET image_url = regexp_replace(image_url, '/default\.jpg$', '/hqdefault.jpg', 'i'),
    updated_at = now()
WHERE image_url ~* '/default\.jpg$';

-- Convenção do projeto: grants de service_role caem após migrations — reemitir.
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
