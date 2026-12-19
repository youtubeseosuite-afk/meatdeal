-- supabase/migrations/007_produktkatalog.sql
-- OPDATERET: Selvstændig fil – opretter products og request_items, hvis 006 ikke er kørt, og fylder 66 produkter i 7 kategorier.
-- Køres i Supabase > SQL Editor. Kan køres flere gange.
-- Slå et produkt fra med: update products set active = false where slug = '...';

-- =========================================================
-- Produkter
-- =========================================================
create table if not exists products (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  category    text not null default 'Andet',
  unit        text not null default 'kg',
  sort_order  integer not null default 0,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);

alter table products add column if not exists category text not null default 'Andet';
alter table products enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'products' and policyname = 'Produkter er offentlige') then
    create policy "Produkter er offentlige" on products for select to anon, authenticated using (true);
  end if;
end $$;

-- =========================================================
-- Varelinjer på en forespørgsel (kg eller stk)
-- =========================================================
create table if not exists request_items (
  request_id  uuid not null references requests(id) on delete cascade,
  product_id  uuid not null references products(id),
  quantity    numeric(6,1) not null,
  primary key (request_id, product_id)
);

-- Hvis 006 var kørt: omdøb quantity_kg til quantity
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_name = 'request_items' and column_name = 'quantity_kg'
  ) then
    alter table request_items rename column quantity_kg to quantity;
  end if;
end $$;

alter table request_items drop constraint if exists request_items_quantity_kg_check;
alter table request_items drop constraint if exists request_items_quantity_check;
alter table request_items add constraint request_items_quantity_check check (quantity > 0 and quantity <= 100);

create index if not exists request_items_product_idx on request_items (product_id);
alter table request_items enable row level security;

do $$
begin
  if not exists (select 1 from pg_policies where tablename = 'request_items' and policyname = 'Kunde og modtagende slagtere kan læse varelinjer') then
    create policy "Kunde og modtagende slagtere kan læse varelinjer"
      on request_items for select to authenticated
      using (owns_request(request_id) or is_recipient(request_id) or is_admin());
  end if;

  if not exists (select 1 from pg_policies where tablename = 'request_items' and policyname = 'Kunde kan tilføje varelinjer til egen åben forespørgsel') then
    create policy "Kunde kan tilføje varelinjer til egen åben forespørgsel"
      on request_items for insert to authenticated
      with check (
        exists (
          select 1 from requests r
          where r.id = request_items.request_id
            and r.customer_id = auth.uid()
            and r.status = 'aaben'
        )
      );
  end if;
end $$;

-- Kunden vælger ikke længere type
alter table requests alter column request_type drop not null;

-- =========================================================
-- Produktkatalog (opdaterer de 4 eksisterende og tilføjer resten)
insert into products (slug, name, category, unit, sort_order, active) values
  ('hakket-oksekoed-4-7', 'Hakket oksekød 4-7 %', 'Hakket', 'kg', 1, true),
  ('hakket-oksekoed', 'Hakket oksekød 8-12 %', 'Hakket', 'kg', 2, true),
  ('hakket-grisekoed', 'Hakket grisekød 8-12 %', 'Hakket', 'kg', 3, true),
  ('hakket-kalv-og-flaesk', 'Hakket kalv og flæsk', 'Hakket', 'kg', 4, true),
  ('hakket-kalvekoed', 'Hakket kalvekød', 'Hakket', 'kg', 5, true),
  ('hakket-lam', 'Hakket lam', 'Hakket', 'kg', 6, true),
  ('burgerboeffer', 'Burgerbøffer', 'Hakket', 'stk', 7, true),
  ('frikadellefars', 'Frikadellefars', 'Hakket', 'kg', 8, true),
  ('medister', 'Medister', 'Pølser', 'kg', 9, true),
  ('julemedister', 'Julemedister', 'Pølser', 'kg', 10, true),
  ('grillpoelser', 'Grillpølser', 'Pølser', 'kg', 11, true),
  ('herregaardskoteletter', 'Herregårdskoteletter', 'Gris', 'kg', 12, true),
  ('koteletter', 'Koteletter', 'Gris', 'kg', 13, true),
  ('nakkekoteletter', 'Nakkekoteletter', 'Gris', 'kg', 14, true),
  ('svinemoerbrad', 'Svinemørbrad', 'Gris', 'kg', 15, true),
  ('flaeskesteg-ribbensteg', 'Flæskesteg (ribbensteg)', 'Gris', 'kg', 16, true),
  ('nakkesteg', 'Nakkesteg', 'Gris', 'kg', 17, true),
  ('kamsteg', 'Kamsteg', 'Gris', 'kg', 18, true),
  ('spareribs', 'Spareribs', 'Gris', 'kg', 19, true),
  ('brystflaesk-i-skiver', 'Brystflæsk i skiver', 'Gris', 'kg', 20, true),
  ('skinkeschnitzler', 'Skinkeschnitzler', 'Gris', 'kg', 21, true),
  ('karbonader', 'Karbonader', 'Gris', 'kg', 22, true),
  ('svineskank', 'Svineskank', 'Gris', 'kg', 23, true),
  ('grisekoed-i-tern', 'Grisekød i tern', 'Gris', 'kg', 24, true),
  ('grisekoed-i-strimler', 'Grisekød i strimler', 'Gris', 'kg', 25, true),
  ('pattegris-hel', 'Pattegris (hel)', 'Gris', 'stk', 26, true),
  ('entrecote', 'Entrecote', 'Okse', 'kg', 27, true),
  ('ribeye', 'Ribeye', 'Okse', 'kg', 28, true),
  ('striploin', 'Striploin', 'Okse', 'kg', 29, true),
  ('oksemoerbrad', 'Oksemørbrad', 'Okse', 'kg', 30, true),
  ('t-bone-steak', 'T-bone steak', 'Okse', 'kg', 31, true),
  ('cote-de-boeuf', 'Cote de boeuf', 'Okse', 'kg', 32, true),
  ('culottesteg', 'Culottesteg', 'Okse', 'kg', 33, true),
  ('cuvettesteg', 'Cuvettesteg', 'Okse', 'kg', 34, true),
  ('tyksteg', 'Tyksteg', 'Okse', 'kg', 35, true),
  ('inderlaar', 'Inderlår', 'Okse', 'kg', 36, true),
  ('tykkam', 'Tykkam', 'Okse', 'kg', 37, true),
  ('flanksteak', 'Flanksteak', 'Okse', 'kg', 38, true),
  ('brisket-oksebryst', 'Brisket (oksebryst)', 'Okse', 'kg', 39, true),
  ('spidsbryst', 'Spidsbryst', 'Okse', 'kg', 40, true),
  ('short-ribs', 'Short ribs', 'Okse', 'kg', 41, true),
  ('okseskank', 'Okseskank', 'Okse', 'kg', 42, true),
  ('oksekoed-i-tern-gullasch', 'Oksekød i tern (gullasch)', 'Okse', 'kg', 43, true),
  ('oksekoed-i-strimler', 'Oksekød i strimler', 'Okse', 'kg', 44, true),
  ('kalvemoerbrad', 'Kalvemørbrad', 'Kalv', 'kg', 45, true),
  ('kalvecuvette', 'Kalvecuvette', 'Kalv', 'kg', 46, true),
  ('kalveculotte', 'Kalveculotte', 'Kalv', 'kg', 47, true),
  ('kalvekoteletter', 'Kalvekoteletter', 'Kalv', 'kg', 48, true),
  ('kalveschnitzler', 'Kalveschnitzler', 'Kalv', 'kg', 49, true),
  ('kalvetyksteg', 'Kalvetyksteg', 'Kalv', 'kg', 50, true),
  ('lammekoelle', 'Lammekølle', 'Lam', 'kg', 51, true),
  ('lammekrone', 'Lammekrone', 'Lam', 'kg', 52, true),
  ('lammekoteletter', 'Lammekoteletter', 'Lam', 'kg', 53, true),
  ('lammeculotte', 'Lammeculotte', 'Lam', 'kg', 54, true),
  ('lammebov', 'Lammebov', 'Lam', 'kg', 55, true),
  ('lammemoerbrad', 'Lammemørbrad', 'Lam', 'kg', 56, true),
  ('lammeskank', 'Lammeskank', 'Lam', 'kg', 57, true),
  ('hel-kylling', 'Hel kylling', 'Fjerkræ', 'stk', 58, true),
  ('kyllingebryst', 'Kyllingebryst', 'Fjerkræ', 'kg', 59, true),
  ('kyllingelaar', 'Kyllingelår', 'Fjerkræ', 'kg', 60, true),
  ('kyllingeinderfilet', 'Kyllingeinderfilet', 'Fjerkræ', 'kg', 61, true),
  ('kyllingevinger', 'Kyllingevinger', 'Fjerkræ', 'kg', 62, true),
  ('hel-and', 'Hel and', 'Fjerkræ', 'stk', 63, true),
  ('andebryst', 'Andebryst', 'Fjerkræ', 'kg', 64, true),
  ('andelaar', 'Andelår', 'Fjerkræ', 'kg', 65, true),
  ('kalkunbryst', 'Kalkunbryst', 'Fjerkræ', 'kg', 66, true)
on conflict (slug) do update set
  name       = excluded.name,
  category   = excluded.category,
  unit       = excluded.unit,
  sort_order = excluded.sort_order,
  active     = excluded.active;

-- Tjek: antal produkter pr. kategori
select category, count(*) from products where active group by category order by min(sort_order);
