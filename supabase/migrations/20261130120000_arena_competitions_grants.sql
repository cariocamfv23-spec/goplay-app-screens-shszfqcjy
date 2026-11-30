-- Arena Go 3.7 — correção de grants da tabela arena_competitions.
-- A migration que criou a tabela (e/ou recriou policies) derrubou os GRANTs
-- para anon/authenticated/service_role: sem eles, o SELECT público com RLS
-- "select_public" não é executável pelo app (relation permission denied).
-- Regra do projeto: toda migration que toque tabelas de competição reemite os grants.
-- Nada estrutural além de grants: RLS e dados existentes são preservados.

GRANT SELECT ON TABLE public.arena_competitions TO anon, authenticated, service_role;
GRANT INSERT, UPDATE, DELETE ON TABLE public.arena_competitions TO authenticated, service_role;
