-- ============================================================
-- GoPlay — Fix: Grants para public.stories e public.story_views
-- Concede permissões SQL estritas ao papel 'authenticated':
--   - stories: SELECT, INSERT, DELETE (autoria imutável: sem UPDATE)
--   - story_views: SELECT, INSERT (visualização permanente: sem UPDATE/DELETE)
-- Papel 'anon': NENHUM grant concedido (acesso anônimo proibido).
-- As políticas RLS existentes continuam ativas e filtram rigorosamente
-- todas as operações de SELECT, INSERT e DELETE.
-- ============================================================

-- Garante que RLS permaneça ativado
alter table public.stories enable row level security;
alter table public.story_views enable row level security;

-- Revoga explicitamente de anon caso haja algum default permissivo
revoke all on public.stories from anon;
revoke all on public.story_views from anon;

-- Concede privilégios necessários e estritos ao authenticated
grant select, insert, delete on public.stories to authenticated;
grant select, insert on public.story_views to authenticated;
