-- Arena Go 3.9 (0.0.1459) — parte 1: resumos com HTML cru → ''
UPDATE public.news_articles
SET summary = ''
WHERE summary IS NOT NULL
  AND (
    summary ~* '^[a-z]+[0-9]?[[:space:]]+[a-z-]+[[:space:]]*=[[:space:]]*["'']'
    OR summary ~* '(div|span|img|br|p|a)[[:space:]]+[a-z-]+[[:space:]]*=[[:space:]]*["''][^"'']*["''][[:space:]]*>'
    OR summary ILIKE '%&lt;div%' OR summary ILIKE '%&lt;p %' OR summary ILIKE '%&lt;span%'
    OR summary ILIKE '%<div%' OR summary ILIKE '%<span%' OR summary ILIKE '%<img%'
    OR summary ILIKE '%class="%'
  );
