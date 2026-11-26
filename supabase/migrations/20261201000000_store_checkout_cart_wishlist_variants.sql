-- ============================================================
-- ETAPA 3 — LOJA GOPLAY: EXPERIÊNCIA COMPLETA DE COMPRA
-- Migration 100% ADITIVA. Nada aqui toca RPCs financeiras
-- (purchase_store_product, create_reserved_store_order,
-- confirm_store_external_payment, estornos), ledger, carteira,
-- estoque consolidado, RLS existente ou indicadores.
-- ============================================================

-- ---------- 1. Grupo da sessão de checkout (identificador apenas
-- informativo: NÃO agrupa financeiramente — cada pedido segue 1 item) ----------
alter table public.store_orders
  add column if not exists checkout_group_id uuid;

create index if not exists idx_store_orders_checkout_group
  on public.store_orders (user_id, checkout_group_id);

-- ---------- 2. Variações de produto (tamanho/cor, estoque individual) ----------
create table if not exists public.store_product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.store_products (id) on delete cascade,
  size text not null default '',
  color text not null default '',
  price_delta_cents integer not null default 0
    check (price_delta_cents >= 0),
  stock integer not null default 0
    check (stock >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_product_variants_unique unique (product_id, size, color)
);

create index if not exists idx_store_product_variants_product
  on public.store_product_variants (product_id);

alter table public.store_product_variants enable row level security;

create policy "Variants: leitura pública do catálogo"
  on public.store_product_variants for select
  using (true);

create policy "Variants: escrita apenas admin"
  on public.store_product_variants for all
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

-- ---------- 3. Carrinho persistente por usuário ----------
create table if not exists public.store_cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.store_products (id) on delete cascade,
  variant_id uuid references public.store_product_variants (id) on delete set null,
  quantity integer not null default 1
    check (quantity >= 1 and quantity <= 99),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint store_cart_items_unique unique (user_id, product_id, variant_id)
);

create index if not exists idx_store_cart_items_user
  on public.store_cart_items (user_id);

alter table public.store_cart_items enable row level security;

create policy "Cart: usuário vê e edita somente o próprio carrinho"
  on public.store_cart_items for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- 4. Favoritos / lista de desejos por usuário ----------
create table if not exists public.store_favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  product_id uuid not null references public.store_products (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint store_favorites_unique unique (user_id, product_id)
);

create index if not exists idx_store_favorites_user
  on public.store_favorites (user_id);

alter table public.store_favorites enable row level security;

create policy "Favorites: usuário vê e edita somente seus favoritos"
  on public.store_favorites for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- 5. Idempotência POR ITEM do checkout multi-pedidos ----------
-- Cada item do carrinho gera um pedido individual; a chave única impede
-- pedido duplicado quando o checkout é reenviado (mesmo grupo + mesmo item).
-- Escopo = sessão de compra (não toca nas idempotency_keys das RPCs 1P).
create table if not exists public.store_order_idempotency (
  user_id uuid not null references auth.users (id) on delete cascade,
  idempotency_key text not null,
  order_id uuid not null references public.store_orders (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, idempotency_key)
);

alter table public.store_order_idempotency enable row level security;

create policy "Idempotency: somente o próprio usuário lê/escreve"
  on public.store_order_idempotency for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ---------- 6. updated_at automático nas variações ----------
create or replace function public.store_product_variants_touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_store_product_variants_touch on public.store_product_variants;
create trigger trg_store_product_variants_touch
  before update on public.store_product_variants
  for each row execute function public.store_product_variants_touch_updated_at();
