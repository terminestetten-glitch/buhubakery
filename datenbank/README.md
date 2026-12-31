# Datenbank für Shop und Admin

`shop.sql` legt vier Tabellen an: `shop_orders` (Bestellungen), `shop_settings` (Kalender und
Einstellungen, für alle lesbar, darum nichts Privates hineinschreiben), `shop_private` (Adresse, TWINT-Nummer und Haken vom
Back-Tisch, liest nur der Admin) und `shop_admins` (wer hinein darf).

## Einmalig einrichten (Supabase-Dashboard)

Gewählt am 23.12.2026: dieselbe Datenbank wie die Buchhaltung (`buhubakery-admin`), im Supabase-Konto von Laura.

0. **Authentication > Sign In / Providers**: «Allow new users to sign up» ausschalten. In der Buchhaltung darf jedes
   angemeldete Konto alles sehen, und mit dem Shop wird die Adresse der Datenbank öffentlich. Erst danach Schritt 5.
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

## Mail an Laura bei jeder neuen Bestellung

Kostenlos über Resend (3000 Mails im Monat, höchstens 100 am Tag). Ohne eigene Domain schickt Resend nur an die
Adresse des Resend-Kontos. Das genügt hier, weil nur Laura diese Mails bekommt.

1. **SQL Editor**: Inhalt von `bestell-mail.sql` einfügen und auf Run klicken.
2. Laura eröffnet bei resend.com ein Konto **mit derselben E-Mail wie im Admin** und erstellt einen API Key («Sending access»).
3. **Integrations > Vault > Add new secret**: Name `shop_resend_key`, als Secret den Schlüssel. Er gehört nie in den Code.

Kommt keine Mail: im SQL Editor `select status_code, content, error_msg from net._http_response order by created desc limit 5;`
(Antworten bleiben sechs Stunden gespeichert).

## Rezepte im Admin

`rezepte.sql` legt die Tabelle `shop_recipes` an. Einmal nach `shop.sql` im SQL Editor ausführen.
Nur wer in `shop_admins` steht, kann die Rezepte lesen oder ändern. Soll noch jemand hinein: Konto wie in
Schritt 2 anlegen und wie in Schritt 3 freischalten. Diese Person sieht dann den ganzen Admin.

## Ausbau vom 25.12.2026 (Back-Tisch, Tageslimit, grosse Bestellungen)

**Zuerst die Datenbank, dann die Website:** `shop.sql`, `rezepte.sql` und `bestell-mail.sql` nochmals im SQL Editor
ausführen, in dieser Reihenfolge. Bestehende Bestellungen, Rezepte und Einstellungen bleiben. Der alte Shop und der
alte Admin laufen damit normal weiter.

## Ausbau vom 31.12.2026 (keine doppelten und keine kaputten Bestellungen)

**Zuerst die Datenbank, dann die Website.** Im SQL Editor nacheinander ausführen:
`shop.sql` von hier, dann `03_bestellungen_buchen.sql` und `04_produktion.sql` aus dem Repo `buhubakery-admin`.
Alles Bestehende bleibt, und die alte Website läuft damit normal weiter.
