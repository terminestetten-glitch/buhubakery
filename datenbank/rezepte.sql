-- ============================================================
-- BuhuBakery Admin: Rezepte (nur für den Admin, nie für Kundinnen)
-- Zuerst muss shop.sql eingerichtet sein. Dann im Supabase-Dashboard:
-- SQL Editor > New query > alles einfügen > Run.
-- Kann gefahrlos mehrmals ausgeführt werden. Rührt keine anderen Tabellen an.
--
-- Wer darf was?
--   Wer in shop_admins steht: Rezepte sehen, eintragen, ändern, löschen.
--   Alle anderen: nichts, auch nicht mit einem Konto für die Buchhaltung.
-- ============================================================

create table if not exists public.shop_recipes (
  id          bigint generated always as identity primary key,
  name        text not null check (length(name) between 1 and 80),
  makes       int not null check (makes between 1 and 1000),
  -- [{ "name": "Mehl", "amount": 250, "unit": "g" }], amount darf fehlen (null)
  ingredients jsonb not null check (jsonb_typeof(ingredients) = 'array' and length(ingredients::text) <= 20000),
  note        text not null default '' check (length(note) <= 5000),
  updated_at  timestamptz not null default now()
);

-- Für welche Cookie-Grösse das Rezept geschrieben ist (Gramm). null = noch nicht gewählt
alter table public.shop_recipes add column if not exists gram int check (gram in (15, 25, 64));

alter table public.shop_recipes enable row level security;
revoke all on public.shop_recipes from anon, authenticated;
grant select, insert, update, delete on public.shop_recipes to authenticated;

drop policy if exists shop_recipes_admin on public.shop_recipes;
create policy shop_recipes_admin on public.shop_recipes for all to authenticated
  using ((select public.shop_is_admin())) with check ((select public.shop_is_admin()));
