-- ============================================================
-- GoPlay — Stories Fase 2.1: Tabela public.story_likes
-- Curtidas reais de Stories com idempotência via UNIQUE (story_id, user_id),
-- integridade referencial com cascade em stories e auth.users,
-- RLS rigorosa respeitando visibilidade/expiração/bloqueios e
-- GRANTs exclusivos para o papel 'authenticated' (sem 'anon').
-- ============================================================

create table if not exists public.story_likes (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint uq_story_user_like unique (story_id, user_id)
);

-- Índices essenciais para consultas de curtidas por story e por usuário
create index if not exists idx_story_likes_story_id on public.story_likes (story_id);
create index if not exists idx_story_likes_user_id on public.story_likes (user_id);
create index if not exists idx_story_likes_created_at on public.story_likes (created_at desc);

-- Ativação do Row Level Security
alter table public.story_likes enable row level security;

-- Revogação total de privilégios para papel anônimo
revoke all on public.story_likes from anon;

-- Concessão estrita de privilégios para o papel authenticated
-- (Sem UPDATE: uma curtida é inserida ou removida, nunca alterada)
grant select, insert, delete on public.story_likes to authenticated;

-- ============================================================
-- POLICIES DE RLS (Row Level Security)
-- ============================================================

-- 1. SELECT: Um usuário autenticado só pode ver curtidas de stories que
--    ele próprio tem permissão para visualizar (não-expirado, não-excluído,
--    e sem bloqueio mútuo com o autor do story).
drop policy if exists story_likes_select_visible on public.story_likes;
create policy story_likes_select_visible on public.story_likes
  for select to authenticated
  using (
    exists (
      select 1
      from public.stories s
      where s.id = story_likes.story_id
        and s.expires_at > now()
        and s.deleted_at is null
        and (
          s.user_id = auth.uid()
          or s.visibility = 'public'
          or (
            s.visibility = 'followers'
            and exists (
              select 1
              from public.user_follows f
              where f.follower_id = auth.uid()
                and f.following_id = s.user_id
            )
          )
        )
        and not exists (
          select 1
          from public.user_blocks b
          where (b.blocker_id = s.user_id and b.blocked_id = auth.uid())
             or (b.blocker_id = auth.uid() and b.blocked_id = s.user_id)
        )
    )
  );

-- 2. INSERT: Apenas o próprio usuário autenticado pode curtir (auth.uid() = user_id),
--    e somente se o story existir, estiver ativo (não expirado e não excluído)
--    e não houver bloqueio entre o usuário e o autor do story.
drop policy if exists story_likes_insert_own on public.story_likes;
create policy story_likes_insert_own on public.story_likes
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1
      from public.stories s
      where s.id = story_likes.story_id
        and s.expires_at > now()
        and s.deleted_at is null
        and not exists (
          select 1
          from public.user_blocks b
          where (b.blocker_id = s.user_id and b.blocked_id = auth.uid())
             or (b.blocker_id = auth.uid() and b.blocked_id = s.user_id)
        )
    )
  );

-- 3. DELETE: Apenas o próprio usuário pode remover sua própria curtida.
drop policy if exists story_likes_delete_own on public.story_likes;
create policy story_likes_delete_own on public.story_likes
  for delete to authenticated
  using (
    user_id = auth.uid()
  );
