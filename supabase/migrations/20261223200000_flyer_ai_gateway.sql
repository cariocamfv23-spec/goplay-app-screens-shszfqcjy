-- GOPLAY FLYER AI — ETAPA B: gateway de IA, controle de uso e storage.
--
-- (1) Tabela flyer_ai_requests: registro server-side de cada solicitação
--     de IA do Criar Flyer (por usuário). Escrita feita APENAS pela edge
--     function (service role, bypass de RLS) — usuários autenticados podem
--     apenas LER o próprio histórico de uso. Nenhum conteúdo de imagem é
--     registrado — só tamanho do texto do comando e motivo de rejeição.
-- (2) Chaves de limite em app_configs (já existente e reaproveitada):
--     flyer_ai_enabled (0 = geração de imagens DESATIVADA nesta etapa),
--     flyer_ai_daily_limit_interpret e flyer_ai_daily_limit_generate.
-- (3) Bucket PRIVADO flyer-assets: imagens de referência do Criar Flyer e
--     (futuramente) fundos gerados por IA. Acesso só do dono (pasta por
--     usuário), MIME e tamanho limitados no bucket.

-- ---------- 1. Tabela de registro de uso ----------
create table if not exists public.flyer_ai_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  -- 'interpret' = interpretação de comando (Etapa A, hoje local);
  -- 'generate_background' = fundo por IA (Etapa C, DESATIVADO);
  -- 'edit_image' = edição de imagem gerada (Etapa C, DESATIVADO).
  kind text not null check (kind in ('interpret', 'generate_background', 'edit_image')),
  -- 'registered' | 'rejected' | 'rate_limited' | 'error' | 'disabled'
  status text not null default 'registered' check (status in ('registered', 'rejected', 'rate_limited', 'error', 'disabled')),
  prompt_length integer,
  rejected_reason text,
  created_at timestamptz not null default now()
);

create index if not exists idx_flyer_ai_requests_user_created
  on public.flyer_ai_requests (user_id, created_at desc);
create index if not exists idx_flyer_ai_requests_kind
  on public.flyer_ai_requests (kind, created_at desc);

alter table public.flyer_ai_requests enable row level security;

-- Leitura: somente o próprio histórico de uso (a escrita é server-side only —
-- não existe policy de INSERT/UPDATE/DELETE para authenticated de propósito).
create policy flyer_ai_requests_select_own
  on public.flyer_ai_requests for select
  to authenticated
  using (auth.uid() = user_id);

grant select on public.flyer_ai_requests to authenticated;

-- ---------- 2. Chaves de configuração/limite (app_configs já existe) ----------
insert into public.app_configs (key, value_int, description)
values
  ('flyer_ai_enabled', 0, 'Flyer AI: 1 habilita chamadas reais ao provedor (Etapa C); 0 = gateway só valida/regula, geração desativada'),
  ('flyer_ai_daily_limit_interpret', 60, 'Flyer AI: máximo de solicitações de interpretação por usuário a cada 24h'),
  ('flyer_ai_daily_limit_generate', 0, 'Flyer AI: máximo de gerações de fundo por usuário a cada 24h (0 = desativado)')
on conflict (key) do nothing;

-- ---------- 3. Bucket privado de assets do flyer ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'flyer-assets',
  'flyer-assets',
  false,
  10485760, -- 10 MB
  array['image/png','image/jpeg','image/webp']::text[]
)
on conflict (id) do nothing;

-- Políticas de storage: o dono acessa somente a própria pasta
-- flyer-assets/<uid>/... — sem acesso cruzado entre usuários.
drop policy if exists flyer_assets_select_own on storage.objects;
drop policy if exists flyer_assets_insert_own on storage.objects;
drop policy if exists flyer_assets_update_own on storage.objects;
drop policy if exists flyer_assets_delete_own on storage.objects;

create policy flyer_assets_select_own
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'flyer-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy flyer_assets_insert_own
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'flyer-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy flyer_assets_update_own
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'flyer-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy flyer_assets_delete_own
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'flyer-assets'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
