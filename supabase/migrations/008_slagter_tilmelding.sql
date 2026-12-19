-- supabase/migrations/008_slagter_tilmelding.sql
-- NY FIL: Når en slagter melder sig til via /bliv-slagter, oprettes profil (rolle butcher) og butik (status afventer) automatisk ved signup.
-- Køres i Supabase > SQL Editor.
-- Godkend en butik med: update butchers set status = 'godkendt' where email = 'slagter@mail.dk';

create or replace function handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  meta   jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  b      jsonb := meta -> 'butik';
  v_post postnumre%rowtype;
  v_navn text;
begin
  insert into profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    meta ->> 'full_name',
    meta ->> 'phone',
    case when b is not null then 'butcher'::user_role else 'customer'::user_role end
  );

  if b is not null then
    select * into v_post from postnumre where postnr = b ->> 'postnr';
    if not found then
      raise exception 'Ukendt postnummer: %', b ->> 'postnr';
    end if;

    v_navn := nullif(trim(b ->> 'navn'), '');
    if v_navn is null then
      raise exception 'Butikkens navn mangler';
    end if;

    insert into butchers (
      owner_id, name, slug, shop_type, cvr, phone, email, description,
      address, postal_code, city, location,
      offers_pickup, offers_delivery, delivery_radius_km, delivery_fee, status
    )
    values (
      new.id,
      v_navn,
      trim(both '-' from lower(regexp_replace(translate(v_navn, 'æøåÆØÅéÉ', 'aoaAOAeE'), '[^a-zA-Z0-9]+', '-', 'g')))
        || '-' || substr(new.id::text, 1, 6),
      coalesce(nullif(b ->> 'type', ''), 'slagter'),
      nullif(b ->> 'cvr', ''),
      meta ->> 'phone',
      new.email,
      nullif(b ->> 'beskrivelse', ''),
      b ->> 'adresse',
      v_post.postnr,
      v_post.navn,
      st_setsrid(st_makepoint(v_post.lng, v_post.lat), 4326)::geography,
      coalesce((b ->> 'afhentning')::boolean, true),
      coalesce((b ->> 'levering')::boolean, false),
      least(greatest(coalesce((b ->> 'radius')::integer, 0), 0), 200),
      nullif(b ->> 'leveringspris', '')::numeric,
      'afventer'
    );
  end if;

  return new;
end;
$$;
