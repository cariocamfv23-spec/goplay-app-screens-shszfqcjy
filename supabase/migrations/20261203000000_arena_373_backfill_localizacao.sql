-- Arena Go 3.7.3 — Backfill de LOCALIZAÇÃO (estado/cidade/região) nos artigos.
-- Regra: só preencher quando houver EVIDÊNCIA TEXTUAL no título/resumo/conteúdo.
-- Nada é inferido de fonte ou categoria. Colunas já existentes em news_articles:
-- country/state/city/region (text, nullable). NÃO altera World/Amateur.
-- Convenção do projeto: reemitir GRANTs do service_role nas news_* nesta mesma
-- migration (os grants caem depois de migrations).

-- ---------------------------------------------------------------------------
-- Dicionários de cidades paulistas relevantes (reconhecimento flexível:
-- aceita "S. Bernardo", "S Bernardo", "Sto. André", acentos opcionais etc.)
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.arena_city_alias_normalized() RETURNS text[] AS $$
  SELECT ARRAY[
    'sao paulo','capital','santo andre','sao bernardo do campo','sao bernardo',
    'sao caetano do sul','sao caetano','diadema','osasco','carapicuiba',
    'barueri','itapevi','cotia','taboao da serra','guarulhos','santos',
    'sao vicente','praia grande','cubatao','guaruja','bertioga','itanhaem',
    'mogi das cruzes','suzano','poa','santo andre abc'
  ];
$$ LANGUAGE sql IMMUTABLE;

-- ---------------------------------------------------------------------------
-- Extração de LOCAL a partir de evidência textual.
-- Retorna jsonb {state, city, region} ou NULL quando nada for evidência.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.arena_extract_location(text)
RETURNS jsonb
LANGUAGE plpgsql
IMMUTABLE
AS $$
DECLARE
  blob_ TEXT;
  uf_ TEXT := NULL;
  city_ TEXT := NULL;
  region_ TEXT := NULL;
BEGIN
  IF $1 IS NULL THEN
    RETURN NULL;
  END IF;

  blob_ := lower(
    public.strip_html_pg(
      regexp_replace($1, '([a-zà-ú])([A-ZÀ-Ú])', '\1 \2', 'g')
    )
  );

  -- Cidade: procurar alias conhecido (prefixo de palavra, permite "S. Bernardo")
  IF blob_ ~ '(^|[^a-z0-9])(s[aã]?o paulo|capital)([^a-z0-9]|$)' THEN
    city_ := 'São Paulo';
  ELSIF blob_ ~ '(^|[^a-z0-9])(santo andr[eé]|s\.? ?andr[eé])([^a-z0-9]|$)' THEN
    city_ := 'Santo André';
  ELSIF blob_ ~ '(^|[^a-z0-9])(s[aã]?o bernardo|s\.? ?bernardo)([^a-z0-9]|$)' THEN
    city_ := 'São Bernardo do Campo';
  ELSIF blob_ ~ '(^|[^a-z0-9])(s[aã]?o caetano|s\.? ?caetano)([^a-z0-9]|$)' THEN
    city_ := 'São Caetano do Sul';
  ELSIF blob_ ~ '(^|[^a-z0-9])(osasco)([^a-z0-9]|$)' THEN
    city_ := 'Osasco';
  ELSIF blob_ ~ '(^|[^a-z0-9])(carapicu[ií]ba)([^a-z0-9]|$)' THEN
    city_ := 'Carapicuíba';
  ELSIF blob_ ~ '(^|[^a-z0-9])(barueri)([^a-z0-9]|$)' THEN
    city_ := 'Barueri';
  ELSIF blob_ ~ '(^|[^a-z0-9])(itapevi)([^a-z0-9]|$)' THEN
    city_ := 'Itapevi';
  ELSIF blob_ ~ '(^|[^a-z0-9])(cotia)([^a-z0-9]|$)' THEN
    city_ := 'Cotia';
  ELSIF blob_ ~ '(^|[^a-z0-9])(tabo[aã]o da serra)([^a-z0-9]|$)' THEN
    city_ := 'Taboão da Serra';
  ELSIF blob_ ~ '(^|[^a-z0-9])(santos)([^a-z0-9]|$)' THEN
    city_ := 'Santos';
  ELSIF blob_ ~ '(^|[^a-z0-9])(s[aã]?o vicente)([^a-z0-9]|$)' THEN
    city_ := 'São Vicente';
  ELSIF blob_ ~ '(^|[^a-z0-9])(praia grande)([^a-z0-9]|$)' THEN
    city_ := 'Praia Grande';
  ELSIF blob_ ~ '(^|[^a-z0-9])(guaruj[aá])([^a-z0-9]|$)' THEN
    city_ := 'Guarujá';
  ELSIF blob_ ~ '(^|[^a-z0-9])(mogi das cruzes)([^a-z0-9]|$)' THEN
    city_ := 'Mogi das Cruzes';
  ELSIF blob_ ~ '(^|[^a-z0-9])(guarulhos)([^a-z0-9]|$)' THEN
    city_ := 'Guarulhos';
  END IF;

  -- Região (somente se houver evidência textual da região, ex.: "Zona Leste")
  IF blob_ ~ '(^|[^a-z0-9])zona leste([^a-z0-9]|$)' THEN
    region_ := 'Capital - Zona Leste';
  ELSIF blob_ ~ '(^|[^a-z0-9])zona sul([^a-z0-9]|$)' THEN
    region_ := 'Capital - Zona Sul';
  ELSIF blob_ ~ '(^|[^a-z0-9])zona norte([^a-z0-9]|$)' THEN
    region_ := 'Capital - Zona Norte';
  ELSIF blob_ ~ '(^|[^a-z0-9])zona oeste([^a-z0-9]|$)' THEN
    region_ := 'Capital - Zona Oeste';
  ELSIF blob_ ~ '(^|[^a-z0-9])(abc|abc paulista|regi[aã]o do abc)([^a-z0-9]|$)' THEN
    region_ := 'ABC';
  ELSIF blob_ ~ '(^|[^a-z0-9])(baixada santista|litoral paulista|litoral de s[aã]?o paulo)([^a-z0-9]|$)' THEN
    region_ := 'Baixada Santista';
  ELSIF blob_ ~ '(^|[^a-z0-9])(regi[aã]o metropolitana|grande s[aã]?o paulo)([^a-z0-9]|$)' THEN
    region_ := 'Grande São Paulo';
  END IF;

  -- UF: evidência explícita de "SP" no texto (não de fonte). Se a cidade foi
  -- reconhecida acima, SP é consequência direta (todas as cidades são de SP).
  IF blob_ ~ '(^|[^a-z0-9])(sp|s\.?p\.?)([^a-z0-9]|$)' OR city_ IS NOT NULL THEN
    uf_ := 'SP';
  END IF;

  IF uf_ IS NULL AND city_ IS NULL AND region_ IS NULL THEN
    RETURN NULL;
  END IF;

  RETURN jsonb_build_object('state', uf_, 'city', city_, 'region', region_);
END;
$$;

-- ---------------------------------------------------------------------------
-- Backfill: reprocessa TODOS os artigos publicados. Preenche APENAS o que
-- estava nulo (não sobrescreve o que já veio da ingestão/admin).
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  row_ RECORD;
  loc_ jsonb;
  n_state INT := 0;
  n_city INT := 0;
  n_region INT := 0;
  n_total INT := 0;
BEGIN
  FOR row_ IN
    SELECT id,
           concat_ws(' ', title, summary, content) AS txt
    FROM public.news_articles
    WHERE status = 'published'
      AND (state IS NULL OR state = '' OR city IS NULL OR city = ''
           OR region IS NULL OR region = '')
  LOOP
    loc_ := public.arena_extract_location(row_.txt);
    n_total := n_total + 1;
    IF loc_ IS NULL THEN
      CONTINUE;
    END IF;

    UPDATE public.news_articles SET
      state  = COALESCE(NULLIF(state, ''), loc_->>'state'),
      city   = COALESCE(NULLIF(city, ''),  loc_->>'city'),
      region = COALESCE(NULLIF(region, ''), loc_->>'region')
    WHERE id = row_.id;

    IF loc_->>'state' IS NOT NULL THEN n_state := n_state + 1; END IF;
    IF loc_->>'city' IS NOT NULL THEN n_city := n_city + 1; END IF;
    IF loc_->>'region' IS NOT NULL THEN n_region := n_region + 1; END IF;
  END LOOP;

  RAISE NOTICE 'arena_373 backfill: % linhas avaliadas, uf=%, cidade=%, regiao=%',
    n_total, n_state, n_city, n_region;
END $$;

-- ---------------------------------------------------------------------------
-- GRANTs do service_role nas news_* (convenção do projeto: reemitir sempre)
-- ---------------------------------------------------------------------------
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_articles TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_sources TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_ingestion_runs TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.news_source_runs TO service_role;

-- Índice para a faceta de localização (consulta frequente em /arena)
CREATE INDEX IF NOT EXISTS idx_news_articles_location
  ON public.news_articles (state, city, region)
  WHERE status = 'published';
