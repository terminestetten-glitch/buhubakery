# BuhuBakery – Projekt-Notizen für Claude

## Wichtig: Arbeitsweise mit dem User
- User hat **keine Programmierkenntnisse**, ist visuell orientiert, spricht Deutsch (Schweiz).
- **Token-sparsam arbeiten**: kurze Antworten, keine langen Erklärungen, wenige grosse Schritte statt vieler kleiner. Der User hat begrenztes Nutzungskontingent.
- Auf Deutsch antworten, einfach erklären, Fachbegriffe vermeiden oder kurz erklären.
- Entscheidungen selbst treffen, nur bei echten Weichenstellungen einfach formulierte Fragen stellen (AskUserQuestion).
- Immer schnell eine visuelle Vorschau bereitstellen (Artifact-Tool).
- **Diese Datei aktuell halten**, wenn sich Entscheidungen ändern.

## Gestaltung (Marc, 23.12.2026) – gilt vor allem, was weiter unten steht

- **Schweizer Stil mit Buhu-Farben:** Honiggelb `--honey` #ffb71b, Schwarz, Weiss. Eine Schrift (Inter, lokal), linksbündig, festes Raster, eckige Kanten, keine Verläufe oder Schatten. Kein Dunkelmodus. Honiggelb nie als Schriftfarbe auf Weiss (zu wenig Kontrast).
- **Keine Animationen** (Marc, 23.12.2026: «massiv overkill», «remove the crazy animation»). Der Gang durch die Tür ist weg, auch Buhu steht still. **Nicht wieder einbauen.**
- **Ganze Seite neu gestaltet** (Marc, 23.12.2026: «10/10 page designed by a professional web agency», danach «you can do better»). Die rote Fassung mit dem Ladenbild ist verworfen. Aufbau: grosser Buhu auf Honiggelb (`.hero`, der Geist passt zum «Schreck») → fünf Sorten als farbige Plakate mit «I d’Tüte» (`POSTER`) → Bestellen → «So gaht’s» → Laura → Fröge → «de letscht» Cookie auf Schwarz (`.last`).
- **Die Tüte füllt sich sichtbar** (`renderTray`): ein Kreis pro Platz, antippen nimmt den Cookie wieder raus. Das ersetzt das anklickbare Café.
- **Keine generierten Laden- oder Café-Bilder** (Marc, 23.12.2026: «remove the ai generated bakery image»). Café-Bild, Ladenbild und die Saison-Deko samt Feiertags-Auswahl im Admin sind weg. Nicht wieder einbauen. Geblieben sind Buhu, die fünf Cookies und die Verpackungen.
- **Verpackung kostet extra** (Marc, 23.12.2026): Papiertüte inbegriffen, «Schöni Verpackig» 0.50 / ab 10 Cookies 1.00 / ab 30 Cookies 2.50, Geschenkbox 2.50. Gilt pro Bestellung (`PACKAGING`, `state.pack`), Auswahl im letzten Schritt.
- **Bestellen beginnt bei den grossen Cookies** (Marc, 23.12.2026: «we skip the big 4 cookies»). «Jetzt bstelle» führt zu den Plakaten (`#sortiment`), «Zur Tüte» legt genau diesen Cookie als ersten in die Tüte und führt nach unten (Marc, 23.12.2026). Die restlichen wählt man direkt unter der Tüte (`.picks`), ohne wieder hochzuscrollen. Scrollt man weg, zeigt unten eine Zeile (`.bag-bar`), wie voll die Tüte ist. Tippt man oben einen Cookie an und die Tüte ist voll, wächst sie (4 → 6 → 12, `autoSize`, `fitSize`).
- **Grösse wechseln macht die Tüte nie kaputt** (`changeCookieSize`): eine volle Tüte bleibt voll, den Extra-Platz bei «Ein Biss» füllt Buhu und nimmt ihn beim Zurückwechseln wieder raus (Marc, 23.12.2026: «sometimes break the input»).
- **Mehr als 12 Cookies: «Uf Aafrag»** (Marc, 23.12.2026), ohne Preis, öffnet eine vorbereitete Mail (`requestMail`).
- **Jeder Cookie einzeln schön verpackt** (Marc, 23.12.2026) ist ein eigener Schalter im letzten Schritt (`WRAP`, `state.wrap`), CHF 0.50 pro Cookie extra (Marc, 23.12.2026).
- **Handy:** nur eine Kopfzeile (Tüte, Sprache, Menü-Knopf), Plakat-Knopf neben dem Bild, Hover-Farben nur mit Maus, kein Zoom beim schnellen Tippen.
- **Danach 3 Schritte:** 0 Tüte (Grösse, Anzahl, Soft Melt) → 1 Abhole (+ Kaffee) → 2 Schicke. Die Schrittnamen oben sind anklickbar. Kommt ein Schritt dazu oder weg: `STEPS`, `missing`, `data-step`, `render` und `updateBuhu` nachziehen.
- **Jeder Sprung zur Tüte landet auf dem Titel** «Bau dir dini Cookie-Tüte» (`#cafe`), nie darunter (Marc, 23.12.2026).
- **Zwei Sprachen** (Marc, 23.12.2026): Umschalter CH / EN ganz oben rechts, Züridütsch ist Standard, die Wahl bleibt gespeichert. **Jeder neue Text braucht beide Sprachen:** im HTML mit `data-en` (Bilder `data-en-alt`, Beschriftungen `data-en-label`), im Skript mit `t("Züridütsch", "English")`. Auch die Bestell-Mail wechselt die Sprache. Admin und die zwei Google-Seiten bleiben, wie sie sind.
- Sorten, Ablauf, Über mich und Fröge stehen offen auf der Seite. «Bald neu» steht bei den Sorten.
- `seiten.css` hat denselben Stil. Farben und Schrift immer an beiden Orten ändern.

## Vereinfachung (Marc, 23.12.2026) – gilt weiterhin, ausser die Schrittzahl oben

- **Bestellen: eine Frage aufs Mal**, 5 Schritte (`state.step`, `goStep`, `missing`): Grösse → Anzahl → Sorten → Abholtag (+ Kaffee an Kaffee-Tagen) → Kontrolle. «Wiiter» geht erst, wenn der Schritt fertig ist; sonst sagt Buhu, was fehlt. Kein Akkordeon, keine fixe Leiste, kein Zoom mehr.
- **Buhu bleibt an der Seite** (`.guide`) und hilft in jedem Schritt; auf dem Handy klebt er unter der Kopfzeile. Er fliegt nicht mehr herum. «Buhu, misch du!» füllt die Tüte auf.
- **Weniger Auswahl:** Tüten mit 4, 6 oder 12 Cookies (Ein Biss: je einer mehr). Weg sind XXS, XS, L und Sonderbestellung 13–30. Soft Melt gilt für die ganze Tüte. Kaffee: Cappuccino, Espresso, Kaffee Crème. Einwegbecher ist Standard, eigener Becher ist ein Schalter. Kalender: 3 Wochen, darüber hinaus «Es spöters Datum».
- **Preise und Rabatte sind unverändert.** Eine Tüte muss voll sein.
- Kaffee gibt es nur mit gewähltem Kaffee-Tag. Der Knopf «Kafi-Tag simuliere» ist weg, weil Kundinnen damit an falschen Tagen bestellen konnten.

## Aktueller Stand des Designs (16.12.2026)

- Der ursprüngliche Logo-Export bleibt als Favicon erhalten. Im Kopfbereich stehen der Aquarell-Buhu, der Slogan und der animierte Buhu neben zwei Cookies am Caféfenster (`assets/window.webp`). Die Cookie-Fotos selbst sind nicht im Projekt. Die Schriften Fraunces, DM Sans und Caveat liegen mit ihren Lizenzen in `assets/fonts/`.
- Buhu ist eine kleine, rund gezeichnete Biene mit einem weissen Gespensterkostüm und einer Kochmütze (`assets/buhu-baker.webp`). Die Streifen und die durchscheinenden Flügel bleiben sichtbar.
- Hinter der Tür liegt das interaktive SVG-Café mit Buhu, Regal, Vitrine und Tüte. Die fünf Sorten und weitere Aquarelle sind als 3×3-Raster in `assets/menu.webp` angeordnet. Das Café ist ein Aquarell (`assets/cafe.webp`). Die anklickbaren Etiketten und Cookies liegen als SVG darüber. Die Positionen in `shelfLabels` und `VITRINE_POS` beziehen sich auf die Zeichenfläche 1200 × 660. `assets/cafe-details.webp` enthält die Tüte, die Kaffeemaschine, den Weihnachtsbaum und die Geschenkbox. In der vergrösserten Ansicht auf dem Handy kann man wischen oder über die Knöpfe unter dem Bild zum jeweiligen Bereich springen.
- Sortiment und Über mich öffnen sich über die Navigation. Im Sortiment zeigt ein Klick auf eine Sorte die Zutaten, Allergene und Varianten.
- Ab 1024 px stehen das interaktive Café und die fünf Bestellschritte nebeneinander. Auf kleineren Bildschirmen steht das Café über den Schritten. Die Zusammenfassung folgt darunter. Die Tasche im Header zeigt die Stückzahl der bestellten Cookies und Kaffees an.
- Bei einer Sonderbestellung bleibt Schritt 2 bis zur Mengenwahl offen. Die Verpackung lässt sich auch über die Zusammenfassung ändern. Für eine weitere Tüte beginnt die Auswahl wieder bei Schritt 1.
- Beide Mail-Links übernehmen die Bemerkung direkt beim Tippen. `dateKey()` hält den Kalendertag lokal, damit er beim Umrechnen auf UTC nicht verrutscht.
- Die Fröge lassen sich einzeln aufklappen. Der Admin-Zugang ist im Footer. Die früheren Angaben zu Abständen, Reihenfolge und Gestaltung weiter unten dokumentieren die Vorgeschichte.

## Was das Projekt ist
Website für das Cookie-Business "BuhuBakery" (Schweiz). Konzept laut Skizze des Users
(`docs/idee-skizze.pdf`): **Die Website ist ein illustriertes Café.**
- Theke mit Cookie-Vitrine, "Buhu Bakery"-Schild, Lampen, Bogenfenster, Tisch + Hocker, Herzballons.
- **Build your own box**: Im Packaging-Regal rechts Boxgrösse wählen (XXS=1, XS=2, S=4, M=6, L=9, XL=12; ab 13 = "Sonderbstellig" mit Zahlenfeld 13–30), dann Cookies aus der Vitrine in die Box packen (Box füllt sich sichtbar auf dem Tisch; Cookie in der Box antippen = wieder entfernen; bewusst KEINE Flug-Animation – User wollte das nicht).
- **Volli Box gaht zue**: sobald alli Plätz bsetzt sind, wird d'Box uf em Tisch zuegmacht (Deckel + Honig-Bändeli + "Voll! 🎉"). Atippe macht si wieder uf (`boxPeek` in index.html), s'letschte Cookie iiglegt macht si automatisch wieder zue.
- **Mehrere Boxen pro Bestellung**: Knopf "+ No e Box drzue" legt die aktuelle Box in die Bestellung (Stapel erscheint neben der offenen Box auf dem Tisch), ×-Knopf in der Zusammenfassung entfernt sie wieder.
- **Kaffee auch über die COFFEEMENU-Tafel in der Szene antippbar** (jede Zeile = 1× bestellen).
- **Handy geht jetzt au im Hochformat** (Wunsch hat sich geändert): kei Dreh-Overlay meh, d'Szene het kei `min-width` meh und skaliert uf jedi Breiti, ohni dass me was verschiebe muss.
- **Jede Sorte in 2 Varianten**: "eifach so" oder "mit Soft Melt Chärn" (flüssiger Kern, im Bild als oranger Punkt). Umschalter-Chips über der Szene bestimmen, welche Variante beim Antippen in der Vitrine gilt; in der Liste hat jede Sorte zwei Zähler.
- **Kaffee nur an Abhol-Tagen**: Kaffeemaschine + COFFEEMENU (Americano, Cappuccino, Schale, Espresso, Kaffee Crème) erscheinen nur an konfigurierten Tagen (`CONFIG.coffeeDays` in index.html, 0=So…6=Sa; aktuell Fr+Sa als Platzhalter). Es gibt einen "Kafi-Tag simulieren"-Vorschau-Button.
- **Becher-Wahl bei Kaffee**: Wenn Kaffee im Warenkorb ist, muss gewählt werden: eigener Becher mitbringen ♻️ oder Einweg. Ohne Wahl bleibt der Bestell-Knopf gesperrt.
- Bestellung = mailto-Link mit fertig ausgefüllter Bestellübersicht (kein Backend!).
- **Buhu (Café-Mitarbeiter) fliegt jetzt zwüsche de Schritt-Punkte** (Flügel flügle schneller während em Flug, Sprächblase blendet us), staht standardmässig im Gang hinter de Theke (zwüsche Theke-Deckfläche und Ablagefläche mit de Kaffimaschine – wie en Mitarbeiter hinter em Tresen).
- **Becher-Frag jetzt über Buhu**: sobald Kafi im Warenkorb isch und kei Becher gwählt, fragt Buhu direkt i de Sprächblase ("eigene Becher ♻️" oder "bruch eine") – nöd nur über d'Chips im Panel.
- **Schritt-Uflüchte**: s'passendi Bedienelement pulsiert sanft, je nach dem was Buhu grad vorschlaht (Regal → Vitrine → Kafi-Menü/Maschine → Kalender-Panel bi Schritt 4).
- **Ruum-Perspektive**: Rückwand goht bis y=300, dedrunter en tüüfe Bodä (300–660) mit Diele wo uf de Fluchtpunkt (620, 262) zuelaufed, plus Quer-Fuge wo nach hinde enger werded. Alles isch nach Tüefi gstaffelet: Ablagi hinde (Bodä y≈350) → Buhu im Gang → Theke vorne (Deckflächi y≈404) → Tisch/Höckerli. Fänschter und Regal ghöred a d'Rückwand und dörfed nöd under y=300 abeglange.
- **Boxe wieder bearbeite**: jedi zuegleiti Box i de Zämefassig het en ✏️-Knopf (`editSavedBox`) wo si zrugg uf de Tisch holt.
- **Variante-Wahl au i de Szene**: d'Chips "eifach so" / "mit Soft Melt Chärn" sind zuesätzlich direkt a de Vitrine (`#g-variant-scene`). Bi Sorte mit `plainOnly` (Cinnamon Dream) erschiint es "nur eifach"-Schildli, wenn Soft Melt gwählt isch.
- **Theke isch als echte 3D-Blockform gezeichnet**: sichtbari Deckfläche (Tischplatte-Trick, gliich wie bi de Box-Deckel) + Front mit iibauter Glasvitrine (Cookies liege dinne i re Reihe, nöd meh als separati Vitrine obe druf). D'Ablagefläche hinter de Theke het de gliiche Trick für iri Platte.

## Seitenaufbau: Café zuerst (User, 07.08.2026)
Der User fand, es käme zu viel VOR dem Café. Gemessen: **2165 px Scrollen** bis zur Szene.
Umgestellt auf Vorschlag 1 + 4:
- **Café direkt nach dem Hero** – jetzt bei **654 px**, also ohne Scrollen sichtbar.
- **Bedienelemente stehen UNTER der Szene** (`.scene-controls`): «So gaht's», Varianten-Chips,
  Cookie-Grössen-Chips. Vorher standen sie darüber.
- **Sortiment-Sektion wanderte unter das Café**, vor «Über mich».
- **Cookie Mood ist komplett entfernt** (Chips, `state.mood`, `moods` in COOKIES,
  `.mood-match`-Hervorhebung, Badge). Auf Wunsch des Users.
- **Fixe Schritt-Leiste unten** (`#step-bar`, `updateStepBar()`): zeigt aktuellen Schritt,
  Füllstand und Preis, plus Knopf zur Bestellung. Erscheint erst, wenn eine Grösse gewählt
  ist. `body.has-step-bar` schiebt den Admin-Knopf hoch und gibt unten Platz.

## Preise: Mengenrabatt (User, 04.09.2026)
Der alte Rabatt war in Franken hinterlegt (0/0.50/0.50/1.00/0.50/4.00) und passte nur zum
4-Franken-Cookie. Jetzt **prozentual**, damit er bei allen drei Cookie-Grössen stimmt:
XXS 0 % · XS 0 % · S 5 % · M 8 % · L 10 % · XL 12 % · Sonderbestellung 15 %.
Auf 5 Rappen gerundet (`round05`). Der Soft-Melt-Zuschlag (0.50) wird **nicht** rabattiert.

## «Ein Biss»-Bonus (User, 04.09.2026)
Bei der kleinsten Cookie-Grösse (`bienli`, 15 g) passt in **jede** Tüte ein Cookie mehr:
XXS 2 · XS 3 · S 5 · M 7 · L 10 · XL 13. Umgesetzt über `capBonus()` / `capOf(key)`;
`boxCols()` bekommt ebenfalls +1, weil die Minis kleiner sind. Wechselt man von 15 g auf
eine grössere Cookie-Grösse, schneidet `trimOverflow()` den überzähligen Cookie weg.
Gespeicherte Tüten merken sich ihre eigene `cookieSize` – `boxCapacityOf` und `boxTitle`
rechnen darum mit **deren** Grösse, nicht mit der gerade gewählten.

## Sortiment und Über mich sind eingeklappt (User, 04.09.2026)
Beide Sektionen stehen auf `hidden` und öffnen sich erst über den Link in der Navigation
(nochmal klicken = wieder zu, dazu ein «Zuemache ✕»-Knopf oben rechts). Ziel: sofort beim
Café landen. Café liegt dadurch bei **587 px**.
**Wichtig:** Die Navigation war auf dem Handy `display:none`. Da sie jetzt der einzige Weg
zu diesen Sektionen ist, wird sie dort als schmale, seitlich scrollbare Zeile unter der
Marke angezeigt – nicht wieder ausblenden.

## Züridütsch bei den Grössen-Namen (User, 04.09.2026)
Die Namen heissen **Mocke (64 g) / Zwei Biss (25 g) / Ein Biss (15 g)** – so vom User
ausdrücklich gewünscht und nach Rückfrage bestätigt. «Handteller», «Zwöi Bissli» und
«Eis Bissli» waren die Vorgänger und sind abgelehnt.
Ich hatte `zwee Biss` / `ei Biss` vorgeschlagen (im Zürichdeutschen ist «Biss» männlich).
Der User will die hochdeutsche Zählform – **nicht nochmal ändern oder ansprechen.**

## Eine einzige Nummerierung im Café (User, 04.09.2026)
Der User spürte, dass etwas «am Layout oder am Handling als Kunde» stört, konnte es aber
nicht benennen. Ursache: der Kunde traf **zwei konkurrierende Zählungen 1–4**.
Oben eine Anleitung «1. Wähl im Regal … 4. Wähl dis Abholdatum», darunter zwei Entscheide
**ganz ohne Nummer** (Variante, Cookie-Grösse), und dann das Formular, das **wieder bei 1
anfing**. Dazu standen «Wie gross sölled d'Cookies sii?» und «Grössi wähle» direkt
untereinander – beide hiessen «Grössi», meinten aber Verschiedenes (ein Cookie ↔ Tütenfüllung).
Jetzt **eine Leiter mit fünf Schritten**, jeder Entscheid hat genau einen Platz:
1 Wie gross sölled d'Cookies sii? · 2 Wie vill Cookies? · 3 Cookies uswähle (mit den
Varianten-Chips) · 4 Kafi drzue? · 5 Wunsch-Abholtag.
**Beim Aufrufen der Seite muss Schritt 1 offen sein.** Weil die Cookie-Grösse eine
Vorauswahl hat, liess `naturalStep()` zuerst gleich Schritt 2 aufgehen – der Kunde landete
mitten in der Leiter. `cookieSizePicked` merkt sich jetzt, ob der Kunde selbst gewählt hat;
erst dann wird weitergeschaltet.
Die nummerierte Anleitung wurde zu einem kurzen Hinweis (`.steps-hint`), der erklärt, dass
Szene und Formular **dasselbe** tun – auch das war vorher unklar.
**Wichtig:** Kommt ein Schritt dazu oder weg, die Verweise im Text mitziehen
(«bi Schritt 5» im Kafi-Text, «bi Schritt 2» im Füllstand, «Schritt 3 · Cookies uswähle»
in der fixen Leiste) und `naturalStep()` / `stepSummary()` neu indexieren.

## Café als Schritt-für-Schritt (User, 04.09.2026)
Der User fand die Café-Sektion zu lang – sie war **3351 px** (3.3 Bildschirme), weil alle
Schritte gleichzeitig offen standen. Jetzt ein Akkordeon: **nur ein Schritt ist offen**,
die anderen schrumpfen auf eine Zeile mit dem, was gewählt ist
(«S · 4 Cookies · Papiertüte», «4 vo 4 iipackt», «kei Kafi», Datum).
Höhe jetzt **2060 px** am Anfang, ~2400 px mitten im Bestellen.
- `naturalStep()` bestimmt den Schritt aus dem Zustand; wechselt der, springt das
  Akkordeon automatisch mit (`lastAutoStep` verhindert, dass es bei jedem `render()`
  wieder zuschnappt, wenn der User selbst etwas aufgeklappt hat).
- Klick auf einen Kopf öffnet ihn, nochmal Klick schliesst alles (`openStep = -1`).
- `renderSteps()` läuft in `render()` direkt vor `updateStepBar()`.
- Markup: `<h3><button class="step-head">…<span class="step-sum"><span class="step-chev">`,
  Inhalt in `<div class="step-body">`, Zustand über `.panel[data-open]`.

## Englische Texte sind Fehler (04.09.2026)
Die Seite ist durchgehend Züridütsch. Es standen aber noch englische Texte drin, u.a. der
grösste Titel der Seite («Build your own box»), «PACKAGING» am Regal und «COFFEE MENU».
Ersetzt durch «Bau dir dini Cookie-Tüte», «GRÖSSINE» und «KAFI-CHARTE».
**Beim Hinzufügen von Text immer Züridütsch verwenden – auch in der SVG-Szene.**
Noch offen und bewusst stehengelassen: «Pick up & Coffee to go» (3 Stellen) – der User
hat sich dazu nicht geäussert, in der Schweiz aber gängig.

## Branding
- Logo: **Biene im Geisterkostüm** (Buhu = Geist) mit Kochmütze und Honiglöffel. **Original eingebaut**:
  `assets/logo.png` (720px, extrahiert aus dem Vektor-PDF des Users, Original liegt in `docs/logo.pdf` –
  bei Bedarf kann daraus jede Auflösung neu gerendert werden, PyMuPDF). Wird rund angezeigt (border-radius 50%).
- Slogan (Visitenkarte, Schweizerdeutsch, wörtlich übernehmen):
  «De Schreck isch nur wenns kei meh het, drum bstell en jetzt bevor de Kolleg de letscht wett»
- Farbwelt aus dem Logo: Creme #FBF3E4, Greige #CDC1AC, Honig-Orange #F5A11C, Dunkelbraun #2E2015.
- Sprache: **Züridütsch** für alle UI-Texte (Wunsch des Users), Moods auf Englisch (so in der Skizze). Kein ß.
- Über-mich-Text: vom User geliefert (Züridütsch, mit 🍪 und 🐝🤎), steht wörtlich in index.html – nicht umformulieren.
- Währung: **CHF**.

## Technik-Entscheidungen (mit Begründung)
- **Ein einziges statisches `index.html`** (CSS+JS eingebettet): kein Build, keine Abhängigkeiten,
  nichts kann kaputt-updaten, für Laien am wartbarsten. Erst aufteilen, wenn die Seite deutlich wächst.
- **Kein Backend/keine Datenbank**: Bestellung per mailto → keine Datenspeicherung, kein Datenschutz-Albtraum, nichts zu hacken. Security-Oberfläche minimal.
- **Tap statt Drag & Drop** zum Cookie-Hinzufügen: Drag & Drop ist auf Touchscreens unzuverlässig; Cookie "fliegt" stattdessen animiert in die Box (bei `prefers-reduced-motion` ohne Animation).
- **Mobile-first**, beide Farbmodi (hell/dunkel) über CSS-Tokens; die Café-Illustration hat bewusst fixe Farben.
- Szene ist SVG mit klickbaren Elementen; **alle Funktionen gehen zusätzlich über die HTML-Liste darunter** (Barrierefreiheit + kleine Bildschirme). Szene skaliert responsiv (kei horizontales Scrollen meh, kei min-width).
- **Hosting: GitHub Pages** via Workflow `.github/workflows/deploy.yml` (deployt bei Push auf `main`).
  Vorschau während der Arbeit: Claude-Artifact.
- Branch-Konvention: Feature-Branches `claude/...`, Merge nach `main` deployt.

## Sortiment & Preise
- **Echte Sorten (vom User)**: Oreo, Lotus (Biscoff), Ovomaltine Classic, Ovomaltine Noir – je "eifach so" oder "Soft Melt Chärn". Cinnamon Dream (Zimt-Cookie mit Pekannuss) isch **nume als "eifach so"** verfügbar, kei Soft-Melt-Variante (`plainOnly: true` in `COOKIES`). Mood-Zuordnung in `COOKIES` in index.html ist von Claude geraten → bei Gelegenheit bestätigen lassen.
- **Preise (User, 07.08.2026) – Cookies wurden um 1 CHF teurer:**
  Das Preismodell hat sich geändert. Die Tütengrössen haben **keinen festen Preis mehr** –
  gerechnet wird `Anzahl Cookies × Preis der gewählten Cookie-Grösse`.
- **Drei Cookie-Grössen** (`COOKIE_SIZES` in index.html), Namen vom User gewählt:
  | Name | Gewicht | Preis |
  | Mocke | 64 g | 5.00 |
  | Zwöi-Biss | 25 g | 2.00 |
  | Ei-Biss | 15 g | 1.50 |
  Die Chips dafür stehen über der Szene bei den Varianten-Chips. In der Szene werden die
  Cookies mit `cookieScale()` kleiner gezeichnet (Wurzel des Gewichtsverhältnisses, damit
  der 15g-Cookie antippbar bleibt).
- **Soft Melt: +0.50 pro Cookie**, unabhängig von der Grösse. Steht seit 07.08. sichtbar an
  der Zeile («Soft Melt 🤤 +0.50») – vorher war der Aufpreis nirgends erkennbar und der User
  dachte, er würde fehlen.
- `state.cookieSize` wird in gespeicherten Tüten mitgeführt (`savedBoxes[].cookieSize`),
  sonst stimmt der Preis nach dem Zurückholen nicht mehr.
- Kaffee unverändert: Espresso 3.50 / Kaffee Crème 4.00 / Americano 4.20 / Schale 4.50 / Cappuccino 4.80.
- **Verpackung (gebaut, Preise vom User bestätigt 02.08.2026)** – `PACKAGING` in index.html:
  - **Jeder Cookie einzeln verpackt** – immer, keine Wahl. In der Szene als durchsichtiges Säckli um jeden Cookie.
  - **Die ganze Bestellung** kommt in **eine** Aussenverpackung, Wahl gilt **pro Bestellung** (nicht pro Box):
    | Papiertüte | +0.00 | braunes Kraftpapier, schlicht |
    | Schöni Verpackig | **gestaffelt** | gleiche Tüte, mit Bändeli & Bienen-Sticker |
    | Gschänk-Box 🎁 | +2.50 | Box mit Deckel und Schleife |
  - **Staffelung der schönen Verpackung** (User, 02.08.2026): bis und mit L (≤9 Cookies) 0.50,
    darüber 1.00, ab 30 Cookies 2.50. Darum ist `surcharge` eine **Funktion** `(n) => …`, die die
    Gesamtzahl Cookies der Bestellung bekommt – nicht mehr eine Zahl. Wer hier etwas ändert, muss
    `packagingPrice()` benutzen, nie `p.surcharge` direkt.
  - Die Preise auf den Auswahl-Buttons aktualisieren sich in `render()` mit, weil sie von der
    Bestellgrösse abhängen.
  - Die Boxgrösse bestimmt weiterhin nur, wie viele Cookies reinpassen.
  - Achtung: die Tüten sind **braun** (Kraftpapier) **mit Tragriemli**, nicht weiss – vom User korrigiert.
  - **Erst ab 4 Cookies** gibt es überhaupt eine Aussenverpackung (`PACKAGING_MIN_COOKIES`). Bei XXS (1) und XS (2)
    bekommt man die einzeln verpackten Cookies einfach so – keine Wahl, kein Aufpreis, und in der Szene liegen
    sie ohne Tüte auf dem Tisch.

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
- **Alle Sorten**: Gluten, Eier, Milch (vom User bestätigt) → zentral in `ALLERGY_GENERAL`, nicht pro Sorte wiederholen.
- Privatküche, in der auch Nüsse verarbeitet werden → immer mit erwähnen.
- Pro Sorte zusätzlich (`allergens` in `COOKIES`):
  Neo Cookies = Soja · Lotus = Soja · Ovomaltine Classic/Noir = Haselnuss, Gerstemalz, Soja · Cinnamon Dream = Pekannuss.
- **`mayContain`** ist ein eigenes Feld für Spuren-Warnungen – bewusst getrennt von `allergens`, weil
  "cha enthalte" und "enthaltet" bei Allergien nicht dasselbe heissen. Wird kursiv dargestellt.
  Aktuell: **Lotus** enthält weisse Schokolade von Lidl, in der jegliche Nüsse sein können (vom User, 02.08.2026).
- **Haselnuss bei Ovomaltine** steckt in der Schokolade selbst (vom User gemeldet).
- ✅ **Vom User an den echten Verpackungen geprüft und bestätigt (02.08.2026)** – inkl. Soja und Gerstemalz.
  Nicht erneut in Frage stellen. Nur anfassen, wenn der User eine Rezeptur oder einen Lieferanten ändert.
- **Namensänderung**: Die "Oreo"-Sorte heisst neu **"Neo Cookies"** – es sind Neo-Guetzli von Lidl, nicht Oreo.
  Claude hatte zuerst den neutralen Namen "Cookies & Cream" vorgeschlagen (Markenbedenken); der User hat
  "Neo Cookies" ausdrücklich gewünscht. Das ist auch konsistent, da Lotus und Ovomaltine ebenfalls
  nach der Marke benannt sind. **Nicht erneut aufbringen.**
  Die interne `id` bleibt `"oreo"` (Zeichnung `garnish: "oreo"`, `WOB.oreo`, Gradient `dough-oreo`).

## Haltbarkeit (vom User, 02.08.2026)
- **Ca. 5–6 Tage.** Danach noch geniessbar, aber nicht mehr saftig, sondern eher krümelig.
  Diese ehrliche Formulierung übernehmen, nicht zu "5–6 Tage haltbar" verkürzen.
- **Im Kühlschrank halten sie am längsten und schmecken am besten** – immer mit erwähnen.

## Seitenaufbau (Stand 02.08.2026, gebaut)
Reihenfolge: Header → Hero (mit 3 Fakten + 2 CTAs) → Bald-neu-Band → **Sortiment** → Café →
Über mich → Abholig → **Hüfigi Fröge** → Footer.
- **Sortiment** (`#sortiment`): Karten werden aus `COOKIES` generiert und nutzen dieselbe `cookieSVG()`
  wie die Vitrine – eine Änderung an `COOKIES` schlägt automatisch überall durch.
- **Abholig** (`#bestellen`): vier Info-Karten (Wo / Vorlauf / Kafi-Täg / Zahle).
- **Fröge** (`#froege`): Haltbarkeit, Allergene, Verpackung, Grossbestellungen.
- Der Allergen-Text steht **einmal** in `ALLERGY_GENERAL` und wird an drei Stellen eingesetzt
  (Sortiment, Cookie-Liste, FAQ) – dort ändern, nicht im Markup.
- **Über mich**: Foto-Platzhalter zeigt aktuell das Logo. Zum Ersetzen das `<img>` in `.about-photo`
  auf ein echtes Bild zeigen lassen (Kommentar steht im Markup).
  **Erledigt (02.08.2026)**: Das Porträtfoto liegt als `assets/laura.jpg` (900×1200, ~190 KB) und ist eingebunden.
  Der User hatte es als `.heic` abgelegt – das können Browser nicht anzeigen, also mit
  `sips -s format jpeg -Z 1200 … --out laura.jpg` konvertiert. Bei künftigen Fotos gleich vorgehen.
- **Hero hat bewusst KEINE Buttons**: "Bau dir dini Box" / "Was gits?" wurden vom User entfernt, weil sie
  das Logo nach unten gedrückt haben. Das Logo ist der Blickfang. Nicht ungefragt wieder einbauen.

## Abholung (vom User, 02.08.2026)
- **Ort**: Dübendorf. Genaue Adresse gibt's erst nach der Bestellung (bewusst so).
- **Abhol-Tage**: grundsätzlich **jeden Tag** – der Kalender in Schritt 4 lässt bewusst jeden Tag zu.
- **Vorlaufzeit**: mindestens 2 Tage.
- **Kaffee-Tage**: Sonntag ist fix (`CONFIG.coffeeDays: [0]`). Weitere Tage hängen vom Job des Users ab
  und werden bei Bedarf pro Datum im Admin-Panel gesetzt.
- **Offen**: an welchen Tagen kann man *ohne* Kaffee abholen?

## Google / SEO (Marc, 23.12.2026)
- Ziel: bei Google möglichst weit oben, wenn jemand den Namen, «Cookies» oder «Dessert» in Zürich sucht.
- **Titel, Beschreibung und die zwei Zusatzseiten sind bewusst Hochdeutsch**, weil so gesucht wird.
  Das Café selber bleibt Züridütsch.
- Zusatzseiten: `cookies-bestellen/` und `dessert-zuerich/`, Gestaltung in `seiten.css`.
  **Preise, Rabatte, Sorten und Allergene stehen dort nochmals als Text** – bei Änderungen in
  `COOKIES`, `COOKIE_SIZES`, `SIZES` oder bei der Verpackung dort und im JSON-LD im `<head>` nachziehen.
- Neue Seite → auch in `sitemap.xml` eintragen. Teilen-Bild: `assets/teilen.jpg`.
- Keine Strasse in den strukturierten Daten (Adresse ist bewusst nicht öffentlich), keine erfundenen Bewertungen.

## Offene Punkte (beim User nachfragen, wenn passend)
1. Mood-Zuordnung der Sorten bestätigen (in `COOKIES` von Claude geraten).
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
- **Der Shop liest** Kalender, Vorlauf, Ausverkauftes, Pause und «Bald neu» aus der Datenbank (`shop`, `loadSettings`). Ohne Verbindung gelten die Werte in `index.html`; sie müssen gleich sein wie `DEFAULTS` in `admin/admin.js`.
- **Bestellung:** Name und Kontakt sind Pflicht. «Aafrag schicke» speichert zuerst (`placeOrder`), dann öffnet sich die Mail. Die Mail bleibt, weil Laura sonst nichts von einer neuen Bestellung merkt, und als Ausweg, wenn die Datenbank nicht antwortet. Für Laura sind die Angaben immer auf Züridütsch.
- Texte aus Bestellungen immer als reinen Text einsetzen (`el()`), nie mit `innerHTML`.
- Die Einstellungen kann jeder lesen: keine Adresse und keine TWINT-Nummer hineinschreiben.
