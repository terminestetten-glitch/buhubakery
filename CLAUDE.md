# BuhuBakery – Projekt-Notizen für Claude

## Wichtig: Arbeitsweise mit dem User
- User hat **keine Programmierkenntnisse**, ist visuell orientiert, spricht Deutsch (Schweiz).
- **Token-sparsam arbeiten**: kurze Antworten, keine langen Erklärungen, wenige grosse Schritte statt vieler kleiner. Der User hat begrenztes Nutzungskontingent.
- Auf Deutsch antworten, einfach erklären, Fachbegriffe vermeiden oder kurz erklären.
- Entscheidungen selbst treffen, nur bei echten Weichenstellungen einfach formulierte Fragen stellen (AskUserQuestion).
- Immer schnell eine visuelle Vorschau bereitstellen (Artifact-Tool).
- **Diese Datei aktuell halten**, wenn sich Entscheidungen ändern.

## Gestaltung (Marc, 24.12.2026) – gilt vor allem, was weiter unten steht

- **Neues Aussehen, von Marc bestellt** («deploy the new design»). Es ersetzt den Schweizer Stil vom 23.12.2026. Shop, `/admin/` und die zwei Google-Seiten teilen sich `design.css` (Farben, Schrift, Knöpfe, Karten, Felder). Farben und Schrift nur dort ändern.
- **Farben:** Seite #FFE79F, Honig #FFB71B, Karten weiss mit dickem Honigrand, Text #3A2612, Links #855000. Honig nie als Schrift auf Weiss. Kein Dunkelmodus.
- **Schrift:** Baloo 2 für Titel, Nunito für Text (beide lokal in `assets/fonts/`). Nichts unter 12 px.
- **Knöpfe** sehen aus wie gestempelt (dunkler Rand, Schatten rechts unten). Pro Bereich nur ein honiggelber Hauptknopf. Alles zum Antippen mindestens 44 px.
- **Bewegung nur ruhig und kurz:** Seitenwechsel, Fenster, ein Cookie fällt in die Tüte. Mit «Bewegung reduzieren» bewegt sich nichts.
- **Buhu fliegt auf der Startseite beim Scrollen mit** (Marc, 31.12.2026; vorher stand er still): Er schrumpft aus dem grossen Bild und gleitet **ohne Sprünge, direkt am Scrollen hängend** durch freie Plätze die Seite hinunter (`beeSpots`, `beeMeasure` in `shop.js`). Text und Knöpfe liegen über ihm. Beim Bestellen fliegt er nicht. Unterwegs tropft Honig auf einige Knöpfe (`beeHoney`), Lauras Bild ist zuerst verschwommen und wird durch den Honiglöffel scharf (`beeSharp`), links neben den Fragen fliegt er ins Logo und wird zum Logo (`.seal`; Marc, 31.12.2026: dort, nicht zuunterst). Neuer Bereich auf der Startseite: dort auch einen Platz eintragen.
- **Die gemalten Bilder** (Café, Laden, Teller am Fenster) gehören zum neuen Design. Die Regel «keine gemalten Ladenbilder» vom 23.12.2026 gilt dafür nicht mehr. Andere nicht ungefragt dazunehmen.
- **Bei jeder neuen Gestaltung prüfen, dass keine Funktion verloren geht** (Marc, 24.12.2026).

### Bestellen (Marc, 25.12.2026)
- Tüte: Cookie-Grösse zuoberst, dann Anzahl, dann Sorten. Die Preisleiste nennt die Grösse.
- Abhole: Tag und Kaffee links, Name und Kontakt rechts, alles auf einem Laptop-Bildschirm. Am Handy passt es ohne Kaffee-Tag ganz auf den Bildschirm; die Bemerkung geht dort erst auf Wunsch auf (`noteOpen`), die Zusammenfassung ist eine Zeile (`sumOpen`).
- Pause: ein Schild hängt auf der Startseite (`pauseHome`), alle Knöpfe führen zu den Cookies statt zur Tüte. Der letzte Stand der Pause wird im Browser gemerkt, damit der offene Laden nicht kurz aufblitzt.
- Die letzte Bestellung bleibt auf dem Gerät (`mine`, `buhu_last`): Tag und Inhalt, **nie Name, Kontakt oder Bemerkung**. Nach der Abholung «Nomal die gliich Tüte?».
- Die gewählte Verpackung sieht man auf der Bestellung (`bagArt`): Tüte, Tüte mit Bändeli, oder offene Box. **Die Geschenkbox ist einfach eine weisse Cookie-Box**, ohne Schleife.
- **Tüte und Verpackung sind gemalt, die Cookies bleiben realistisch.**

### Aufbau
- `index.html`: Startseite und Über mich als fester Text. `shop.js` zeichnet alles beim Bestellen in `#flow`, `shop.css` gestaltet es. Kein Build.
- **Eigene Seiten mit Adresse hinter dem #:** `#sorte-lotus` (eine Sorte), `#tuete`, `#chorb`, `#abhole`, `#merci`, `#ueber-mich`. Der Zurück-Knopf vom Browser funktioniert. `#sortiment`, `#bestellen` und `#froege` sind Stellen auf der Startseite, das alte `#cafe` führt zur Tüte. Neue Seite: `HASHES`, `PAGES` und `TITLES` in `shop.js`.
- **Ablauf in 3 Schritten:** Tüte (Anzahl, Sorten, Cookie-Grösse, Soft Melt) → Chorb (mehrere Tüten, Verpackung) → Abhole (Tag, Kaffee an Kaffee-Tagen, Name, Kontakt).
- Tüten mit 4, 6 oder 12 Cookies, eine Tüte muss voll sein. Sie wächst mit (`fitSize`), bis jemand die Anzahl selber wählt. Was beim Verkleinern keinen Platz hat, kommt zurück (`parked`). «Ein Biss» hat einen Platz mehr, den Buhu füllt und wieder leert (`bonus`). «Misch mer eini» füllt auf. «12+» öffnet 18, 24 und 36 (siehe «Ausbau Admin»), noch mehr: vorbereitete Mail (`requestMail`).
- Tüte und Chorb überleben das Neuladen der Seite, Name und Kontakt werden nicht im Browser gespeichert.
- **Verpackung:** Papiertüte inbegriffen, «Schöni Verpackig» 0.50 / ab 10 Cookies 1.00 / ab 30 Cookies 2.50, Geschenkbox 2.50, pro Bestellung (`PACKAGING`). «Jede Cookie einzeln schön verpackt» 0.50 pro Cookie (`WRAP_PRICE`).
- Kaffee: Cappuccino, Espresso, Kaffee Crème, nur an Kaffee-Tagen. Einwegbecher ist Standard. Kalender: 3 Wochen, danach «Es spöters Datum».
- **Zwei Sprachen:** Züridütsch ist Standard, Umschalter CH / EN. **Jeder neue Text braucht beide:** im HTML `data-en` (Bilder `data-en-alt`, Beschriftungen `data-en-label`), im Skript `t("Züridütsch", "English")`. Admin nur Züridütsch.
- **Handy (bis 760 px):** beim Bestellen eigene Kopfzeile mit Zurück, Preis und Hauptknopf kleben unten. Im Admin liegen die drei Bereiche unten.

## Was das Projekt ist
Website für das Cookie-Business «Buhu Bakery» (Schweiz). Die erste Idee vom User liegt in `docs/idee-skizze.pdf`.
**Hosting:** GitHub Pages über `.github/workflows/deploy.yml`, jeder Push auf `main` ist sofort live. Darum zuerst Vorschau zeigen und auf ein klares Ja warten.

## Preise: Mengenrabatt (User, 04.09.2026)
Prozentual, damit er bei allen Cookie-Grössen stimmt: ab 6 Cookies, bei 4 gibt es bewusst keinen (Marc, 25.12.2026): 6 Cookies 8 % · 12 Cookies 12 % (`BAG_SIZES`).
Auf 5 Rappen gerundet (`round05`). Der Soft-Melt-Zuschlag (0.50) wird **nicht** rabattiert.

## «Ein Biss»-Bonus (User, 04.09.2026)
Bei der kleinsten Cookie-Grösse (`bienli`, 15 g) passt in **jede** Tüte ein Cookie mehr: 5, 7 oder 13 (`extra`, `capOf`).
Jede Tüte merkt sich ihre eigene `cookieSize`.

## Züridütsch bei den Grössen-Namen (User, 04.09.2026)
Die Namen heissen **Mocke (64 g) / Zwei Biss (25 g) / Ein Biss (15 g)** – so vom User
ausdrücklich gewünscht und nach Rückfrage bestätigt. «Handteller», «Zwöi Bissli» und
«Eis Bissli» waren die Vorgänger und sind abgelehnt.
Ich hatte `zwee Biss` / `ei Biss` vorgeschlagen (im Zürichdeutschen ist «Biss» männlich).
Der User will die hochdeutsche Zählform – **nicht nochmal ändern oder ansprechen.**

## Branding
- Logo: **Biene im Geisterkostüm** (Buhu = Geist) mit Kochmütze und Honiglöffel. **Original eingebaut**:
  `assets/logo.png` (720px, extrahiert aus dem Vektor-PDF des Users, Original liegt in `docs/logo.pdf` –
  bei Bedarf kann daraus jede Auflösung neu gerendert werden, PyMuPDF). Wird rund angezeigt (border-radius 50%).
- Slogan (Visitenkarte, Schweizerdeutsch, wörtlich übernehmen):
  «De Schreck isch nur wenns kei meh het, drum bstell en jetzt bevor de Kolleg de letscht wett»
- Sprache: **Züridütsch** für alle UI-Texte (Wunsch des Users). Kein ß.
- Über-mich-Text: vom User geliefert (Züridütsch, mit 🍪 und 🐝🤎), steht wörtlich in index.html – nicht umformulieren.
- Währung: **CHF**.

## Sortiment & Preise
Alles steht zuoberst in `shop.js`.
- **Echte Sorten (vom User)**: Neo Cookies, Lotus (Biscoff), Ovomaltine Classic, Ovomaltine Noir, je mit oder ohne Soft Melt Chärn. Cinnamon Dream (Zimt-Cookie mit Pekannuss) gibt es **nur ohne** (`plainOnly`).
- **Preis = Anzahl × Preis der Cookie-Grösse** (User, 07.08.2026): Mocke 64 g 5.00 · Zwei Biss 25 g 2.00 · Ein Biss 15 g 1.50 (`COOKIE_SIZES`).
- **Soft Melt: +0.50 pro Cookie**, unabhängig von der Grösse. Der Aufpreis muss sichtbar sein.
- Kaffee: Cappuccino 4.80 / Espresso 3.50 / Kaffee Crème 4.00.
- Jeder Cookie ist immer einzeln verpackt, ohne Wahl. Die Aussenverpackung gilt pro Bestellung (siehe Gestaltung). Die Tüten sind **braun** (Kraftpapier) **mit Tragriemli**, nicht weiss (vom User korrigiert).

## Zahlung & Kontakt (vom User, 02.08.2026)
- **TWINT, vor der Abholung**. Die Handynummer für TWINT kommt in der Bestätigungsmail (nicht öffentlich auf der Site).
- Kein Bargeld erwähnt → nur TWINT anbieten.
- **WhatsApp braucht keinen eigenen Link**: Kundinnen haben die Nummer ohnehin aus der Bestätigungsmail (TWINT),
  können also direkt schreiben. Auf der Site nur die E-Mail zeigen.
- **`bestellung@buhubakery.ch` existiert** (vom User bestätigt) – Bestellungen kommen an.

## Sprache: Züridütsch (wichtig!)
Der User hat am 02.08.2026 reklamiert, die Texte seien "ein Mix von Schweizer Dialekten oder manchmal gar
kein Schweizerdeutsch". Alles ist auf **Züridütsch** vereinheitlicht. Beim Schreiben neuer Texte beachten:
- **nur** (nicht "nume" – das ist Bernisch) · **eme** (nicht "emne") · **usser** (nicht "ussert")
- **im Vorus** (nicht "Voruus") · **wiiter wäg als** (nicht "wiiter aus als" – "aus" ist Bernisch für "als")
- **si** statt "sie" · **mer/der** statt "mir/dir" im unbetonten Fall · **Chärn** nicht "Kern"
- **Wie vill** statt "Wieviel" · **bstätige/Bstätigung** statt "bestätigen/Bestätigung"
- **Cookie ist maskulin**: "de Cookie", "Dunkle Schoggi-Cookie", "Wettsch eine wieder use?"
- Der Über-mich-Text stammt wörtlich vom User und bleibt unverändert.

## Allergene (Stand 02.08.2026)
- **Alle Sorten**: Gluten, Eier, Milch (vom User bestätigt) → zentral in `ALLERGY`, nicht pro Sorte wiederholen.
- Privatküche, in der auch Nüsse verarbeitet werden → immer mit erwähnen.
- Pro Sorte zusätzlich (`allergens` in `COOKIES`):
  Neo Cookies = Soja · Lotus = Soja · Ovomaltine Classic/Noir = Haselnuss, Gerstemalz, Soja · Cinnamon Dream = Pekannuss.
- **`mayContain`** ist ein eigenes Feld für Spuren-Warnungen – bewusst getrennt von `allergens`, weil
  "cha enthalte" und "enthaltet" bei Allergien nicht dasselbe heissen.
  Aktuell: **Lotus** enthält weisse Schokolade von Lidl, in der jegliche Nüsse sein können (vom User, 02.08.2026).
- **Haselnuss bei Ovomaltine** steckt in der Schokolade selbst (vom User gemeldet).
- ✅ **Vom User an den echten Verpackungen geprüft und bestätigt (02.08.2026)** – inkl. Soja und Gerstemalz.
  Nicht erneut in Frage stellen. Nur anfassen, wenn der User eine Rezeptur oder einen Lieferanten ändert.
- **Namensänderung**: Die "Oreo"-Sorte heisst neu **"Neo Cookies"** – es sind Neo-Guetzli von Lidl, nicht Oreo.
  Claude hatte zuerst den neutralen Namen "Cookies & Cream" vorgeschlagen (Markenbedenken); der User hat
  "Neo Cookies" ausdrücklich gewünscht. Das ist auch konsistent, da Lotus und Ovomaltine ebenfalls
  nach der Marke benannt sind. **Nicht erneut aufbringen.**
  Die interne `id` bleibt `"oreo"`.

## Haltbarkeit (vom User, 02.08.2026)
- **Ca. 5–6 Tage.** Danach noch geniessbar, aber nicht mehr saftig, sondern eher krümelig.
  Diese ehrliche Formulierung übernehmen, nicht zu "5–6 Tage haltbar" verkürzen.
- **Im Kühlschrank halten sie am längsten und schmecken am besten** – immer mit erwähnen.

## Abholung (vom User, 02.08.2026)
- **Ort**: Dübendorf. Genaue Adresse gibt's erst nach der Bestellung (bewusst so).
- **Abhol-Tage**: grundsätzlich **jeden Tag** – der Kalender lässt bewusst jeden Tag zu.
- **Vorlaufzeit**: mindestens 2 Tage.
- **Kaffee-Tage**: Sonntag ist fix (`week` in `shop.js` und im Admin). Weitere Tage hängen vom Job des Users ab
  und werden bei Bedarf pro Datum im Admin-Panel gesetzt.
- **Offen**: an welchen Tagen kann man *ohne* Kaffee abholen?

## Google / SEO (Marc, 23.12.2026)
- Ziel: bei Google möglichst weit oben, wenn jemand den Namen, «Cookies» oder «Dessert» in Zürich sucht.
- **Titel, Beschreibung und die zwei Zusatzseiten sind bewusst Hochdeutsch**, weil so gesucht wird.
  Der Shop selber bleibt Züridütsch.
- Zusatzseiten: `cookies-bestellen/` und `dessert-zuerich/`, Gestaltung in `seiten.css`.
  **Preise, Rabatte, Sorten und Allergene stehen dort nochmals als Text** – bei Änderungen in
  `COOKIES`, `COOKIE_SIZES`, `BAG_SIZES` oder bei der Verpackung dort und beim `priceRange` im JSON-LD der Startseite nachziehen.
- **Keine `Product`-Einträge im JSON-LD der Startseite** (31.12.2026): Google meldete sie als Fehler. Google will sie nur auf Seiten mit einem einzigen Produkt.
- **`en/` ist die englische Google-Seite** (31.12.2026), das Gegenstück zu `cookies-bestellen/` (per `hreflang` verbunden). Preise, Sorten und Allergene stehen auch dort: immer beide nachziehen. Ihre Links öffnen den Shop auf Englisch.
- Buhu auf der Startseite: Handys laden `buhu-baker-640.webp`. Wird Buhu neu gezeichnet, beide Dateien ersetzen.
- Neue Seite → auch in `sitemap.xml` eintragen. Teilen-Bild: `assets/teilen.jpg`.
- Keine Strasse in den strukturierten Daten (Adresse ist bewusst nicht öffentlich), keine erfundenen Bewertungen.

## Offene Punkte (beim User nachfragen, wenn passend)
2. Kontakt: Bestell-Mail ist bestellung@buhubakery.ch – **Postfach existiert** (vom User bestätigt).
   **Kein Instagram** (User hat keins, Stand 02.08.2026) → im Footer/Design nicht anbieten. WhatsApp noch offen.
   **Impressum (vom User, 02.08.2026)**: Laura Blessing, Dübendorf, bestellung@buhubakery.ch.
   Anmerkung: Der User will die genaue Adresse bewusst nicht öffentlich zeigen. Für den Schweizer Online-Handel
   verlangt UWG Art. 3 Abs. 1 lit. s aber Name **und** vollständige Adresse inkl. Strasse. Einmal darauf hingewiesen –
   Entscheid liegt beim User; nicht bei jeder Gelegenheit erneut aufbringen.
3. **Domain: erledigt.** buhubakery.ch läuft über GitHub Pages, DNS bei GoDaddy zeigt korrekt.
4. Fotos für Über-mich: **erledigt** – `assets/laura.jpg` ist eingebunden.
5. Datenschutz-Seite fehlt noch (Impressum steht im Footer). Bestellungen (Name, Kontakt) werden seit der Anbindung in Lauras Datenbank gespeichert.
6. **Go-Live: ERLEDIGT (02.08.2026).** Die Site läuft live auf https://buhubakery.ch.
   Repo ist öffentlich, Pages-Source = "GitHub Actions", Custom Domain gesetzt,
   **Enforce HTTPS aktiv** (`https_enforced: true`, http → https 301). DNS bei GoDaddy zeigt korrekt.
   Deploy passiert automatisch bei jedem Push auf `main` – nichts mehr manuell nötig.

## Admin für Laura (23.12.2026) – gilt vor älteren Angaben zu «kein Backend» und zum alten Admin-Panel
- `/admin/` (und `/login/`, leitet weiter): Bestellungen, Kalender, Einstellungen. Anmeldung mit Passkey über Supabase (Lauras Konto, dieselbe Datenbank wie die Buchhaltung). Das alte Admin-Fenster in `index.html` samt Passwort-Hash ist weg.
- `admin/daten.js` spricht mit der Datenbank, `admin/admin.js` zeichnet die Seite. `shop-daten.js` enthält Adresse und öffentlichen Schlüssel für Shop und Admin. Einrichtung und Rechte: `datenbank/README.md`, `datenbank/shop.sql`.
- **Der Shop liest** Kalender, Vorlauf, Ausverkauftes, Pause und «Bald neu» aus der Datenbank (`shop`, `loadSettings`). Ohne Verbindung gelten die Werte in `shop.js`; sie müssen gleich sein wie `DEFAULTS` in `admin/admin.js`.
- **Bestellung:** Name und Kontakt sind Pflicht. «Abschicke» speichert zuerst (`placeOrder`), dann öffnet sich die Mail. Die Mail bleibt, weil Laura sonst nichts von einer neuen Bestellung merkt, und als Ausweg, wenn die Datenbank nicht antwortet. Für Laura sind die Angaben immer auf Züridütsch.
- Texte aus Bestellungen immer als reinen Text einsetzen (`el()`), nie mit `innerHTML`.
- Die Einstellungen kann jeder lesen: keine Adresse und keine TWINT-Nummer hineinschreiben.

## Rezeptrechner im Admin (Marc, 24.12.2026)
- Bereich «Rezept» in `/admin/`: Rezepte mit Anzahl Cookies eintragen, danach rechnet die Seite die Mengen für jede Anzahl um.
- **Kundinnen dürfen die Rezepte nie sehen.** Sie stehen nur in der Tabelle `shop_recipes` (`datenbank/rezepte.sql`), lesbar nur für `shop_admins`. **Nie ein echtes Rezept in den Code, in diese Datei oder in einen Pull Request schreiben:** Repo und Website sind öffentlich.
- Gerundet wird nur bei der Anzeige: Gramm ganz (unter 10 g auf 0.1), Löffel und Stück als Bruch, mit «ca.», wenn es nicht genau aufgeht.

## Ausbau Admin (Marc, 25.12.2026)
- **Back-Tisch pro Tag:** eine Zeile pro Sorte, eine Spalte pro Grösse, Haken wenn gebacken. Der Haken merkt sich die Mengen (`secret.baked`): kommt eine Bestellung dazu, geht er weg und «8 scho bache» steht da.
- **Eine Zeile pro Bestellung mit dem einen nächsten Schritt** (`nextStep`): Bstätige → Isch zahlt → Isch abgholt (erst am Abholtag). Antippen zeigt alles andere. Nach «Bstätige» und «Absäge» ist die Nachricht in der Sprache der Kundin parat, Laura schickt sie selber.
- **Adresse und TWINT-Nummer** stehen in `shop_private`, lesbar nur für `shop_admins`. Nie in `shop_settings`, nie in den Code.
- **Grosse Bestellungen:** ab 18 Cookies in der ganzen Bestellung (`BIG` in `shop.js` und `admin/admin.js`, 18 in `shop.sql` und `bestell-mail.sql`) ist es eine Aafrag. Laura nimmt an oder sagt ab. Vorher zählt sie nicht beim Backen, aber beim Tageslimit. 18, 24 und 36 haben den Rabatt der 12er-Tüte.
- **Tageslimit:** aus, bis Laura es einschaltet (`limitOn`, `dayLimit`, mindestens 18). Die Datenbank prüft es beim Abschicken, der Shop erfährt nur, welche Tage voll sind (`shop_full_days`).
- **Rezeptrechner:** Jedes Rezept kann eine Grösse haben (`gram`), andere Grössen werden nach Gewicht umgerechnet. Ohne Grösse rechnet er wie früher.
- **Live seit 25.12.2026** (Marcs Ja), die Datenbank ist nachgeführt. Bei künftigen Änderungen an den SQL-Dateien: zuerst die Datenbank, dann die Website.

## Website-Check (Marc, 31.12.2026)
- **Keine doppelten Bestellungen:** `orderKey()` gibt der gleichen Bestellung immer den gleichen Schlüssel (`p_items.key`), die Datenbank gibt dann die alte Nummer zurück. Sie lehnt auch kaputte Bestellungen, Ausverkauftes (`sold_out`) und mehr als 6 pro Stunde vom gleichen Kontakt ab.
- Klappt das Speichern nicht, steht auf der letzten Seite «No nöd abgschickt», nie «Merci».
- **Die Preise stehen auch in `PRICES` in `admin/admin.js`.** Der Admin warnt, wenn das Total einer Bestellung nicht stimmt.
- Einstellungen speichert der Admin immer auf dem frisch gelesenen Stand (`save`), damit zwei Geräte sich nicht überschreiben.
- Pausentext auf Englisch: `pausedTextEn`. Die Abholzeit wird nach der Bestellung per Nachricht abgemacht.
- `404.html` für falsche Adressen. `deploy.yml` lässt `CLAUDE.md`, `docs/` und `datenbank/` beim Veröffentlichen weg.
- Der Browser behält Dateien 10 Minuten: ein neues `shop.js` muss mit einem alten `index.html` laufen.

## Verwaltung unter /verwaltung/ (Marc, 25.12.2026)
- Lauras Buchhaltung, Lager und Produktion laufen unter `/verwaltung/`. **Der Ordner wird erzeugt, nie hier ändern:**
  Quelle ist das Repo `MarcHonegger/buhubakery-admin`, kopiert mit `veroeffentlichen.sh`. Texte dort sind Hochdeutsch.
- Gleiche Datenbank und gleiche Anmeldung wie `/admin/`. Nicht verlinken und nicht in `sitemap.xml` eintragen.
