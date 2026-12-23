# Datenbank für Shop und Admin

`shop.sql` legt drei Tabellen an: `shop_orders` (Bestellungen), `shop_settings` (Kalender und
Einstellungen, für alle lesbar, darum nichts Privates hineinschreiben) und `shop_admins` (wer hinein darf).

## Einmalig einrichten (Supabase-Dashboard)

1. **SQL Editor**: Inhalt von `shop.sql` einfügen und auf Run klicken.
2. **Authentication > Users > Add user**: Laura mit E-Mail und einem Startpasswort anlegen, «Auto Confirm User» an.
   Hat sie dort schon ein Konto, entfällt dieser Schritt.
3. **SQL Editor**: Laura freischalten (E-Mail anpassen):
   `insert into public.shop_admins select id from auth.users where email = 'LAURAS E-MAIL';`
4. **Authentication > Passkeys**: einschalten. Name `BuhuBakery`, Relying Party ID `buhubakery.ch`,
   Origins `https://buhubakery.ch`. Die ID später nicht mehr ändern, sonst gelten die Passkeys nicht mehr.
5. **Project Settings > API Keys**: Project URL und publishable key in `shop-daten.js` eintragen.
   Nie den secret key.
6. Laura öffnet `buhubakery.ch/admin`, meldet sich einmal mit dem Passwort an und tippt auf «Passkey iirichte».

Passkeys sind bei Supabase noch als experimentell markiert. Die Anmeldung mit Passwort bleibt darum als Ausweg.
