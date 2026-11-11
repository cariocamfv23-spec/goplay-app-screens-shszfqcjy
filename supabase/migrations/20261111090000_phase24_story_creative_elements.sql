-- ============================================================
-- GoPlay Creative Stories — Fase 2.4 — Elementos Criativos
-- Adiciona a coluna JSONB `elements` na tabela public.stories.
--
-- Justificativa: os elementos criativos (texto, figurinha esportiva,
-- emoji) posicionados sobre a mídia precisam ser renderizados
-- IDENTICAMENTE para qualquer usuário que visualizar o Story.
-- Eles não podem depender de estado local do navegador do autor,
-- por isso são persistidos no banco, junto da mídia, em um único
-- documento JSONB (posição/dimensões normalizadas 0..1, rotação,
-- estilos e ordem de camadas).
--
-- Menor privilégio (padrão do projeto, vide 20261110013500):
--   - autoria imutável: NENHUM UPDATE em stories é concedido
--     (elementos são definidos ANTES do INSERT único de publicação);
--   - anon: NENHUM grant;
--   - authenticated: SELECT/INSERT/DELETE (concessões já existentes
--     na migração 20261110013500, reafirmadas aqui por idempotência).
-- ============================================================

alter table public.stories add column if not exists elements jsonb default null;

-- Comentário de documentação (idempotente)
comment on column public.stories.elements is
  'Elementos criativos (texto/figurinha/emoji) em coordenadas normalizadas 0..1, renderizados para todos os visualizadores';

-- Reafirma os grants estritos já estabelecidos para a tabela (idempotente)
revoke all on public.stories from anon;
grant select, insert, delete on public.stories to authenticated;
