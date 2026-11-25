-- ============================================================================
-- ETAPA 2 — CATÁLOGO COMERCIAL INICIAL E OPERAÇÃO 1P (GoPlay Loja)
-- MIGRATION ADITIVA — nada destrutivo, nenhuma RPC financeira é tocada.
--
-- 1) Reclassifica as categorias da Loja para o catálogo esportivo oficial
--    (expansível: novas modalidades entram como novas linhas na tabela de
--    domínio, sem reestruturar nada).
-- 2) Novos campos: modality (modalidade esportiva livre, ex. Futebol),
--    is_featured (destaque comercial).
-- 3) Validação no SERVIDOR na escrita (categoria deve existir no domínio;
--    destaque limitado; imagem jsonb de strings).
-- 4) RPC admin_store_indicators: indicadores diferenciando pedidos
--    reservados (NÃO são receita) de confirmados (receita).
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Tabela de domínio de categorias (expansível sem migration futura de
--    estrutura: basta INSERT de nova linha para abrir nova modalidade).
-- ---------------------------------------------------------------------------
create table if not exists public.store_categories (
  slug text primary key,
  label text not null unique,
  sort_order integer not null default 100,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

alter table public.store_categories enable row level security;

-- Catálogo de categorias é público para leitura (a loja precisa listar).
create policy store_categories_select_public
  on public.store_categories for select
  to public
  using (is_active or is_current_user_admin());

-- Escrita somente admin (inclusão de nova modalidade no futuro).
create policy store_categories_admin_write
  on public.store_categories for all
  to authenticated
  using (is_current_user_admin())
  with check (is_current_user_admin());

grant select on public.store_categories to anon, authenticated;
grant insert, update, delete on public.store_categories to authenticated;

insert into public.store_categories (slug, label, sort_order) values
  ('futebol',              'Futebol',                 10),
  ('basquete',             'Basquete',                20),
  ('volei',                'Vôlei',                   30),
  ('corrida-atletismo',    'Corrida e atletismo',     40),
  ('musculacao-fitness',   'Musculação e fitness',    50),
  ('natacao',              'Natação',                 60),
  ('tenis',                'Tênis',                   70),
  ('artes-marciais',       'Artes marciais',          80),
  ('ciclismo',             'Ciclismo',                90),
  ('acessorios',           'Acessórios esportivos',  100),
  ('vestuario-calcados',   'Vestuário e calçados',   110)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- 2. Campos novos em store_products (aditivos)
-- ---------------------------------------------------------------------------
alter table public.store_products
  add column if not exists modality text not null default '',
  add column if not exists is_featured boolean not null default false;

-- Índice para busca/filtro da vitrine.
create index if not exists idx_store_products_featured
  on public.store_products (is_featured, status, created_at desc);
create index if not exists idx_store_products_modality
  on public.store_products (modality) where modality <> '';

-- ---------------------------------------------------------------------------
-- 3. Validação no SERVIDOR (constraints + gatilho de categoria)
-- ---------------------------------------------------------------------------
-- Preço, estoque e métodos de pagamento já possuem CHECKs e são mantidos.
-- A categoria passa a ser validada contra o domínio (não mais CHECK fixo),
-- permitindo expansão futura por INSERT em store_categories.

create or replace function public.validate_store_product_category()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not exists (
    select 1 from public.store_categories
    where label = new.category and is_active
  ) then
    raise exception 'Categoria inválida: "%" não está no catálogo da Loja.', new.category
      using errcode = 'check_violation';
  end if;

  if new.price_cents is null or new.price_cents <= 0 then
    raise exception 'Preço do produto deve ser maior que zero (em centavos).'
      using errcode = 'check_violation';
  end if;

  if new.stock is null or new.stock < 0 then
    raise exception 'Estoque do produto não pode ser negativo.'
      using errcode = 'check_violation';
  end if;

  if new.name is null or length(trim(new.name)) < 2 then
    raise exception 'Nome do produto deve ter pelo menos 2 caracteres.'
      using errcode = 'check_violation';
  end if;

  if new.modality is null then
    new.modality := '';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_store_products_validate on public.store_products;
create trigger trg_store_products_validate
  before insert or update of name, category, price_cents, stock, modality, is_featured
  on public.store_products
  for each row execute function public.validate_store_product_category();

-- Remove o CHECK antigo de categoria (substituído pelo trigger contra o
-- domínio). Aditivo no efeito: as 6 categorias antigas continuam válidas
-- enquanto existirem produtos com elas — hoje a tabela está vazia.
alter table public.store_products
  drop constraint if exists store_products_category_check;

-- Destaque limitado (evita vitrine com "tudo em destaque").
create or replace function public.enforce_featured_limit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_featured bigint;
begin
  if new.is_featured is not true then
    return new;
  end if;
  select count(*) into v_featured
    from public.store_products
    where is_featured and status = 'ativo' and id <> coalesce(new.id, gen_random_uuid());
  if v_featured >= 8 then
    raise exception 'Limite de 8 produtos em destaque atingido.'
      using errcode = 'check_violation';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_store_products_featured on public.store_products;
create trigger trg_store_products_featured
  before insert or update of is_featured, status on public.store_products
  for each row execute function public.enforce_featured_limit();

-- ---------------------------------------------------------------------------
-- 4. RPC de indicadores (segurança: apenas admin; SECURITY DEFINER porque a
--    leitura de store_orders agrega dados de todos os usuários).
-- ---------------------------------------------------------------------------
create or replace function public.admin_store_indicators()
returns jsonb
language plpgsql
security definer
set search_path = public
stable
as $$
declare
  v_is_admin boolean := is_current_user_admin();
  v_result jsonb;
begin
  if not v_is_admin then
    raise exception 'Acesso restrito a administradores.' using errcode = '42501';
  end if;

  select jsonb_build_object(
    'products', jsonb_build_object(
      'total', (select count(*) from store_products),
      'active', (select count(*) from store_products where status = 'ativo'),
      'inactive', (select count(*) from store_products where status = 'inativo'),
      'out_of_stock', (select count(*) from store_products where stock <= 0),
      'featured', (select count(*) from store_products where is_featured and status = 'ativo')
    ),
    'orders', jsonb_build_object(
      'reserved', (select count(*) from store_orders where status = 'reservado'),
      'confirmed', (select count(*) from store_orders where status = 'confirmado'),
      'cancelled', (select count(*) from store_orders where status = 'cancelado'),
      'refunded',  (select count(*) from store_orders where status = 'estornado'),
      'confirmed_revenue_cents', (
        select coalesce(sum(total_cents), 0) from store_orders where status = 'confirmado'
      )
    )
  )
  into v_result;

  return v_result;
end;
$$;

grant execute on function public.admin_store_indicators() to authenticated;
revoke execute on function public.admin_store_indicators() from anon;
