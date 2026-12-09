-- 20261212130000_food_sport_f3_1_cfn_fix_relative_links.sql
-- FOOD SPORT F3.1 — correção dos rascunhos CFN já ingeridos com link RELATIVO.
--
-- O feed https://cfn.org.br/feed/ emite <link>/slug/?utm_...</link> (relativo).
-- O ingest-news gravava item.link como veio: source_url/canonical_url relativos
-- ("/29284-2/?utm_source=rss..."). Consequências comprovadas: "Ver fonte
-- original" quebraria na UI (href relativo) e o resolveSocialImage nunca
-- acharia og:image. A edge já foi corrigida (absolutizeLink); esta migration
-- conserta as linhas existentes SEM violar a constraint única dedupe_hash:
--  1) absolutiza source_url/canonical_url contra https://cfn.org.br (fonte CFN)
--  2) remove params utm_* (mesma limpeza do cleanCanonicalUrl da edge)
--  3) recalcula dedupe_hash com a MESMA fórmula da edge: sha256(
--     lower(canonical_url))[1:16] em hex — a branch com link da
--     computeDedupeHash usa canonical_url.toLowerCase() SEM trim.
-- Só toca em artigos da fonte CFN (nunca na Arena Go nem nas outras food).

CREATE OR REPLACE FUNCTION pg_temp.absolutize_cfn(p_url text)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  v_clean text;
BEGIN
  IF p_url IS NULL OR length(trim(p_url)) = 0 THEN
    RETURN p_url;
  END IF;
  IF left(lower(trim(p_url)), 8) IN ('https://', 'http://') THEN
    RETURN p_url;
  END IF;
  v_clean := 'https://cfn.org.br' || trim(p_url);
  -- Mesma limpeza de utm_* do cleanCanonicalUrl da edge
  v_clean := regexp_replace(v_clean, '[?&]utm_(source|medium|campaign|term|content)=[^&]*', '', 'g');
  v_clean := regexp_replace(v_clean, '\?$', '', '');
  RETURN v_clean;
END;
$$;

-- Artigos CFN ainda com link relativo
UPDATE public.news_articles
SET source_url    = pg_temp.absolutize_cfn(source_url),
    canonical_url = pg_temp.absolutize_cfn(canonical_url),
    dedupe_hash   = encode(substring(digest(lower(pg_temp.absolutize_cfn(coalesce(canonical_url, source_url)))::bytea, 'sha256') FROM 1 FOR 16), 'hex')
WHERE source_name LIKE 'CFN —%'
  AND source_url IS NOT NULL
  AND left(trim(source_url), 8) NOT IN ('https://', 'http://')
RETURNING id, source_url, canonical_url, dedupe_hash;
