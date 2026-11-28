-- Arena Go 3.6.4: a tabela arena_broadcasts tinha grants Dxtm para anon/authenticated
-- mas SEM o grant de SELECT — o PostgREST respondia
-- "permission denied for table arena_broadcasts" na seção "Onde Assistir" da /arena.
-- A policy RLS de leitura pública já existe; falta apenas o GRANT de SELECT.
GRANT SELECT ON public.arena_broadcasts TO anon, authenticated;
