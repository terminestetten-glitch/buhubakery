-- ============================================================
-- BuhuBakery Shop: Bestellungen und Einstellungen
-- Im Supabase-Dashboard: SQL Editor > New query > alles einfügen > Run.
-- Kann gefahrlos mehrmals ausgeführt werden. Rührt keine anderen Tabellen an.
--
-- Wer darf was?
--   Kundinnen (ohne Anmeldung): Einstellungen lesen, eine Bestellung abschicken.
--   Laura (steht in shop_admins): Bestellungen sehen und ändern, Einstellungen speichern,
--     dazu shop_private (Adresse, TWINT-Nummer, was gebacken ist): das liest nur sie.
--   Alle anderen: nichts. Auch wer sich irgendwie ein Konto anlegt, sieht nichts.
-- ============================================================

create table if not exists public.shop_admins (
  user_id uuid primary key references auth.users (id) on delete cascade
);

create table if not exists public.shop_settings (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  updated_at timestamptz not null default now()
);
insert into public.shop_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.shop_orders (
  id          bigint generated always as identity (start with 1001) primary key,
  created_at  timestamptz not null default now(),
  status      text not null default 'new' check (status in ('new', 'confirmed', 'done', 'cancelled')),
  pickup_date date,
  name        text not null check (length(name) between 1 and 100),
  contact     text not null check (length(contact) between 5 and 150),
  note        text not null default '' check (length(note) <= 1000),
  items       jsonb not null,
  total       numeric(8, 2) not null check (total >= 0),
  paid        boolean not null default false
);
create index if not exists shop_orders_pickup_idx on public.shop_orders (pickup_date);

-- Nur für den Admin: Adresse und TWINT-Nummer für die Bestätigung, Haken vom Back-Tisch
create table if not exists public.shop_private (
  id         int primary key default 1 check (id = 1),
  data       jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object' and length(data::text) <= 50000),
  updated_at timestamptz not null default now()
);
insert into public.shop_private (id) values (1) on conflict (id) do nothing;

-- Steht die angemeldete Person in shop_admins?
create or replace function public.shop_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shop_admins where user_id = (select auth.uid()));
$$;

-- Wie viele Cookies hat eine Bestellung?
create or replace function public.shop_cookie_count(p_items jsonb)
returns int language sql immutable set search_path = '' as $$
  select coalesce(sum((l ->> 'n')::int), 0)::int
  from jsonb_path_query(p_items, '$.bags[*].lines[*]') l
  where l ->> 'n' ~ '^[0-9]{1,3}$';
$$;

-- Tageslimit in Cookies, null = ausgeschaltet. Nie unter 18: so passt jede normale Bestellung auf einen leeren Tag.
create or replace function public.shop_day_limit()
returns int language sql stable security definer set search_path = '' as $$
  select case when (data ->> 'limitOn')::boolean then greatest(coalesce((data ->> 'dayLimit')::int, 40), 18) end
  from public.shop_settings where id = 1;
$$;

-- Hat der Tag noch Platz? Ab 18 Cookies ist es eine Anfrage, die Laura selber annimmt oder absagt:
-- die geht, solange der Tag nicht schon voll ist.
create or replace function public.shop_day_fits(p_used bigint, p_cookies int, p_limit int)
returns boolean language sql immutable set search_path = '' as $$
  select p_limit is null or (p_used < p_limit and (p_cookies >= 18 or p_used + p_cookies <= p_limit));
$$;

-- Welche Tage sind für so viele Cookies voll? Der Shop erfährt nur die Daten, nie die Bestellungen.
create or replace function public.shop_full_days(p_cookies int)
returns setof date language sql stable security definer set search_path = '' as $$
  select o.pickup_date from public.shop_orders o
  where o.status <> 'cancelled' and o.pickup_date >= (now() at time zone 'Europe/Zurich')::date
  group by o.pickup_date
  having not public.shop_day_fits(sum(public.shop_cookie_count(o.items)), coalesce(p_cookies, 0), public.shop_day_limit());
$$;

-- Bestellung abschicken. Prüft alles, was eine Kundin schicken kann.
create or replace function public.shop_place_order(
  p_name text, p_contact text, p_pickup date, p_note text, p_items jsonb, p_total numeric
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Zurich')::date;
  v_set   jsonb;
  v_id    bigint;
  v_key   text := p_items ->> 'key';
begin
  -- Eine nach der anderen, sonst könnten zwei gleichzeitig den letzten Platz nehmen oder doppelt entstehen
  perform pg_advisory_xact_lock(hashtext('shop_place_order'));

  -- Dieselbe Bestellung nochmals (schlechtes Netz)? Dann die schon vergebene Nummer zurückgeben.
  if v_key ~ '^[0-9a-f]{32}$' then
    select id into v_id from public.shop_orders
      where items ->> 'key' = v_key and created_at > now() - interval '2 days' limit 1;
    if v_id is not null then return v_id; end if;
  end if;

  select data into v_set from public.shop_settings where id = 1;

  if coalesce((v_set ->> 'paused')::boolean, false) then
    raise exception 'shop_paused';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'object'
     or jsonb_typeof(p_items -> 'bags') is distinct from 'array'
     or jsonb_array_length(p_items -> 'bags') not between 1 and 30
     or length(p_items::text) > 20000
     or jsonb_typeof(coalesce(p_items -> 'extras', '[]'::jsonb)) <> 'array' then
    raise exception 'bad_items';
  end if;
  -- Jede Tüte, jede Zeile und jeder Zusatz muss so aussehen, wie der Shop sie schickt.
  -- Zwei Schritte: die Zeilen lassen sich erst lesen, wenn die Tüten stimmen.
  if exists (select 1 from jsonb_array_elements(p_items -> 'bags') b
       where jsonb_typeof(b) <> 'object' or jsonb_typeof(b -> 'lines') is distinct from 'array')
     or exists (select 1 from jsonb_array_elements(coalesce(p_items -> 'extras', '[]'::jsonb)) x
       where jsonb_typeof(x) <> 'object' or jsonb_typeof(x -> 'text') is distinct from 'string') then
    raise exception 'bad_items';
  end if;
  if exists (select 1 from jsonb_array_elements(p_items -> 'bags') b, jsonb_array_elements(b -> 'lines') l
       where jsonb_typeof(l) <> 'object' or jsonb_typeof(l -> 'name') is distinct from 'string'
         or coalesce(l ->> 'n', '') !~ '^[1-9][0-9]{0,2}$')
     or public.shop_cookie_count(p_items) < 1 then
    raise exception 'bad_items';
  end if;
  -- Grad ausverkauft? (Der Shop schickt seit dem 31.12.2026 zu jeder Zeile die id der Sorte.)
  if exists (select 1 from jsonb_array_elements(p_items -> 'bags') b, jsonb_array_elements(b -> 'lines') l
       where coalesce(v_set -> 'soldOut', '[]'::jsonb) ? (l ->> 'id')) then
    raise exception 'sold_out';
  end if;
  if p_total is null or p_total < 0 or p_total > 5000 then
    raise exception 'bad_total';
  end if;
  if p_pickup is not null then
    if p_pickup < v_today + coalesce((v_set ->> 'leadDays')::int, 2) or p_pickup > v_today + 366 then
      raise exception 'bad_date';
    end if;
    -- Ein einzelner Tag geht vor, sonst gilt die normale Woche (0 = Sonntag)
    if coalesce(v_set -> 'days' ->> p_pickup::text,
                v_set -> 'week' ->> extract(dow from p_pickup)::int) = 'closed' then
      raise exception 'day_closed';
    end if;
  end if;
  -- Bremse gegen Unfug: höchstens 40 Bestellungen pro Stunde, davon höchstens 6 mit demselben Kontakt
  if (select count(*) from public.shop_orders where created_at > now() - interval '1 hour'
        and lower(regexp_replace(contact, '\s', '', 'g')) = lower(regexp_replace(coalesce(p_contact, ''), '\s', '', 'g'))) >= 6 then
    raise exception 'too_many';
  end if;
  if (select count(*) from public.shop_orders where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too_many';
  end if;
  -- Tageslimit
  if p_pickup is not null and not public.shop_day_fits(
    (select coalesce(sum(public.shop_cookie_count(items)), 0) from public.shop_orders where pickup_date = p_pickup and status <> 'cancelled'),
    public.shop_cookie_count(p_items), public.shop_day_limit()) then
    raise exception 'day_full';
  end if;

  insert into public.shop_orders (name, contact, pickup_date, note, items, total)
  values (trim(p_name), trim(p_contact), p_pickup, coalesce(trim(p_note), ''), p_items, p_total)
  returning id into v_id;
  return v_id;
end $$;

-- Zugriffsschutz
alter table public.shop_admins   enable row level security;
alter table public.shop_settings enable row level security;
alter table public.shop_orders   enable row level security;
alter table public.shop_private  enable row level security;

revoke all on public.shop_admins, public.shop_settings, public.shop_orders, public.shop_private from anon, authenticated;
grant select on public.shop_settings to anon, authenticated;
grant update (data, updated_at) on public.shop_settings to authenticated;
grant select, update (data, updated_at) on public.shop_private to authenticated;
grant select, delete on public.shop_orders to authenticated;
grant update (status, paid) on public.shop_orders to authenticated;

drop policy if exists shop_settings_read on public.shop_settings;
create policy shop_settings_read on public.shop_settings for select to anon, authenticated using (true);
drop policy if exists shop_settings_write on public.shop_settings;
create policy shop_settings_write on public.shop_settings for update to authenticated
  using ((select public.shop_is_admin())) with check ((select public.shop_is_admin()));

drop policy if exists shop_private_admin on public.shop_private;
create policy shop_private_admin on public.shop_private for all to authenticated
  using ((select public.shop_is_admin())) with check ((select public.shop_is_admin()));

drop policy if exists shop_orders_read on public.shop_orders;
create policy shop_orders_read on public.shop_orders for select to authenticated using ((select public.shop_is_admin()));
drop policy if exists shop_orders_write on public.shop_orders;
create policy shop_orders_write on public.shop_orders for update to authenticated
  using ((select public.shop_is_admin())) with check ((select public.shop_is_admin()));
drop policy if exists shop_orders_delete on public.shop_orders;
create policy shop_orders_delete on public.shop_orders for delete to authenticated using ((select public.shop_is_admin()));

revoke all on function public.shop_is_admin() from public, anon;
grant execute on function public.shop_is_admin() to authenticated;
revoke all on function public.shop_place_order(text, text, date, text, jsonb, numeric) from public;
grant execute on function public.shop_place_order(text, text, date, text, jsonb, numeric) to anon, authenticated;
revoke all on function public.shop_cookie_count(jsonb), public.shop_day_limit(), public.shop_day_fits(bigint, int, int) from public, anon, authenticated;
revoke all on function public.shop_full_days(int) from public;
grant execute on function public.shop_full_days(int) to anon, authenticated;
