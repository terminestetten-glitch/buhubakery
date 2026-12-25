-- ============================================================
-- BuhuBakery Shop: Mail an Laura bei jeder neuen Bestellung
-- Im Supabase-Dashboard: SQL Editor > New query > alles einfügen > Run.
-- Zuerst muss shop.sql gelaufen sein. Kann gefahrlos mehrmals ausgeführt werden.
--
-- Der Schlüssel des Mail-Dienstes (Resend) steht NICHT hier, sondern im
-- Tresor der Datenbank (Vault) unter dem Namen  shop_resend_key.
-- Fehlt er oder klappt der Versand nicht, wird die Bestellung trotzdem gespeichert.
--
-- Die Mail geht an die Adresse, mit der Laura sich im Admin anmeldet. Das
-- Resend-Konto muss dieselbe Adresse haben, sonst lehnt Resend die Mail ab.
-- Kontakt und Bemerkung der Kundin bleiben im Admin und gehen nicht an Resend.
-- ============================================================

create extension if not exists pg_net with schema extensions;

create or replace function public.shop_mail_new_order()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_key   text;
  v_to    text;
  v_name  text := regexp_replace(new.name, '\s+', ' ', 'g');
  v_day   text := coalesce(
    (array['So','Mo','Di','Mi','Do','Fr','Sa'])[extract(dow from new.pickup_date)::int + 1]
      || ' ' || to_char(new.pickup_date, 'DD.MM.YYYY'), 'Datum no offe');
  v_items text;
  v_count int := public.shop_cookie_count(new.items);
  v_big   boolean := v_count >= 18;   -- Anfrage: Laura muss sie zuerst annehmen
begin
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'shop_resend_key';
  select u.email into v_to from public.shop_admins a join auth.users u on u.id = a.user_id
    order by u.created_at limit 1;
  if v_key is null or v_to is null then
    return new;
  end if;

  -- Sind die Angaben unerwartet aufgebaut, kommt die Mail trotzdem, einfach ohne Liste
  begin
    select string_agg(l.txt, E'\n' order by l.bag, l.pos) into v_items from (
      select b.nr as bag, 0::bigint as pos, E'\n' || (b.bag ->> 'size') as txt
        from jsonb_array_elements(new.items -> 'bags') with ordinality b (bag, nr)
      union all
      select b.nr, c.nr, (c.line ->> 'n') || 'x ' || (c.line ->> 'name')
             || case when (c.line ->> 'melt')::boolean then ' (Soft Melt)' else '' end
        from jsonb_array_elements(new.items -> 'bags') with ordinality b (bag, nr),
             jsonb_array_elements(b.bag -> 'lines') with ordinality c (line, nr)
      union all
      select 1000, e.nr, case when e.nr = 1 then E'\n' else '' end || (e.extra ->> 'text')
        from jsonb_array_elements(coalesce(new.items -> 'extras', '[]')) with ordinality e (extra, nr)
    ) l;
  exception when others then
    v_items := null;
  end;

  perform net.http_post(
    url := 'https://api.resend.com/emails',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'User-Agent', 'shop-mail/1.0',
      'Authorization', 'Bearer ' || trim(v_key)),
    body := jsonb_build_object(
      'from', 'Buhu Bakery <onboarding@resend.dev>',
      'to', jsonb_build_array(v_to),
      'subject', case when v_big then format('Aafrag für %s Cookies: %s, %s', v_count, v_name, v_day)
        else format('Neui Bstellig %s: %s, %s', new.id, v_name, v_day) end,
      'text', concat_ws(E'\n',
        case when v_big then format('Grossi Bstellig %s vo %s: %s Cookies. Bitte aanäh oder absäge.', new.id, v_name, v_count)
          else format('Neui Bstellig %s vo %s', new.id, v_name) end,
        'Abhole: ' || v_day,
        'Total: CHF ' || to_char(new.total, 'FM99990.00'),
        left(v_items, 5000),
        case when new.note <> '' then E'\nEs hät e Bemerkig debi.' end,
        case when v_big then E'\nAanäh oder absäge, d’Antwort isch scho parat: ' else E'\nKontakt aluege und bstätige: ' end || 'https://buhubakery.ch/admin/')),
    timeout_milliseconds := 10000);
  return new;
exception when others then
  -- Eine Bestellung darf nie an der Mail scheitern
  raise warning 'shop_mail_new_order: %', sqlerrm;
  return new;
end $$;

revoke all on function public.shop_mail_new_order() from public, anon, authenticated;

drop trigger if exists shop_orders_mail on public.shop_orders;
create trigger shop_orders_mail after insert on public.shop_orders
  for each row execute function public.shop_mail_new_order();
