-- supabase/migrations/006_produkter.sql
-- NY FIL: Faste produkter (fersk kød) og varelinjer på forespørgsler. Kunden vælger produkt + kg i stedet for at skrive.
-- Køres i Supabase > SQL Editor.

-- =========================================================
-- Produkter
-- =========================================================
create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  unit        text not null default 'kg',
  sort_order  integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table products enable row level security;

create policy "Produkter er offentlige"
  on products for select
  to anon, authenticated
  using (true);

insert into products (slug, name, sort_order) values
  ('hakket-oksekoed',       'Hakket oksekød',        1),
  ('hakket-grisekoed',      'Hakket grisekød',       2),
  ('julemedister',          'Julemedister',          3),
  ('herregaardskoteletter', 'Herregårdskoteletter',  4)
on conflict (slug) do nothing;

-- =========================================================
-- Varelinjer på en forespørgsel
-- =========================================================
create table if not exists request_items (
  request_id   uuid not null references requests(id) on delete cascade,
  product_id   uuid not null references products(id),
  quantity_kg  numeric(6,1) not null check (quantity_kg > 0 and quantity_kg <= 100),
  primary key (request_id, product_id)
);

create index if not exists request_items_product_idx on request_items (product_id);

alter table request_items enable row level security;

create policy "Kunde og modtagende slagtere kan læse varelinjer"
  on request_items for select
  to authenticated
  using (owns_request(request_id) or is_recipient(request_id) or is_admin());

create policy "Kunde kan tilføje varelinjer til egen åben forespørgsel"
  on request_items for insert
  to authenticated
  with check (
    exists (
      select 1 from requests r
      where r.id = request_items.request_id
        and r.customer_id = auth.uid()
        and r.status = 'aaben'
    )
  );

-- =========================================================
-- Færre krav til forespørgslen
-- =========================================================
alter table requests alter column request_type drop not null;
