-- supabase/migrations/010_anonym_forespoergsel.sql
-- NY FIL: Kunder kan sende forespørgsler uden login. Hver forespørgsel får et hemmeligt link (access_token).
-- Login kræves først, når kunden vælger et tilbud – så knyttes forespørgslen til kontoen.
-- Køres i Supabase > SQL Editor. Kan køres flere gange.

alter table requests alter column customer_id drop not null;
alter table requests add column if not exists access_token uuid not null default gen_random_uuid();
create unique index if not exists requests_access_token_idx on requests (access_token);

-- =========================================================
-- Opret forespørgsel (med eller uden login) + send til slagtere
-- p: {needed_date, fulfilment, pickup_radius_km, postal_code, address, description,
--     items: [{product_id, quantity}]}
-- =========================================================
create or replace function create_request(p jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_post     postnumre%rowtype;
  v_id       uuid;
  v_token    uuid;
  v_title    text;
  v_antal    integer;
  v_items    integer;
  v_ful      fulfilment := (p ->> 'fulfilment')::fulfilment;
  v_date     date := (p ->> 'needed_date')::date;
begin
  if v_date is null or v_date < current_date then
    raise exception 'Ugyldig dato';
  end if;

  select * into v_post from postnumre where postnr = p ->> 'postal_code';
  if not found then
    raise exception 'Ukendt postnummer';
  end if;

  if v_ful = 'levering' and coalesce(trim(p ->> 'address'), '') = '' then
    raise exception 'Adresse mangler';
  end if;

  -- Gyldige varelinjer
  create temp table _linjer on commit drop as
  select pr.id as product_id, pr.name, pr.unit, pr.sort_order, (i ->> 'quantity')::numeric as quantity
  from jsonb_array_elements(coalesce(p -> 'items', '[]'::jsonb)) i
  join products pr on pr.id = (i ->> 'product_id')::uuid and pr.active
  where (i ->> 'quantity')::numeric > 0
    and (i ->> 'quantity')::numeric <= 100
    and (pr.unit <> 'stk' or (i ->> 'quantity')::numeric = trunc((i ->> 'quantity')::numeric));

  select count(*) into v_items from _linjer;
  if v_items = 0 then
    raise exception 'Vælg mindst ét produkt';
  end if;

  select string_agg(name || ' ' || replace(trim(to_char(quantity, 'FM999990.9')), '.', ',') || ' ' || unit, ', ' order by sort_order)
  into v_title
  from _linjer;
  v_title := regexp_replace(v_title, ',0 ', ' ', 'g');

  insert into requests (
    customer_id, title, description, needed_date, fulfilment, pickup_radius_km,
    address, postal_code, city, location
  )
  values (
    auth.uid(),
    left(v_title, 300),
    nullif(left(trim(p ->> 'description'), 200), ''),
    v_date,
    v_ful,
    least(greatest(coalesce((p ->> 'pickup_radius_km')::integer, 25), 1), 150),
    nullif(trim(p ->> 'address'), ''),
    v_post.postnr,
    v_post.navn,
    st_setsrid(st_makepoint(v_post.lng, v_post.lat), 4326)::geography
  )
  returning id, access_token into v_id, v_token;

  insert into request_items (request_id, product_id, quantity)
  select v_id, product_id, quantity from _linjer;

  insert into request_recipients (request_id, butcher_id, match_type, distance_km)
  select v_id, m.butcher_id, m.match_type, m.distance_km
  from match_butchers(v_id) m
  on conflict do nothing;

  get diagnostics v_antal = row_count;

  return jsonb_build_object('id', v_id, 'token', v_token, 'antal', v_antal);
end;
$$;

revoke all on function create_request(jsonb) from public;
grant execute on function create_request(jsonb) to anon, authenticated;

-- =========================================================
-- Læs forespørgsel + tilbud via hemmeligt link
-- =========================================================
create or replace function get_request_public(p_token uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'id', r.id,
    'title', r.title,
    'description', r.description,
    'needed_date', r.needed_date,
    'fulfilment', r.fulfilment,
    'status', r.status,
    'offer_deadline', r.offer_deadline,
    'chosen_offer_id', r.chosen_offer_id,
    'claimed', r.customer_id is not null,
    'modtagere', (select count(*) from request_recipients rr where rr.request_id = r.id),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('name', pr.name, 'unit', pr.unit, 'quantity', ri.quantity) order by pr.sort_order)
      from request_items ri join products pr on pr.id = ri.product_id
      where ri.request_id = r.id
    ), '[]'::jsonb),
    'offers', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', o.id,
        'price_total', o.price_total,
        'description', o.description,
        'includes_delivery', o.includes_delivery,
        'delivery_fee', o.delivery_fee,
        'status', o.status,
        'butik', b.name,
        'by', b.city,
        'adresse', case when o.id = r.chosen_offer_id then b.address || ', ' || b.postal_code || ' ' || b.city end,
        'telefon', case when o.id = r.chosen_offer_id then b.phone end
      ) order by o.price_total + case when o.includes_delivery then coalesce(o.delivery_fee, 0) else 0 end)
      from offers o join butchers b on b.id = o.butcher_id
      where o.request_id = r.id and o.status <> 'trukket_tilbage'
    ), '[]'::jsonb)
  )
  from requests r
  where r.access_token = p_token;
$$;

revoke all on function get_request_public(uuid) from public;
grant execute on function get_request_public(uuid) to anon, authenticated;

-- =========================================================
-- Knyt forespørgsel til den indloggede kunde
-- =========================================================
create or replace function claim_request(p_token uuid)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Log ind først';
  end if;

  update requests
  set customer_id = auth.uid()
  where access_token = p_token
    and (customer_id is null or customer_id = auth.uid())
  returning id into v_id;

  if v_id is null then
    raise exception 'Forespørgslen tilhører en anden bruger';
  end if;

  return v_id;
end;
$$;

revoke all on function claim_request(uuid) from public;
grant execute on function claim_request(uuid) to authenticated;
