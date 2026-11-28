-- Arena Go 3.5-C: áreas editoriais (World/Amateur) + taxonomia universal de categorias
-- Incremental e reversível: apenas novas colunas com default e uma tabela nova. Nada existente é reescrito.

-- 1) Colunas de classificação editorial em news_articles (defaults conservadores = "A classificar")
alter table public.news_articles
  add column if not exists area text not null default 'A classificar',
  add column if not exists age_category text not null default 'A classificar',
  add column if not exists gender text not null default 'Não informado',
  add column if not exists level text not null default 'A classificar',
  add column if not exists division text,
  add column if not exists country text,
  add column if not exists state text,
  add column if not exists city text,
  add column if not exists region text,
  add column if not exists competition text,
  add column if not exists team_name text,
  add column if not exists content_type text;

create index if not exists idx_news_articles_area on public.news_articles (area);
create index if not exists idx_news_articles_gender on public.news_articles (gender);
create index if not exists idx_news_articles_age_category on public.news_articles (age_category);
create index if not exists idx_news_articles_level on public.news_articles (level);
create index if not exists idx_news_articles_country on public.news_articles (country);

-- 2) Taxonomia de categorias gerida no banco (NUNCA lista fixa no código)
create table if not exists public.arena_categories (
  id uuid primary key default gen_random_uuid(),
  dimension text not null,
  value text not null,
  label text not null,
  description text,
  sport_slug text,
  applies_to_area text,
  classification_source text not null default 'manual',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists uq_arena_categories_dim_value_sport
  on public.arena_categories (dimension, coalesce(sport_slug, ''), value);

alter table public.arena_categories enable row level security;

create policy "arena_categories_public_select"
  on public.arena_categories for select
  using (true);

create policy "arena_categories_admin_insert"
  on public.arena_categories for insert
  to authenticated
  with check (is_current_user_admin() = true);

create policy "arena_categories_admin_update"
  on public.arena_categories for update
  to authenticated
  using (is_current_user_admin() = true)
  with check (is_current_user_admin() = true);

create policy "arena_categories_admin_delete"
  on public.arena_categories for delete
  to authenticated
  using (is_current_user_admin() = true);

grant select on public.arena_categories to anon, authenticated;

-- 3) Seed da taxonomia inicial (editável pelo admin; novas linhas = novas categorias, sem rebuild)
insert into public.arena_categories (dimension, value, label, sport_slug, applies_to_area, classification_source, sort_order)
values
  ('gender', 'Masculino', 'Masculino', null, 'both', 'manual', 1),
  ('gender', 'Feminino', 'Feminino', null, 'both', 'manual', 2),
  ('gender', 'Misto', 'Misto', null, 'both', 'manual', 3),
  ('gender', 'Aberto/Livre', 'Aberto/Livre', null, 'both', 'manual', 4),
  ('level', 'Profissional', 'Profissional', null, 'World', 'manual', 1),
  ('level', 'Semiprofissional', 'Semiprofissional', null, 'both', 'manual', 2),
  ('level', 'Amador', 'Amador', null, 'Amateur', 'manual', 3),
  ('level', 'Recreativo', 'Recreativo', null, 'Amateur', 'manual', 4),
  ('level', 'Comunitário', 'Comunitário', null, 'Amateur', 'manual', 5),
  ('level', 'Escolar', 'Escolar', null, 'Amateur', 'manual', 6),
  ('level', 'Universitário', 'Universitário', null, 'Amateur', 'manual', 7),
  ('level', 'Base', 'Base', null, 'both', 'manual', 8),
  ('level', 'Desenvolvimento', 'Desenvolvimento', null, 'both', 'manual', 9),
  ('level', 'Independente', 'Independente', null, 'Amateur', 'manual', 10),
  ('age', 'Sub-7', 'Sub-7', null, 'both', 'manual', 1),
  ('age', 'Sub-9', 'Sub-9', null, 'both', 'manual', 2),
  ('age', 'Sub-11', 'Sub-11', null, 'both', 'manual', 3),
  ('age', 'Sub-13', 'Sub-13', null, 'both', 'manual', 4),
  ('age', 'Sub-15', 'Sub-15', null, 'both', 'manual', 5),
  ('age', 'Sub-17', 'Sub-17', null, 'both', 'manual', 6),
  ('age', 'Sub-20', 'Sub-20', null, 'both', 'manual', 7),
  ('age', 'Sub-23', 'Sub-23', null, 'both', 'manual', 8),
  ('age', 'Adulto', 'Adulto', null, 'both', 'manual', 9),
  ('age', 'Sênior', 'Sênior', null, 'both', 'manual', 10),
  ('age', 'Veterano', 'Veterano', null, 'Amateur', 'manual', 11),
  ('age', 'Master', 'Master', null, 'both', 'manual', 12),
  ('age', '30+', '30+', null, 'both', 'manual', 13),
  ('age', '40+', '40+', null, 'both', 'manual', 14),
  ('age', '50+', '50+', null, 'both', 'manual', 15),
  ('age', '60+', '60+', null, 'both', 'manual', 16),
  ('age', '70+', '70+', null, 'both', 'manual', 17),
  ('division', 'Série A', 'Série A', null, 'both', 'manual', 1),
  ('division', 'Série B', 'Série B', null, 'both', 'manual', 2),
  ('division', 'Série C', 'Série C', null, 'both', 'manual', 3),
  ('division', 'Série D', 'Série D', null, 'both', 'manual', 4),
  ('division', 'Elite', 'Elite', null, 'both', 'manual', 5),
  ('division', 'Ouro', 'Ouro', null, 'both', 'manual', 6),
  ('division', 'Prata', 'Prata', null, 'both', 'manual', 7),
  ('division', 'Bronze', 'Bronze', null, 'both', 'manual', 8),
  ('weight_graduation', 'Peso Galo', 'Peso Galo', null, 'both', 'manual', 1),
  ('weight_graduation', 'Peso Pena', 'Peso Pena', null, 'both', 'manual', 2),
  ('weight_graduation', 'Peso Leve', 'Peso Leve', null, 'both', 'manual', 3),
  ('weight_graduation', 'Peso Médio', 'Peso Médio', null, 'both', 'manual', 4),
  ('weight_graduation', 'Peso Meio-Pesado', 'Peso Meio-Pesado', null, 'both', 'manual', 5),
  ('weight_graduation', 'Peso Pesado', 'Peso Pesado', null, 'both', 'manual', 6),
  ('weight_graduation', 'Faixa Branca', 'Faixa Branca', null, 'both', 'manual', 7),
  ('weight_graduation', 'Faixa Azul', 'Faixa Azul', null, 'both', 'manual', 8),
  ('weight_graduation', 'Faixa Roxa', 'Faixa Roxa', null, 'both', 'manual', 9),
  ('weight_graduation', 'Faixa Marrom', 'Faixa Marrom', null, 'both', 'manual', 10),
  ('weight_graduation', 'Faixa Preta', 'Faixa Preta', null, 'both', 'manual', 11),
  ('weight_graduation', 'Classificação Funcional', 'Classificação Funcional (Paralímpico)', null, 'both', 'manual', 12),
  ('other', 'Outras modalidades', 'Outras modalidades', null, 'both', 'manual', 1)
on conflict do nothing;

-- 4) Fonte internacional real para cobertura World (fluxo de aprovação existente respeitado)
insert into public.news_sources (name, source_type, feed_url, sport_categories, is_active, auto_publish, approval_status, coverage_region)
select 'BBC Sport', 'rss', 'https://feeds.bbci.co.uk/sport/rss.xml', array[]::text[], true, true, 'approved', 'Global'
where not exists (select 1 from public.news_sources where feed_url = 'https://feeds.bbci.co.uk/sport/rss.xml');

insert into public.news_sources (name, source_type, feed_url, sport_categories, is_active, auto_publish, approval_status, coverage_region)
select 'Sky Sports', 'rss', 'https://www.skysports.com/rss/12040', array[]::text[], true, true, 'approved', 'Global'
where not exists (select 1 from public.news_sources where feed_url = 'https://www.skysports.com/rss/12040');

insert into public.news_sources (name, source_type, feed_url, sport_categories, is_active, auto_publish, approval_status, coverage_region)
select 'ESPN', 'rss', 'https://www.espn.com/espn/rss/news', array[]::text[], true, true, 'approved', 'Global'
where not exists (select 1 from public.news_sources where feed_url = 'https://www.espn.com/espn/rss/news');
