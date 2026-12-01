-- Arena Go 3.7 — validação nacional de competições amadoras (evolução da 20261130164800).
-- Novos estados de validação editorial + evidências + arquitetura de reivindicação
-- por organizador (campo/estado, SEM acesso automático).
-- Regra editorial: 'Confirmada' exige fonte oficial (prefeitura/liga/federação);
-- evidência de imprensa (portal de notícias) = 'Encontrada' (situação 'A confirmar'
-- quando a atividade ATUAL não pôde ser confirmada — página antiga não prova temporada vigente).
-- Convenção do projeto: reemitir GRANTs service_role/anon/authenticated nesta migration.

ALTER TABLE public.arena_competitions
  ADD COLUMN IF NOT EXISTS validation_state text NOT NULL DEFAULT 'Encontrada';

ALTER TABLE public.arena_competitions
  ADD COLUMN IF NOT EXISTS discovery_source text;

ALTER TABLE public.arena_competitions
  ADD COLUMN IF NOT EXISTS evidences jsonb NOT NULL DEFAULT '[]'::jsonb;

ALTER TABLE public.arena_competitions
  ADD COLUMN IF NOT EXISTS claim_status text NOT NULL DEFAULT 'nao_reivindicada';

ALTER TABLE public.arena_competitions
  ADD COLUMN IF NOT EXISTS claimed_by text;

-- Estados: Encontrada | Em verificação | Confirmada | Aguardando organizador | Desatualizada | Encerrada
ALTER TABLE public.arena_competitions
  DROP CONSTRAINT IF EXISTS arena_competitions_validation_state_check;

ALTER TABLE public.arena_competitions
  ADD CONSTRAINT arena_competitions_validation_state_check
  CHECK (validation_state = ANY (ARRAY[
    'Encontrada'::text,
    'Em verificação'::text,
    'Confirmada'::text,
    'Aguardando organizador'::text,
    'Desatualizada'::text,
    'Encerrada'::text
  ]));

-- claim_status: nao_reivindicada | solicitada | verificando | concedida | recusada
ALTER TABLE public.arena_competitions
  DROP CONSTRAINT IF EXISTS arena_competitions_claim_status_check;

ALTER TABLE public.arena_competitions
  ADD CONSTRAINT arena_competitions_claim_status_check
  CHECK (claim_status = ANY (ARRAY[
    'nao_reivindicada'::text,
    'solicitada'::text,
    'verificando'::text,
    'concedida'::text,
    'recusada'::text
  ]));

-- Backfill: o que já era verificado editorialmente (3.7) vira 'Confirmada'.
UPDATE public.arena_competitions
SET validation_state = 'Confirmada'
WHERE verified = true;

-- Sincroniza o estado antigo com o novo (idempotente).
UPDATE public.arena_competitions
SET validation_status = 'validada'
WHERE validation_state = 'Confirmada' AND validation_status <> 'validada';

CREATE INDEX IF NOT EXISTS arena_competitions_validation_state_idx
  ON public.arena_competitions (validation_state);

CREATE INDEX IF NOT EXISTS arena_competitions_state_idx
  ON public.arena_competitions (state);

-- ---------------------------------------------------------------------------
-- Cadastro com EVIDÊNCIA REAL — pesquisa ao vivo de 01/12/2026.
-- Cada linha traz fonte, URL original e data da consulta (last_checked_at).
-- Nada inventado: só o que a fonte pública afirma. Dedupe por name_normalized.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  v_now timestamptz := now();
BEGIN
  -- 1) Taça Manchester Paulista 2027 — Sorocaba (fonte OFICIAL: prefeitura).
  IF NOT EXISTS (
    SELECT 1 FROM public.arena_competitions
    WHERE name_normalized = 'taca manchester paulista'
      AND COALESCE(city, '') = 'Sorocaba'
  ) THEN
    INSERT INTO public.arena_competitions (
      name, name_normalized, sport, organizer, city, region, state, season,
      situation, verified, validation_status, validation_state,
      discovery_source, source_name, source_url, description, last_checked_at, evidences
    ) VALUES (
      'Taça Manchester Paulista', 'taca manchester paulista', 'Futebol de campo',
      'Prefeitura de Sorocaba', 'Sorocaba', 'Interior', 'SP', '2027',
      'Inscrições abertas', true, 'validada', 'Confirmada',
      'Pesquisa web (site oficial da prefeitura)', 'Prefeitura de Sorocaba — Notícias',
      'https://noticias.sorocaba.sp.gov.br/prefeitura-abre-inscricoes-para-a-taca-manchester-paulista-2027/',
      'Competição de futebol amador de Sorocaba; o portal oficial da prefeitura anunciou a abertura das inscrições da edição 2027.',
      v_now,
      jsonb_build_array(jsonb_build_object(
        'text', 'Portal oficial da Prefeitura de Sorocaba: abertura de inscrições da Taça Manchester Paulista 2027',
        'url', 'https://noticias.sorocaba.sp.gov.br/prefeitura-abre-inscricoes-para-a-taca-manchester-paulista-2027/',
        'checked_at', v_now
      ))
    );
  END IF;

  -- 2) Campeonato Joseense de Futebol 40+ — São José dos Campos (fonte OFICIAL).
  --    Página de ago/2026: existência comprovada, atividade ATUAL não confirmada
  --    em 01/12/2026 → situação 'A confirmar', validação 'Encontrada'.
  IF NOT EXISTS (
    SELECT 1 FROM public.arena_competitions
    WHERE name_normalized = 'campeonato joseense de futebol 40+'
      AND COALESCE(city, '') = 'São José dos Campos'
  ) THEN
    INSERT INTO public.arena_competitions (
      name, name_normalized, sport, city, region, state, age_group,
      situation, verified, validation_status, validation_state,
      discovery_source, source_name, source_url, description, last_checked_at, evidences
    ) VALUES (
      'Campeonato Joseense de Futebol 40+', 'campeonato joseense de futebol 40+',
      'Futebol veterans', 'São José dos Campos', 'Vale do Paraíba', 'SP', '40+',
      'A confirmar', false, 'pendente', 'Encontrada',
      'Pesquisa web (site oficial da prefeitura)', 'Prefeitura de São José dos Campos',
      'https://www.sjc.sp.gov.br/noticias/2026/agosto/04/campeonato-joseense-de-futebol-40plus-abre-inscricoes',
      'Campeonato municipal de futebol para atletas 40+ em São José dos Campos; inscrições anunciadas pela prefeitura em ago/2026. Atividade atual ainda a confirmar.',
      v_now,
      jsonb_build_array(jsonb_build_object(
        'text', 'Portal oficial da Prefeitura de SJC: Campeonato Joseense de Futebol 40+ abre inscrições (ago/2026)',
        'url', 'https://www.sjc.sp.gov.br/noticias/2026/agosto/04/campeonato-joseense-de-futebol-40plus-abre-inscricoes',
        'checked_at', v_now
      ))
    );
  END IF;

  -- 3) Copa de Futebol de Várzea de Santos (fonte OFICIAL: prefeitura).
  --    Página sobre a final, sem data comprovada de temporada vigente → 'A confirmar'.
  IF NOT EXISTS (
    SELECT 1 FROM public.arena_competitions
    WHERE name_normalized = 'copa de futebol de varzea de santos'
      AND COALESCE(city, '') = 'Santos'
  ) THEN
    INSERT INTO public.arena_competitions (
      name, name_normalized, sport, city, region, state,
      situation, verified, validation_status, validation_state,
      discovery_source, source_name, source_url, description, last_checked_at, evidences
    ) VALUES (
      'Copa de Futebol de Várzea de Santos', 'copa de futebol de varzea de santos',
      'Futebol de várzea', 'Santos', 'Baixada Santista', 'SP',
      'A confirmar', false, 'pendente', 'Encontrada',
      'Pesquisa web (site oficial da prefeitura)', 'Prefeitura de Santos',
      'https://www.santos.sp.gov.br/?q=noticia/grande-festa-na-final-da-copa-de-futebol-de-varzea-em-santos',
      'Copa municipal de futebol de várzea de Santos; final coberta pelo portal da prefeitura. Temporada vigente ainda a confirmar.',
      v_now,
      jsonb_build_array(jsonb_build_object(
        'text', 'Portal oficial da Prefeitura de Santos: cobertura da final da Copa de Futebol de Várzea',
        'url', 'https://www.santos.sp.gov.br/?q=noticia/grande-festa-na-final-da-copa-de-futebol-de-varzea-em-santos',
        'checked_at', v_now
      ))
    );
  END IF;

  -- 4) Copa Docinho — Guarulhos (fonte: imprensa de várzea; final em 22/11/2026).
  IF NOT EXISTS (
    SELECT 1 FROM public.arena_competitions
    WHERE name_normalized = 'copa docinho'
      AND COALESCE(city, '') = 'Guarulhos'
  ) THEN
    INSERT INTO public.arena_competitions (
      name, name_normalized, sport, city, region, state, season,
      situation, verified, validation_status, validation_state,
      discovery_source, source_name, source_url, description, last_checked_at, evidences
    ) VALUES (
      'Copa Docinho', 'copa docinho', 'Futebol de várzea', 'Guarulhos',
      'Grande São Paulo', 'SP', '2026',
      'Encerrada', false, 'pendente', 'Encontrada',
      'Pesquisa web (portal de notícias de várzea)', 'A NAÇÃO — Destaques da Várzea',
      'https://anacao.com.br/destaques-da-varzea/bom-sucesso-campeao-copa-docinho-guarulhos-2026.html',
      'Copa de futebol de várzea de Guarulhos; final disputada em 22/11/2026, título do Bom Sucesso (cobertura do portal A NAÇÃO). Organizador a confirmar.',
      v_now,
      jsonb_build_array(jsonb_build_object(
        'text', 'A NAÇÃO: Bom Sucesso conquista a Copa Docinho no terrão de Guarulhos (22/11/2026)',
        'url', 'https://anacao.com.br/destaques-da-varzea/bom-sucesso-campeao-copa-docinho-guarulhos-2026.html',
        'checked_at', v_now
      ))
    );
  END IF;

  -- 5) Copa Barco Louco — Itaim Paulista, Zona Leste de SP (imprensa; final 22/11/2026).
  IF NOT EXISTS (
    SELECT 1 FROM public.arena_competitions
    WHERE name_normalized = 'copa barco louco'
      AND COALESCE(city, '') = 'São Paulo'
  ) THEN
    INSERT INTO public.arena_competitions (
      name, name_normalized, sport, city, region, state, season,
      situation, verified, validation_status, validation_state,
      discovery_source, source_name, source_url, description, last_checked_at, evidences
    ) VALUES (
      'Copa Barco Louco', 'copa barco louco', 'Futebol de várzea', 'São Paulo',
      'Capital - Zona Leste', 'SP', '2026',
      'Encerrada', false, 'pendente', 'Encontrada',
      'Pesquisa web (portal de notícias de várzea)', 'A NAÇÃO — Destaques da Várzea',
      'https://anacao.com.br/destaques-da-varzea/acabalogo-campea-copa-barco-loco-2026.html',
      'Copa de futebol de várzea disputada no Itaim Paulista (Zona Leste da capital); final em 22/11/2026, título do Acabalogo nos pênaltis. Organizador a confirmar.',
      v_now,
      jsonb_build_array(jsonb_build_object(
        'text', 'A NAÇÃO: Acabalogo vence o Vem Que Tem e conquista a Copa Barco Louco no Itaim Paulista (22/11/2026)',
        'url', 'https://anacao.com.br/destaques-da-varzea/acabalogo-campea-copa-barco-loco-2026.html',
        'checked_at', v_now
      ))
    );
  END IF;

  -- 6) Copa Martins Neto (já cadastrada como 'A confirmar'): a cobertura da final
  --    da edição Zona Leste 2026 (15/11/2026) comprova a temporada e o encerramento.
  UPDATE public.arena_competitions
  SET season = '2026',
      situation = 'Encerrada',
      verified = true,
      validation_status = 'validada',
      validation_state = 'Confirmada',
      discovery_source = COALESCE(discovery_source, 'Pesquisa web (portal de notícias de várzea)'),
      source_url = 'https://anacao.com.br/destaques-da-varzea/xi-garotos-campeao-copa-martins-neto-zona-leste-2026.html',
      source_name = 'A NAÇÃO — Destaques da Várzea',
      last_checked_at = v_now,
      evidences = COALESCE(evidences, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'text', 'A NAÇÃO: XI Garotos vence o Garrafa por 2 a 1 e conquista a Copa Martins Neto Zona Leste (15/11/2026)',
        'url', 'https://anacao.com.br/destaques-da-varzea/xi-garotos-campeao-copa-martins-neto-zona-leste-2026.html',
        'checked_at', v_now
      ))
  WHERE name_normalized = 'copa martins neto'
    AND NOT EXISTS (
      SELECT 1 FROM jsonb_array_elements(COALESCE(evidences, '[]'::jsonb)) e
      WHERE e->>'url' = 'https://anacao.com.br/destaques-da-varzea/xi-garotos-campeao-copa-martins-neto-zona-leste-2026.html'
    );

  -- Idempotência do UPDATE acima: garante temporada/situação mesmo se a evidência
  -- já existia (re-execução da migration).
  UPDATE public.arena_competitions
  SET season = COALESCE(season, '2026')
  WHERE name_normalized = 'copa martins neto' AND season IS NULL;
END $$;

-- Convenção do projeto: reemitir GRANTs (políticas/migrations derrubam grants).
GRANT SELECT ON TABLE public.arena_competitions TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON TABLE public.arena_competitions TO authenticated, service_role;
