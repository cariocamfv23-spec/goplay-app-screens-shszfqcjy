-- Arena Go 3.9.1 (0.0.1460) — correção definitiva das entidades numéricas.
-- A função anterior tratava "&#x..." (hex) e "&NNN;" — mas o padrão real era
-- "&#8217;" (decimal COM '#'), que o loop "&([0-9]{1,7});" nunca capturou.
-- Correção: padrão '&#([0-9]{1,7});' (com o '#'). Idempotente e reprocessa
-- qualquer resumo/título/conteúdo que ainda contenha entidades numéricas
-- (decimais ou hex) ou HTML cru em artigos published.
CREATE OR REPLACE FUNCTION public.strip_html_pg(input TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  text_ TEXT;
  next_ TEXT;
  m TEXT;
  code_ INT;
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;

  text_ := input;

  -- Entidades HEX: &#x27; etc.
  LOOP
    m := substring(text_ from '&#x([0-9a-fA-F]+);');
    EXIT WHEN m IS NULL;
    code_ := ('x' || m)::bit(32)::bigint::int;
    text_ := regexp_replace(text_, '&#x' || m || ';',
      CASE WHEN code_ BETWEEN 1 AND 1114111 THEN chr(code_) ELSE ' ' END,
      'g');
  END LOOP;

  -- Entidades DECIMAIS: &#8217; etc. (o '#' é o que faltava antes)
  LOOP
    m := substring(text_ from '&#([0-9]{1,7});');
    EXIT WHEN m IS NULL;
    code_ := m::int;
    text_ := replace(text_, '&#' || m || ';',
      CASE WHEN code_ BETWEEN 1 AND 1114111 THEN chr(code_) ELSE ' ' END);
  END LOOP;

  -- Entidades nomeadas residuais + rede de segurança + colapso de espaços.
  text_ := regexp_replace(text_, '&nbsp;', ' ', 'gi');
  text_ := regexp_replace(text_, '&[a-zA-Z][a-zA-Z0-9]*;', ' ', 'g');
  text_ := regexp_replace(text_, '[<>]', ' ', 'g');
  text_ := regexp_replace(text_, '\s+', ' ', 'g');

  RETURN btrim(text_);
END;
$$;

-- Reprocessa resumos, títulos e conteúdo com qualquer entidade/HTML residual.
-- Idempotente: linhas limpas não são tocadas (WHERE filtra por padrão).
UPDATE public.news_articles
SET summary = COALESCE(NULLIF(btrim(public.strip_html_pg(summary)), ''), summary)
WHERE summary ~ '&(#x[0-9a-fA-F]+|#[0-9]+);|<[a-zA-Z/][^>]*>';

UPDATE public.news_articles
SET title = COALESCE(NULLIF(btrim(public.strip_html_pg(title)), ''), title)
WHERE title ~ '&(#x[0-9a-fA-F]+|#[0-9]+);|<[a-zA-Z/][^>]*>';

UPDATE public.news_articles
SET content = COALESCE(NULLIF(btrim(public.strip_html_pg(content)), ''), content)
WHERE content IS NOT NULL
  AND content ~ '&(#x[0-9a-fA-F]+|#[0-9]+);|<[a-zA-Z/][^>]*>';

GRANT SELECT ON public.news_articles TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_articles TO authenticated, service_role;
GRANT SELECT ON public.news_sources TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_sources TO authenticated, service_role;
GRANT SELECT ON public.news_source_runs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_source_runs TO authenticated, service_role;
GRANT SELECT ON public.news_ingestion_runs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO authenticated, service_role;
GRANT SELECT ON public.app_configs TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON public.app_configs TO authenticated, service_role;
