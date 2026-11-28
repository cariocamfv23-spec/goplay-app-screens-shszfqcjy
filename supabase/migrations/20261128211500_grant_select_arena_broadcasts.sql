-- Arena Go 3.6.4 (BLOCO 2): a tabela public.arena_broadcasts tinha grants Dxtm
-- para anon/authenticated SEM o SELECT (r) — o painel "Onde Assistir" da /arena
-- falhava com "permission denied for table arena_broadcasts". A policy de
-- leitura pública já existia (arena_broadcasts_public_read); faltava o grant.
-- Idempotente: reemitir o grant é seguro e mantém os demais privilégios.
GRANT SELECT ON TABLE public.arena_broadcasts TO anon, authenticated;
