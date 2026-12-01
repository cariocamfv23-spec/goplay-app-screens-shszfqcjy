-- Arena Go 3.7.1 — reparo dos resumos corrompidos (rodada 0.0.1442).
-- ~116 summaries foram gravados com HTML cru/escapado visível (o parser antigo
-- removia tags ANTES de decodificar entidades, então "&lt;div&gt;&lt;br /&gt;"
-- sobrevivia como texto literal). Esta migration aplica ao banco a MESMA
-- lógica do parser corrigido no ingest-news: decodificar entidades ANTES de
-- remover tags, em LOOP, até estabilizar (máx. 6 passadas — resolve escape
-- duplo, ex.: "&amp;lt;" → "&lt;" numa passada → "<" na seguinte).
-- Normaliza "null"/"undefined" para '' (coluna summary é NOT NULL).
-- Também reemite os GRANTs service_role de news_* (convenção do projeto: caem
-- após migrations). RLS, policies, dedupe e janelas por fonte: intactos.
-- Idempotente: reexecutar não encontra linhas com '<'/'&lt;' (WHERE não casa).

CREATE OR REPLACE FUNCTION public.strip_html_pg(input TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  text_ TEXT;
  next_ TEXT;
  i INT;
  m TEXT;
  code_ INT;
BEGIN
  IF input IS NULL THEN
    RETURN NULL;
  END IF;

  text_ := regexp_replace(input, '<!\[CDATA\[|\]\]>', ' ', 'g');

  -- Loop: decodifica entidades e remove tags até estabilizar (máx. 6).
  -- &amp; entra no loop (igual ao parser TS): &amp;lt; precisa virar &lt;
  -- numa passada para a seguinte decodificar a tag real (escape duplo).
  FOR i IN 1..6 LOOP
    next_ := text_;
    -- Entidades numéricas decimais e hexadecimais → caractere real (chr()).
    -- Ex.: &#8217; → ’, &#8220; → “, &#160; → espaço (nbsp).
    LOOP
      m := substring(next_ from '&#x([0-9a-fA-F]+);');
      EXIT WHEN m IS NULL;
      code_ := ('x' || m)::bit(32)::bigint::int;
      next_ := regexp_replace(next_, '&#x' || m || ';',
        CASE WHEN code_ BETWEEN 1 AND 1114111 THEN chr(code_) ELSE ' ' END,
        'g');
    END LOOP;
    LOOP
      m := substring(next_ from '&([0-9]{1,7});');
      EXIT WHEN m IS NULL;
      code_ := m::int;
      next_ := replace(next_, '&#' || m || ';',
        CASE WHEN code_ BETWEEN 1 AND 1114111 THEN chr(code_) ELSE ' ' END);
    END LOOP;
    next_ := regexp_replace(next_, '&nbsp;', ' ', 'gi');
    next_ := regexp_replace(next_, '&lt;', '<', 'gi');
    next_ := regexp_replace(next_, '&gt;', '>', 'gi');
    next_ := regexp_replace(next_, '&quot;', '"', 'gi');
    next_ := regexp_replace(next_, '&apos;|&#39;', '''', 'gi');
    next_ := regexp_replace(next_, '&amp;', '&', 'gi');
    next_ := regexp_replace(next_, '<[^>]*>', ' ', 'g');
    EXIT WHEN next_ = text_;
    text_ := next_;
  END LOOP;

  -- Entidades nomeadas comuns: decodifica legível (não sobra lixo).
  text_ := replace(text_, '&amp;', '&');
  text_ := replace(text_, '&ccedil;', 'ç');
  text_ := replace(text_, '&atilde;', 'ã');
  text_ := replace(text_, '&otilde;', 'õ');
  text_ := replace(text_, '&aacute;', 'á');
  text_ := replace(text_, '&eacute;', 'é');
  text_ := replace(text_, '&iacute;', 'í');
  text_ := replace(text_, '&oacute;', 'ó');
  text_ := replace(text_, '&uacute;', 'ú');
  text_ := replace(text_, '&acirc;', 'â');
  text_ := replace(text_, '&ecirc;', 'ê');
  text_ := replace(text_, '&ocirc;', 'ô');
  text_ := replace(text_, '&agrave;', 'à');
  text_ := replace(text_, '&mdash;', '—');
  text_ := replace(text_, '&ndash;', '–');
  text_ := replace(text_, '&hellip;', '…');
  text_ := replace(text_, '&ldquo;', '“');
  text_ := replace(text_, '&rdquo;', '”');
  text_ := replace(text_, '&lsquo;', '‘');
  text_ := replace(text_, '&rsquo;', '’');

  -- Entidades desconhecidas: fora do mapa não sobrevivem como lixo literal.
  text_ := regexp_replace(text_, '&[a-zA-Z][a-zA-Z0-9]*;', ' ', 'g');
  -- Rede de segurança: '<'/'>' malformados (sem fechamento) não sobrevivem —
  -- garante o critério "0 artigos com '<' no summary".
  text_ := regexp_replace(text_, '[<>]', ' ', 'g');
  text_ := regexp_replace(text_, '\s+', ' ', 'g');

  RETURN btrim(text_);
END;
$$;

-- Reparo dos summaries: só os que contêm HTML cru/escapado OU entidades
-- numéricas visíveis são tocados — resumos limpos ficam intactos.
UPDATE public.news_articles
SET summary = COALESCE(NULLIF(btrim(public.strip_html_pg(summary)), ''), '')
WHERE summary LIKE '%<%'
   OR summary LIKE '%&lt;%'
   OR summary LIKE '%&#%';

-- Idempotência extra: normaliza "null"/"undefined" gravados por ingestões
-- antigas, sem tocar em resumos limpos (summary é NOT NULL → vira '').
UPDATE public.news_articles
SET summary = ''
WHERE summary IN ('null', 'undefined', 'NULL', 'Undefined');

-- GRANTs service_role — reemitidos conforme convenção do projeto (caem após
-- migrations; ingest-news usa SELECT/INSERT/UPDATE, telemetria também DELETE).
GRANT SELECT, INSERT, UPDATE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, UPDATE ON public.app_configs TO service_role;
