-- supabase/migrations/009_ulaest.sql
-- NY FIL: Tællere for nye ting (ulæst) – nye tilbud til kunden, nye forespørgsler og valgte/afviste tilbud til slagteren.
-- Køres i Supabase > SQL Editor. Kan køres flere gange.

-- Hvornår kunden sidst så tilbuddene på en forespørgsel
alter table requests add column if not exists offers_seen_at timestamptz;

-- Har slagteren set, at kunden har valgt/afvist tilbuddet?
alter table offers add column if not exists butcher_seen boolean not null default true;

-- choose_offer: markér valgt og afviste tilbud som ulæste for slagterne
create or replace function choose_offer(p_offer_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_request_id uuid;
begin
  select o.request_id into v_request_id
  from offers o
  join requests r on r.id = o.request_id
  where o.id = p_offer_id
    and o.status = 'sendt'
    and r.customer_id = auth.uid()
    and r.status in ('aaben', 'fuld');

  if v_request_id is null then
    raise exception 'Tilbuddet kan ikke vælges';
  end if;

  update offers set status = 'valgt', butcher_seen = false where id = p_offer_id;

  update offers set status = 'afvist', butcher_seen = false
  where request_id = v_request_id and id <> p_offer_id and status = 'sendt';

  update requests
  set status = 'valgt', chosen_offer_id = p_offer_id
  where id = v_request_id;
end;
$$;

-- Slagteren har set status på sit tilbud
create or replace function mark_offer_seen(p_request_id uuid)
returns void
language sql
security definer
set search_path = public
as $$
  update offers o
  set butcher_seen = true
  from butchers b
  where o.butcher_id = b.id
    and b.owner_id = auth.uid()
    and o.request_id = p_request_id
    and o.butcher_seen = false;
$$;

revoke all on function mark_offer_seen(uuid) from public;
grant execute on function mark_offer_seen(uuid) to authenticated;

-- Tællere til topbaren
create or replace function my_unread()
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'role', (select role from profiles where id = auth.uid()),
    'nye_tilbud', (
      select count(*)
      from offers o
      join requests r on r.id = o.request_id
      where r.customer_id = auth.uid()
        and r.status in ('aaben', 'fuld')
        and o.status = 'sendt'
        and o.created_at > coalesce(r.offers_seen_at, 'epoch'::timestamptz)
    ),
    'nye_forespoergsler', (
      select count(*)
      from request_recipients rr
      join butchers b on b.id = rr.butcher_id
      join requests r on r.id = rr.request_id
      where b.owner_id = auth.uid()
        and rr.viewed_at is null
        and r.status = 'aaben'
        and r.offer_deadline > now()
    ),
    'svar_paa_tilbud', (
      select count(*)
      from offers o
      join butchers b on b.id = o.butcher_id
      where b.owner_id = auth.uid()
        and o.butcher_seen = false
    )
  );
$$;

revoke all on function my_unread() from public;
grant execute on function my_unread() to authenticated;
