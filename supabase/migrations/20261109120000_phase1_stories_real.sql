-- ============================================================
-- GoPlay — Fase 1: Stories Reais (base de produção)
-- Tabelas: stories (publicação efêmera 24h) + story_views (visualização única)
-- Modelo clonado de posts/user_follows: RLS "authored", somente authenticated
-- (NÃO replica a policy anon de conversations/direct_messages).
-- Autoria IMUTÁVEL: nenhuma policy de UPDATE em stories.
-- ============================================================

create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  media_type text not null check (media_type in ('image', 'video')),
  media_path text not null,
  media_path_thumb text,
  caption text check (caption is null or char_length(caption) <= 300),
  sport text,
  visibility text not null default 'followers' check (visibility in ('public', 'followers')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '24 hours'),
  deleted_at timestamptz
);

create table if not exists public.story_views (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  viewer_id uuid not null references auth.users (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  unique (story_id, viewer_id)
);

create index if not exists idx_stories_user_id on public.stories (user_id);
create index if not exists idx_stories_expires_at on public.stories (expires_at);
create index if not exists idx_story_views_story_id on public.story_views (story_id);
create index if not exists idx_story_views_viewer_id on public.story_views (viewer_id);

alter table public.stories enable row level security;
alter table public.story_views enable row level security;

-- SELECT: apenas não expirados e não excluídos; próprio, público ou seguido-por-mim;
-- bloqueios (user_blocks) respeitados em ambas as direções.
drop policy if exists stories_select_visible on public.stories;
create policy stories_select_visible on public.stories
  for select to authenticated
  using (
    expires_at > now()
    and deleted_at is null
    and (
      user_id = auth.uid()
      or visibility = 'public'
      or (
        visibility = 'followers'
        and exists (
          select 1
          from public.user_follows f
          where f.follower_id = auth.uid()
            and f.following_id = stories.user_id
        )
      )
    )
    and not exists (
      select 1
      from public.user_blocks b
      where (b.blocker_id = stories.user_id and b.blocked_id = auth.uid())
         or (b.blocker_id = auth.uid() and b.blocked_id = stories.user_id)
    )
  );

-- INSERT: somente o próprio autor (auth.uid() = user_id)
drop policy if exists stories_insert_own on public.stories;
create policy stories_insert_own on public.stories
  for insert to authenticated
  with check (
    user_id = auth.uid()
    and expires_at > now()
  );

-- DELETE: autor ou admin autorizado
drop policy if exists stories_delete_own_or_admin on public.stories;
create policy stories_delete_own_or_admin on public.stories
  for delete to authenticated
  using (
    user_id = auth.uid()
    or is_current_user_admin()
  );

-- Sem policy de UPDATE em stories: autoria e conteúdo imutáveis via PostgREST.

-- story_views INSERT: somente a própria visualização (idempotente via UNIQUE)
drop policy if exists story_views_insert_self on public.story_views;
create policy story_views_insert_self on public.story_views
  for insert to authenticated
  with check (
    viewer_id = auth.uid()
    and exists (
      select 1
      from public.stories s
      where s.id = story_views.story_id
    )
  );

-- story_views SELECT: autor do story vê quem visualizou; viewer vê a própria linha
drop policy if exists story_views_select_visible on public.story_views;
create policy story_views_select_visible on public.story_views
  for select to authenticated
  using (
    viewer_id = auth.uid()
    or exists (
      select 1
      from public.stories s
      where s.id = story_views.story_id
        and s.user_id = auth.uid()
    )
  );

-- Sem UPDATE/DELETE em story_views (visualização é um registro permanente).

-- ============================================================
-- STORAGE — bucket PRIVADO "stories" (path {user_id}/{story_id}/{arquivo})
-- ============================================================

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'stories',
  'stories',
  false,
  52428800,
  array[
    'image/jpeg','image/png','image/webp','video/mp4','video/webm'
  ]::text[]
)
on conflict (id) do nothing;

-- Leitura condicionada à autorização do story correspondente ao path
drop policy if exists stories_storage_select on storage.objects;
create policy stories_storage_select on storage.objects
  for select to authenticated
  using (
    bucket_id = 'stories'
    and (
      (storage.foldername(name))[1] = (auth.uid())::text
      or exists (
        select 1
        from public.stories s
        where s.id::text = (storage.foldername(name))[2]
          and s.deleted_at is null
          and s.expires_at > now()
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
      )
    )
  );

-- Upload somente pelo proprietário da pasta
drop policy if exists stories_storage_insert on storage.objects;
create policy stories_storage_insert on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'stories'
    and (storage.foldername(name))[1] = (auth.uid())::text
  );

-- Exclusão: proprietário da pasta ou admin
drop policy if exists stories_storage_delete on storage.objects;
create policy stories_storage_delete on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'stories'
    and (
      (storage.foldername(name))[1] = (auth.uid())::text
      or is_current_user_admin()
    )
  );
