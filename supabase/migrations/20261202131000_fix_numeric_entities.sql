-- Arena Go 3.7.1 — passada corretiva da 20261202130000: as entidades numéricas
-- (&#8217; &#8220; &#160;) resistiram porque a função usava `substring(... for 1)`
-- (sintaxe de escape, que não captura grupos). Esta passada usa a forma correta
-- `substring(texto from padrao)` e converte para chr(). Idempotente: só atinge
-- linhas que ainda contêm entidades numéricas; resumos limpos ficam intactos.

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

  LOOP
    m := substring(text_ from '&#x([0-9a-fA-F]+);');
    EXIT WHEN m IS NULL;
    code_ := ('x' || m)::bit(32)::bigint::int;
    text_ := regexp_replace(text_, '&#x' || m || ';',
      CASE WHEN code_ BETWEEN 1 AND 1114111 THEN chr(code_) ELSE ' ' END,
      'g');
  END LOOP;
  LOOP
    m := substring(text_ from '&([0-9]{1,7});');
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

UPDATE public.news_articles
SET summary = COALESCE(NULLIF(btrim(public.strip_html_pg(summary)), ''), '')
WHERE summary ~ '&(#x[0-9a-fA-F]+|[0-9]+);';
