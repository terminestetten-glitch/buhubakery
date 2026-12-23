-- ============================================================
-- BuhuBakery Shop: Bestellungen und Einstellungen
-- Im Supabase-Dashboard: SQL Editor > New query > alles einfügen > Run.
-- Kann gefahrlos mehrmals ausgeführt werden. Rührt keine anderen Tabellen an.
--
-- Wer darf was?
--   Kundinnen (ohne Anmeldung): Einstellungen lesen, eine Bestellung abschicken.
--   Laura (steht in shop_admins): Bestellungen sehen und ändern, Einstellungen speichern.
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

-- Steht die angemeldete Person in shop_admins?
create or replace function public.shop_is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.shop_admins where user_id = (select auth.uid()));
$$;

-- Bestellung abschicken. Prüft alles, was eine Kundin schicken kann.
create or replace function public.shop_place_order(
  p_name text, p_contact text, p_pickup date, p_note text, p_items jsonb, p_total numeric
) returns bigint language plpgsql security definer set search_path = '' as $$
declare
  v_today date := (now() at time zone 'Europe/Zurich')::date;
  v_set   jsonb;
  v_id    bigint;
begin
  select data into v_set from public.shop_settings where id = 1;

  if coalesce((v_set ->> 'paused')::boolean, false) then
    raise exception 'shop_paused';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'object'
     or jsonb_typeof(p_items -> 'bags') is distinct from 'array'
     or jsonb_array_length(p_items -> 'bags') not between 1 and 30
     or length(p_items::text) > 20000 then
    raise exception 'bad_items';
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
  -- Bremse gegen Unfug: höchstens 40 Bestellungen pro Stunde
  perform pg_advisory_xact_lock(hashtext('shop_place_order'));
  if (select count(*) from public.shop_orders where created_at > now() - interval '1 hour') >= 40 then
    raise exception 'too_many';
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

revoke all on public.shop_admins, public.shop_settings, public.shop_orders from anon, authenticated;
grant select on public.shop_settings to anon, authenticated;
grant update (data, updated_at) on public.shop_settings to authenticated;
grant select, delete on public.shop_orders to authenticated;
grant update (status, paid) on public.shop_orders to authenticated;

drop policy if exists shop_settings_read on public.shop_settings;
create policy shop_settings_read on public.shop_settings for select to anon, authenticated using (true);
drop policy if exists shop_settings_write on public.shop_settings;
create policy shop_settings_write on public.shop_settings for update to authenticated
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
