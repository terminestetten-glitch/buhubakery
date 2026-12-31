// ============================================================
// Lagerbestand: Regale B/C/G, Kühlschrank K, Gefrierfach L
// Nummerierung: C/G/K/L haben eigene Serien. B hat keine eigene –
// was dort liegt, behält die Nummer aus der Serie, aus der es stammt.
// ============================================================
import {
  db, $, el, einzeln, esc, chf, menge, datum, heute, tageBis, frist, fristText, fristChip, symbol, dialogKopf, fensterZeigen,
  ORTE, SERIEN, EINHEITEN, STATUS, ortNachOeffnen,
  toast, fehler, frage, formular,
  ladeLaeden, ladeProdukte, ladenMerken, produktMerken, naechsteNummer,
  laedt, leer,
} from './core.js';
import { barcodeScannen, produktZuBarcode, barcodeMerken } from './scanner.js';

let filterOrt = 'alle';
let filterStatus = 'aktiv';   // aktiv = alles ausser aufgebraucht
let filterFach = 'alle';
let warnTage = 9;

const AUSWAHL = 'id, code, serie, ort, fach, kaufdatum, menge, einheit, mhd, chargen_nr, status, ' +
                'geoeffnet_am, verbrauchen_bis, restmenge, restmenge_ca, notiz, barcode, ' +
                'produkte(id, name, standard_einheit), laeden(name), ausgaben(beleg_nr)';

// ---------------- Seite ----------------
export async function zeigeLager(wurzel) {
  wurzel.innerHTML = `
    <div class="seite__kopf">
      <button class="knopf knopf--haupt" id="neu-artikel">+ Artikel erfassen</button>
    </div>
    <div id="warnungen"></div>
    <div class="karte">
      <div class="karte__kopf"><h2>Wo liegt was</h2></div>
      <div class="regale" id="regale">${laedt()}</div>
    </div>
    <div class="karte">
      <div class="werkzeuge">
        <select id="f-ort" aria-label="Lagerort">
          <option value="alle">Alle Orte</option>
          ${Object.entries(ORTE).map(([k, o]) =>
            `<option value="${k}">${esc(o.name)} – ${esc(o.zweck)}</option>`).join('')}
        </select>
        <select id="f-status" aria-label="Zustand">
          <option value="aktiv">Vorhanden</option>
          <option value="versiegelt">Nur ungeöffnet</option>
          <option value="geoeffnet">Nur geöffnet</option>
          <option value="ablaufend">Läuft bald ab</option>
          <option value="aufgebraucht">Aufgebraucht</option>
          <option value="alle">Alles</option>
        </select>
        <input class="suche" id="f-suche" type="search" placeholder="Suchen (Produkt, Nummer, Charge) …">
      </div>
      <div id="artikel">${laedt()}</div>
    </div>`;

  $('#f-ort').value = filterOrt;
  $('#f-status').value = filterStatus;
  $('#f-ort').onchange = (e) => { filterOrt = e.target.value; filterFach = 'alle'; aktualisieren(); };
  $('#f-status').onchange = (e) => { filterStatus = e.target.value; aktualisieren(); };
  $('#f-suche').oninput = () => aktualisieren();
  $('#neu-artikel').onclick = einzeln(async () => { if (await artikelErfassen()) await aktualisieren(); });

  warnTage = await ladeWarntage();
  await aktualisieren(true);
}

async function aktualisieren(erstesMal = false) {
  try {
    const data = await ladeBestand();
    if (!$('#regale')) return;

    lagerraumZeichnen(data);
    warnungenZeichnen(data);
    artikelListeZeichnen(data);
  } catch (e) {
    // Fehlt eine Spalte, ist meist nur eine Erweiterung noch nicht eingespielt.
    // Das ist kein Absturz, sondern eine Aufgabe – also sagen wir es deutlich.
    if (e?.code === '42703' || /column .* does not exist/i.test(e?.message || '')) {
      const hinweis = `
        <div class="karte">
          <div class="karte__kopf"><h2>Eine Erweiterung fehlt noch</h2></div>
          <p>Die Datenbank kennt die Felder für <b>Regalfächer</b> und <b>Barcode</b> noch nicht.</p>
          <p style="margin-top:8px;color:var(--text-leise);font-size:.86rem">
            Im Supabase-Dashboard auf <b>SQL Editor → New query</b>, den Inhalt von
            <code>datenbank/02_barcode_und_faecher.sql</code> einfügen und auf <b>Run</b> drücken.
            Danach hier neu laden.</p>
          <button class="knopf knopf--haupt" style="margin-top:12px" data-neu-laden>Neu laden</button>
        </div>`;
      const regale = $('#regale');
      if (regale) regale.closest('.karte').outerHTML = hinweis;
      const artikel = $('#artikel');
      if (artikel) artikel.innerHTML = leer('regal', 'Wartet auf die Erweiterung');
      return;
    }
    if (erstesMal) throw e;
    if ($('#regale')) fehler(e);
  }
}

/**
 * Ein Glas im Regal: Name auf der Etikette, der Inhalt so hoch wie der Rest.
 * Antippen öffnet den Artikel.
 */
function glas(b) {
  const t = tageBis(frist(b));
  const eilt = t !== null && t <= warnTage;
  const rest = b.restmenge ?? b.menge;
  const voll = b.menge > 0 ? Math.max(4, Math.min(100, rest / b.menge * 100)) : 0;
  const name = b.produkte?.name || '?';
  const text = [name, b.code, STATUS[b.status].label,
    `${b.restmenge_ca ? 'ungefähr ' : ''}${menge(rest)} von ${menge(b.menge)} ${b.einheit}`,
    eilt ? fristText(t) : ''].filter(Boolean).join(', ');

  const g = el(`
    <button type="button" class="glas${eilt ? ' glas--eilig' : ''}" aria-label="${esc(text)}" title="${esc(text)}">
      <span class="glas__deckel"></span>
      <span class="glas__bauch">
        <span class="glas__inhalt" style="height:${voll.toFixed(0)}%"></span>
        <span class="glas__etikette">${esc(name)}</span>
      </span>
      <span class="glas__rest">${b.restmenge_ca ? '~' : ''}${menge(rest)} ${esc(b.einheit)}</span>
    </button>`);
  g.onclick = () => artikelDetail(b);
  return g;
}

const GLAESER_PRO_BRETT = 6;

/** Ein Brett mit seinen Gläsern. Ein leeres Brett bleibt dünn. */
function brett(ort, fach, waren) {
  const name = `${ORTE[ort].name}${fach ? ', Fach ' + fach : ''}`;
  const b = el(`
    <div class="brett${waren.length ? '' : ' brett--leer'}">
      ${waren.length
        ? `<button type="button" class="brett__nr"
             aria-label="${esc(name)}, ${waren.length} Artikel: in der Liste zeigen">${fach ?? ''}</button>`
        : `<span class="brett__nr" role="img" aria-label="${esc(name)}, nichts da">${fach ?? ''}</span>`}
      <div class="brett__waren"></div>
    </div>`);
  const reihe = b.querySelector('.brett__waren');
  for (const w of waren.slice(0, GLAESER_PRO_BRETT)) reihe.appendChild(glas(w));

  const zeigen = () => listeZeigen(ort, fach);
  if (waren.length > GLAESER_PRO_BRETT) {
    const mehr = el(`<button type="button" class="brett__mehr">+${waren.length - GLAESER_PRO_BRETT} mehr</button>`);
    mehr.onclick = zeigen;
    reihe.appendChild(mehr);
  }
  if (waren.length) b.querySelector('.brett__nr').onclick = zeigen;
  return b;
}

/** Die Liste unter dem Lagerraum auf einen Ort (und ein Fach) einschränken. */
function listeZeigen(ort, fach) {
  filterOrt = ort;
  filterFach = fach ?? 'alle';
  filterStatus = 'aktiv';
  $('#f-ort').value = ort;
  $('#f-status').value = 'aktiv';
  aktualisieren();
  $('#artikel').closest('.karte').scrollIntoView({ block: 'start' });
}

/** Zeichnet den Lagerraum: drei Regale, Kühlschrank und Gefrierfach. */
function lagerraumZeichnen(alle) {
  const behaelter = $('#regale');
  if (!behaelter) return;
  behaelter.innerHTML = '';
  // Kühlschrank und Gefrierfach stehen beieinander
  const kombi = el('<div class="regale"></div>');

  for (const [schluessel, ort] of Object.entries(ORTE)) {
    const drin = alle.filter((b) => b.ort === schluessel && b.status !== 'aufgebraucht');
    const moebel = el(`
      <section class="moebel${ort.kalt ? ' moebel--kalt' : ''}">
        <button type="button" class="moebel__schild" aria-label="${esc(ort.name)}, ${drin.length} Artikel: in der Liste zeigen">
          ${symbol(ort.icon)}
          <span class="moebel__name">${esc(ort.name)}<small>${esc(ort.zweck)}</small></span>
          <span class="chip">${drin.length}</span>
        </button>
      </section>`);
    moebel.querySelector('.moebel__schild').onclick = () => listeZeigen(schluessel);

    if (ort.kalt) {
      moebel.appendChild(brett(schluessel, null, drin));
    } else {
      for (let n = 1; n <= 6; n++) {
        // Fach 5 und 6 lassen sich wählen, das Regal hat aber nur vier gezeichnete Bretter
        const waren = drin.filter((b) => b.fach === n);
        if (n <= ort.faecher || waren.length) moebel.appendChild(brett(schluessel, n, waren));
      }
      const ohneFach = drin.filter((b) => !b.fach);
      if (ohneFach.length) moebel.appendChild(brett(schluessel, null, ohneFach));
    }
    (ort.kalt ? kombi : behaelter).appendChild(moebel);
  }
  behaelter.appendChild(kombi);
}

function warnungenZeichnen(alle) {
  const behaelter = $('#warnungen');
  if (!behaelter) return;

  const kritisch = alle
    .filter((b) => b.status !== 'aufgebraucht')
    .map((b) => ({ ...b, tage: tageBis(frist(b)) }))
    .filter((b) => b.tage !== null && b.tage <= warnTage)
    .sort((a, b) => a.tage - b.tage);

  if (!kritisch.length) { behaelter.innerHTML = ''; return; }

  behaelter.innerHTML = `
    <div class="karte karte--achtung">
      <div class="karte__kopf">
        <h2>Läuft bald ab</h2>
        <span class="chip chip--rot">${kritisch.length}</span>
      </div>
      <div id="warnliste"></div>
    </div>`;

  const liste = $('#warnliste');
  for (const b of kritisch) {
    const zeile = el(`
      <div class="zeile zeile--klickbar">
        <div class="zeile__haupt">
          <div class="zeile__titel">${esc(b.produkte?.name || '?')}</div>
          <div class="zeile__unter">
            <span>${esc(b.code)}</span>
            <span>${esc(ORTE[b.ort].name)}</span>
            <span>${b.verbrauchen_bis ? 'nach dem Öffnen bis' : 'MHD'} ${esc(datum(frist(b)))}</span>
          </div>
        </div>
        ${fristChip(b.tage)}
      </div>`);
    zeile.onclick = () => artikelDetail(b);
    liste.appendChild(zeile);
  }
}

function artikelListeZeichnen(alle) {
  const behaelter = $('#artikel');
  if (!behaelter) return;

  const suche = ($('#f-suche')?.value || '').toLowerCase().trim();
  let liste = alle;

  if (filterOrt !== 'alle') liste = liste.filter((b) => b.ort === filterOrt);
  if (filterFach !== 'alle') liste = liste.filter((b) => (b.fach ?? null) === filterFach);

  switch (filterStatus) {
    case 'aktiv':        liste = liste.filter((b) => b.status !== 'aufgebraucht'); break;
    case 'versiegelt':   liste = liste.filter((b) => b.status === 'versiegelt'); break;
    case 'geoeffnet':    liste = liste.filter((b) => b.status === 'geoeffnet'); break;
    case 'aufgebraucht': liste = liste.filter((b) => b.status === 'aufgebraucht'); break;
    case 'ablaufend':
      liste = liste.filter((b) => {
        const t = tageBis(frist(b));
        return b.status !== 'aufgebraucht' && t !== null && t <= warnTage;
      });
      break;
  }

  if (suche) {
    liste = liste.filter((b) =>
      [b.code, b.produkte?.name, b.chargen_nr, b.laeden?.name, b.ausgaben?.beleg_nr, b.notiz]
        .filter(Boolean).join(' ').toLowerCase().includes(suche));
  }

  if (!liste.length) {
    behaelter.innerHTML = leer('regal', 'Nichts gefunden',
      'Andere Filter probieren oder mit «+ Artikel erfassen» etwas einlagern.');
    return;
  }

  behaelter.innerHTML = '';
  for (const b of liste) behaelter.appendChild(artikelZeile(b));
}

function artikelZeile(b) {
  const t = tageBis(frist(b));
  const dringend = b.status !== 'aufgebraucht' && t !== null && t <= warnTage;
  const anteil = b.menge > 0 ? Math.max(0, Math.min(1, (b.restmenge ?? b.menge) / b.menge)) : 0;
  const st = STATUS[b.status];

  const unten = [
    `${ORTE[b.ort].name}`,
    `${b.restmenge_ca ? '~' : ''}${menge(b.restmenge ?? b.menge)} von ${menge(b.menge)} ${b.einheit}`,
  ];
  if (b.chargen_nr) unten.push('Charge ' + b.chargen_nr);
  if (b.ausgaben?.beleg_nr) unten.push(b.ausgaben.beleg_nr);
  if (frist(b)) unten.push(`${b.verbrauchen_bis ? 'offen bis' : 'MHD'} ${datum(frist(b))}`);

  const zeile = el(`
    <div class="zeile zeile--klickbar">
      <div class="zeile__haupt">
        <div class="zeile__titel">
          <span class="chip chip--code">${esc(b.code)}</span>
          ${esc(b.produkte?.name || '?')}
        </div>
        <div class="zeile__unter">${unten.map((u) => `<span>${esc(u)}</span>`).join('')}</div>
        ${b.status !== 'aufgebraucht'
          ? `<div class="balken"><div class="balken__fuell" style="width:${(anteil * 100).toFixed(0)}%"></div></div>`
          : ''}
      </div>
      <span class="chip ${b.status === 'geoeffnet' ? 'chip--honig' : b.status === 'aufgebraucht' ? 'chip--blass' : ''}">
        ${esc(st.label)}
      </span>
      ${dringend ? fristChip(t) : ''}
    </div>`);

  zeile.onclick = () => artikelDetail(b);
  return zeile;
}

/** Gebuchte Kassenzettel als Auswahlliste: "KB003 · 12.08.2026 · Migros · CHF 24.50" */
async function ladeBelege() {
  const { data, error } = await db.from('ausgaben')
    .select('id, beleg_nr, datum, betrag_chf, laeden(name)')
    .order('datum', { ascending: false })
    .limit(60);
  if (error) throw error;
  return data.map((a) => ({
    wert: a.id,
    text: [a.beleg_nr, datum(a.datum), a.laeden?.name, 'CHF ' + chf(a.betrag_chf)]
      .filter(Boolean).join(' · '),
  }));
}

// ---------------- Artikel erfassen ----------------
/**
 * Neuen Artikel einlagern.
 * vorgabe kann Laden, Kaufdatum und die Ausgabe (Kassenzettel) mitbringen.
 */
export async function artikelErfassen(vorgabe = {}) {
  try {
    const [laeden, produkte, belege] = await Promise.all([
      ladeLaeden(), ladeProdukte(), ladeBelege(),
    ]);

    // Vorab scannen: füllt Produktname, Menge und – bei Lieferantenetiketten –
    // sogar MHD und Chargennummer schon aus.
    const g = vorgabe.gescannt || {};
    const nummern = {};
    let code = null;

    const werte = await formular({
      titel: 'Artikel einlagern',
      absenden: 'Einlagern',
      kopfKnopf: { text: 'Barcode', symbol: 'barcode', name: 'scannen' },
      felder: [
        { art: 'ueberschrift', text: 'Was und wo' },
        { name: 'produkt', label: 'Produktname', art: 'lernliste', pflicht: true,
          optionen: produkte.map((p) => p.name), wert: g.name || '',
          hinweis: 'Neue Produkte merkt sich die Liste automatisch.' },
        { name: 'ort', label: 'Lagerort', art: 'auswahl', pflicht: true, halb: true,
          optionen: Object.entries(ORTE).map(([k, o]) => ({ wert: k, text: `${o.name} – ${o.zweck}` })),
          wert: vorgabe.ort || 'G',
          hinweis: 'Regal B ist für Angebrochenes – da kommt es beim Öffnen von selbst hin.' },
        { name: 'fach', label: 'Fach', art: 'auswahl', halb: true,
          optionen: [1, 2, 3, 4, 5, 6].map((n) => ({ wert: n, text: 'Fach ' + n })),
          leerText: '— kein bestimmtes Fach —', wert: vorgabe.fach || '',
          hinweis: 'Darfst du leer lassen.' },
        { name: 'serie', label: 'Nummernserie', art: 'auswahl', halb: true,
          optionen: SERIEN, wert: 'G',
          hinweis: 'Ergibt sich aus dem Lagerort.' },

        { art: 'ueberschrift', text: 'Menge und Haltbarkeit' },
        { name: 'menge', label: 'Menge', art: 'zahl', ueber0: true, pflicht: true,
          halb: true, wert: g.menge ?? '' },
        { name: 'einheit', label: 'Einheit', art: 'auswahl', optionen: EINHEITEN,
          wert: g.einheit || 'g', halb: true },
        { name: 'mhd', label: 'Haltbar bis (MHD)', art: 'datum', halb: true, wert: g.mhd || '' },
        { name: 'chargen_nr', label: 'Chargennummer', art: 'text', halb: true, wert: g.charge || '' },

        { art: 'ueberschrift', text: 'Einkauf' },
        { name: 'ausgabe_id', label: 'Kassenzettel', art: 'auswahl',
          optionen: belege, wert: vorgabe.id || '',
          leerText: '— kein Kassenzettel —',
          hinweis: 'Verknüpft den Artikel mit einer bereits gebuchten Ausgabe.' },
        { name: 'laden', label: 'In welchem Laden gekauft', art: 'lernliste',
          optionen: laeden.map((l) => l.name), wert: vorgabe.ladenName || '', halb: true },
        { name: 'kaufdatum', label: 'Kaufdatum', art: 'datum',
          wert: vorgabe.datum || heute(), pflicht: true, halb: true },
        { name: 'notiz', label: 'Notiz', art: 'notiz', wert: vorgabe.notiz || '' },
      ],

      // Die Nummernserie folgt dem Lagerort von selbst. Nur Regal B hat keine
      // eigene Serie – dort muss man sagen, aus welcher die Nummer kommt.
      beiAenderung: (feld, form) => {
        const ort = form.querySelector('[name="ort"]').value;
        const serie = form.querySelector('[name="serie"]');
        const huelle = serie.closest('.form__feld');
        const hinweis = huelle.querySelector('.form__hinweis');
        const fach = form.querySelector('[name="fach"]');

        if (ort === 'B') {
          serie.disabled = false;
          huelle.classList.add('form__feld--wichtig');
          hinweis.textContent = 'Regal B hat keine eigene Serie – bitte wählen.';
        } else {
          serie.value = ort;
          serie.disabled = true;
          huelle.classList.remove('form__feld--wichtig');
          hinweis.textContent = `Ergibt sich aus dem Lagerort: ${ort}001, ${ort}002 …`;
        }

        // Kühlschrank und Gefrierfach haben keine Regalfächer
        const kalt = ORTE[ort]?.kalt;
        fach.closest('.form__feld').hidden = !!kalt;
        if (kalt) fach.value = '';
      },

      speichern: async (w) => {
        // B hat keine eigene Serie: dann zählt die gewählte Serie, sonst der Ort selbst
        const serie = w.ort === 'B' ? (w.serie || 'G') : w.ort;
        // Beim zweiten Versuch die gleiche Nummer: so liegt nie etwas doppelt im Lager
        code = nummern[serie] ??= await naechsteNummer(serie);

        const produktId = await produktMerken(w.produkt, w.einheit || 'g');
        const ladenId = await ladenMerken(w.laden) ?? vorgabe.laden_id ?? null;

        const { error } = await db.from('bestand').upsert({
          code, serie, ort: w.ort,
          fach: w.fach || null,
          produkt_id: produktId,
          laden_id: ladenId,
          ausgabe_id: w.ausgabe_id || null,
          kaufdatum: w.kaufdatum,
          menge: w.menge,
          restmenge: w.menge,
          einheit: w.einheit || 'g',
          mhd: w.mhd,
          chargen_nr: w.chargen_nr,
          barcode: g.barcode || null,
          notiz: w.notiz,
        }, { onConflict: 'code' });
        if (error) throw error;

        // Barcode und Gewohnheiten beim Produkt merken – ab jetzt geht es von selbst
        if (g.barcode) {
          await barcodeMerken(produktId, g.barcode, { marke: g.marke, menge: w.menge, ladenId });
        }
      },
    });
    if (!werte) return false;

    // Oben auf "Barcode scannen" gedrückt: scannen, Gefundenes übernehmen
    // und das Formular gleich wieder aufmachen – ohne dass Getipptes verlorengeht.
    if (werte.__knopf === 'scannen') {
      return artikelErfassen(await barcodeEinlesen(vorgabe, werte));
    }

    toast(`${code} eingelagert: ${werte.produkt}`);
    return true;
  } catch (e) {
    fehler(e);
    return false;
  }
}

/**
 * Kamera öffnen, Barcode lesen, Produkt nachschlagen.
 * Gibt die Vorgabe fürs neu geöffnete Formular zurück – alles bisher
 * Getippte bleibt erhalten, Gefundenes wird darübergelegt.
 */
async function barcodeEinlesen(vorgabe, bisher) {
  // Alles, was schon im Formular stand, retten
  const behalten = {
    ...vorgabe,
    ort: bisher.ort || vorgabe.ort,
    fach: bisher.fach || vorgabe.fach,
    ladenName: bisher.laden || vorgabe.ladenName,
    datum: bisher.kaufdatum || vorgabe.datum,
    id: bisher.ausgabe_id || vorgabe.id,
    notiz: bisher.notiz || vorgabe.notiz,
  };
  const bisherige = {
    name: bisher.produkt || '',
    menge: bisher.menge ?? '',
    einheit: bisher.einheit || 'g',
    mhd: bisher.mhd || '',
    charge: bisher.chargen_nr || '',
  };

  const gescannt = await barcodeScannen();
  if (!gescannt) return { ...behalten, gescannt: bisherige };

  const gefunden = await produktZuBarcode(gescannt.code);

  const daten = {
    ...bisherige,
    barcode: gescannt.code,
    // Aus einer Lieferantenetikette (GS1) kommen MHD und Charge direkt mit
    mhd: gescannt.mhd || bisherige.mhd,
    charge: gescannt.charge || bisherige.charge,
  };

  if (gefunden) {
    daten.name = gefunden.name;
    daten.marke = gefunden.marke;
    if (gefunden.menge) daten.menge = gefunden.menge;
    if (gefunden.einheit) daten.einheit = gefunden.einheit;
    if (gefunden.laden && !behalten.ladenName) behalten.ladenName = gefunden.laden;
    toast(gefunden.herkunft === 'eigene'
      ? `Kenne ich: ${gefunden.name}`
      : `Gefunden: ${gefunden.name}`);
  } else {
    toast('Unbekannt – einmal ausfüllen, dann kennt die Seite den Code', 'fehler');
  }

  return { ...behalten, gescannt: daten };
}

/** Nach einer Lebensmittel-Ausgabe: so viele Positionen erfassen, wie man will. */
export async function lagerAusAusgabe(ausgabe) {
  let weiter = true;
  let anzahl = 0;
  while (weiter) {
    const ok = await artikelErfassen({
      id: ausgabe.id,
      laden_id: ausgabe.laden_id,
      ladenName: ausgabe.ladenName,
      datum: ausgabe.datum,
    });
    if (!ok) break;
    anzahl++;
    weiter = await frage('Noch einen Artikel vom gleichen Kassenzettel erfassen?', 'Ja, noch einen');
  }
  if (anzahl) toast(`${anzahl} Artikel zu ${ausgabe.beleg_nr} eingelagert`);
}

// ---------------- Detail-Ansicht ----------------
/** danach läuft, wenn etwas geändert wurde – z.B. die Übersicht neu laden. */
export async function artikelDetail(b, danach = aktualisieren) {
  const t = tageBis(frist(b));
  const rest = b.restmenge ?? b.menge;

  const d = el(`
    <div class="overlay">
      <div class="dialog">
        ${dialogKopf(`<span class="chip chip--code">${esc(b.code)}</span> ${esc(b.produkte?.name || '?')}`)}
        <div class="dialog__form" style="display:block">
          <div class="zeile"><div class="zeile__haupt">Lagerort</div>
            <strong>${esc(ORTE[b.ort].name)}</strong></div>
          <div class="zeile"><div class="zeile__haupt">Zustand</div>
            <strong>${esc(STATUS[b.status].label)}</strong></div>
          <div class="zeile"><div class="zeile__haupt">Restmenge</div>
            <strong>${b.restmenge_ca ? '~' : ''}${menge(rest)} ${esc(b.einheit)}
            <small style="color:var(--text-leise);font-weight:400"> von ${menge(b.menge)}</small></strong></div>
          <div class="zeile"><div class="zeile__haupt">Haltbar bis (MHD)</div>
            <strong>${esc(datum(b.mhd))}</strong></div>
          ${b.status === 'geoeffnet' ? `
            <div class="zeile"><div class="zeile__haupt">Geöffnet am</div>
              <strong>${esc(datum(b.geoeffnet_am))}</strong></div>
            <div class="zeile"><div class="zeile__haupt">Nach dem Öffnen verbrauchen bis</div>
              <strong>${esc(datum(b.verbrauchen_bis))}</strong></div>` : ''}
          ${t !== null && b.status !== 'aufgebraucht' ? `
            <div class="zeile"><div class="zeile__haupt">Frist</div>
              <span class="chip ${t <= warnTage ? 'chip--rot' : 'chip--gruen'}">
                ${esc(fristText(t))}
              </span></div>` : ''}
          <div class="zeile"><div class="zeile__haupt">Gekauft</div>
            <strong>${esc(datum(b.kaufdatum))}${b.laeden?.name ? ' · ' + esc(b.laeden.name) : ''}</strong></div>
          ${b.chargen_nr ? `<div class="zeile"><div class="zeile__haupt">Chargennummer</div>
            <strong>${esc(b.chargen_nr)}</strong></div>` : ''}
          ${b.ausgaben?.beleg_nr ? `<div class="zeile"><div class="zeile__haupt">Kassenzettel</div>
            <strong>${esc(b.ausgaben.beleg_nr)}</strong></div>` : ''}
          ${b.notiz ? `<div class="zeile"><div class="zeile__haupt">Notiz</div>
            <span>${esc(b.notiz)}</span></div>` : ''}
        </div>
        <div class="dialog__knoepfe" style="flex-wrap:wrap;justify-content:flex-start">
          ${b.status === 'versiegelt' ? '<button class="knopf knopf--haupt" data-oeffnen>Öffnen</button>' : ''}
          ${b.status !== 'aufgebraucht' ? '<button class="knopf" data-rest>Restmenge</button>' : ''}
          ${b.status !== 'aufgebraucht' ? '<button class="knopf" data-verschieben>Verschieben</button>' : ''}
          <button class="knopf knopf--still" data-bearbeiten>Bearbeiten</button>
          ${b.status !== 'aufgebraucht'
            ? '<button class="knopf knopf--still" data-leer>Aufgebraucht</button>'
            : '<button class="knopf knopf--gfahr" data-loeschen>Löschen</button>'}
        </div>
      </div>
    </div>`);

  const zu = () => weg();
  d.querySelector('.dialog__zue').onclick = zu;

  const knopf = (name, tun) => {
    const k = d.querySelector(`[data-${name}]`);
    if (k) k.onclick = async () => { zu(); await tun(); danach(); };
  };

  knopf('oeffnen', () => artikelOeffnen(b));
  knopf('rest', () => restmengeSetzen(b));
  knopf('verschieben', () => artikelVerschieben(b));
  knopf('bearbeiten', () => artikelBearbeiten(b));
  knopf('leer', async () => {
    if (await frage(`${b.code} als aufgebraucht markieren?`, 'Ja, ist leer')) {
      const { error } = await db.from('bestand')
        .update({ status: 'aufgebraucht', restmenge: 0 }).eq('id', b.id);
      if (error) return fehler(error);
      toast(`${b.code} ist aufgebraucht`);
    }
  });
  knopf('loeschen', async () => {
    const { data: gebraucht, error: e1 } = await db.from('produktion_verbrauch').select('id').eq('bestand_id', b.id).limit(1);
    if (e1) return fehler(e1);
    if (gebraucht.length) {
      return toast(`${b.code} steckt in einer Produktion und bleibt darum im Verlauf. Er stört im Lager nicht.`, 'fehler');
    }
    if (await frage(`${b.code} endgültig löschen?`, 'Ja, löschen')) {
      const { error } = await db.from('bestand').delete().eq('id', b.id);
      if (error) return fehler(error);
      toast(`${b.code} gelöscht`);
    }
  });

  const weg = fensterZeigen(d, zu);
}

async function aendern(b, neu) {
  const { error } = await db.from('bestand').update(neu).eq('id', b.id);
  if (error) throw error;
}

// ---------------- Öffnen ----------------
async function artikelOeffnen(b) {
  // Angebrochenes gehört ins Regal B – ausser es muss kalt bleiben.
  const zielOrt = ortNachOeffnen(b.ort);

  const werte = await formular({
    titel: `${b.code} öffnen`,
    absenden: 'Öffnen',
    felder: [
      { name: 'geoeffnet_am', label: 'Geöffnet am', art: 'datum', wert: heute(), pflicht: true, halb: true },
      { name: 'ort', label: 'Kommt jetzt hierhin', art: 'auswahl', pflicht: true, halb: true,
        optionen: Object.entries(ORTE).map(([k, o]) => ({ wert: k, text: `${o.name}` })),
        wert: zielOrt,
        hinweis: ORTE[b.ort]?.kalt
          ? 'Bleibt kalt stehen – Regal B ist nur für Ungekühltes.'
          : 'Regal B ist das Regal für Angebrochenes. Die Nummer bleibt gleich.' },
      { name: 'verbrauchen_bis', label: 'Nach dem Öffnen verbrauchen bis', art: 'datum',
        wert: b.mhd || '',
        hinweis: 'Steht nichts auf der Packung, bleibt das MHD gültig.' },
      { name: 'restmenge', label: 'Übrige Menge', art: 'zahl',
        wert: b.restmenge ?? b.menge, halb: true,
        hinweis: `in ${b.einheit}` },
      { name: 'restmenge_ca', label: 'Menge ist nur ungefähr (~)', art: 'schalter', wert: b.restmenge_ca },
    ],
    speichern: (w) => aendern(b, {
      status: 'geoeffnet',
      ort: w.ort,
      // Fach 3 in Regal G ist nicht Fach 3 in Regal B
      fach: w.ort === b.ort ? b.fach : null,
      geoeffnet_am: w.geoeffnet_am,
      verbrauchen_bis: w.verbrauchen_bis || b.mhd,
      restmenge: w.restmenge ?? b.menge,
      restmenge_ca: w.restmenge_ca,
    }),
  });
  if (!werte) return;

  toast(werte.ort === b.ort
    ? `${b.code} ist jetzt geöffnet`
    : `${b.code} ist offen und liegt jetzt in ${ORTE[werte.ort].name}`);
}

// ---------------- Restmenge ----------------
async function restmengeSetzen(b) {
  const werte = await formular({
    titel: `Restmenge ${b.code}`,
    felder: [
      { name: 'restmenge', label: `Übrige Menge in ${b.einheit}`, art: 'zahl', pflicht: true, wert: b.restmenge ?? b.menge },
      { name: 'restmenge_ca', label: 'Menge ist nur ungefähr (~)', art: 'schalter', wert: b.restmenge_ca },
    ],
    speichern: (w) => aendern(b, {
      restmenge: w.restmenge, restmenge_ca: w.restmenge_ca,
      ...(w.restmenge <= 0 ? { status: 'aufgebraucht' } : {}),
    }),
  });
  if (!werte) return;
  toast(werte.restmenge <= 0 ? `${b.code} ist aufgebraucht` : 'Restmenge gespeichert');
}

// ---------------- Verschieben ----------------
async function artikelVerschieben(b) {
  const werte = await formular({
    titel: `${b.code} verschieben`,
    absenden: 'Verschieben',
    felder: [
      { name: 'ort', label: 'Neuer Lagerort', art: 'auswahl', pflicht: true, wert: b.ort,
        optionen: Object.entries(ORTE).map(([k, o]) => ({ wert: k, text: `${o.name} – ${o.zweck}` })),
        hinweis: `Die Nummer ${b.code} bleibt gleich – auch in Regal B.` },
      { name: 'fach', label: 'Fach', art: 'auswahl', wert: b.fach || '',
        optionen: [1, 2, 3, 4, 5, 6].map((n) => ({ wert: n, text: 'Fach ' + n })),
        leerText: '— kein bestimmtes Fach —' },
    ],
    // Ein Fach gehört zu seinem Regal, und kalte Plätze haben keine
    beiAenderung: (feld, form) => {
      const fach = form.querySelector('[name="fach"]');
      const kalt = !!ORTE[form.querySelector('[name="ort"]').value]?.kalt;
      if (feld === 'ort' || kalt) fach.value = '';
      fach.closest('.form__feld').hidden = kalt;
    },
    speichern: (w) => aendern(b, { ort: w.ort, fach: w.fach || null }),
  });
  if (!werte) return;
  toast(`${b.code} liegt jetzt in ${ORTE[werte.ort].name}${werte.fach ? ', Fach ' + werte.fach : ''}`);
}

// ---------------- Bearbeiten ----------------
const FAKTOR = { g: 1, kg: 1000, ml: 1, l: 1000 };
/** Wird die gekaufte Menge korrigiert, stimmt der Rest sonst nicht mehr. */
function restNachKorrektur(b, neu) {
  if (b.status === 'aufgebraucht' || (Number(neu.menge) === Number(b.menge) && neu.einheit === b.einheit)) return {};
  if (b.status === 'versiegelt') return { restmenge: neu.menge };
  const verwandt = [['g', 'kg'], ['ml', 'l']].some((p) => p.includes(b.einheit) && p.includes(neu.einheit));
  const rest = Number(b.restmenge ?? b.menge) * (verwandt ? FAKTOR[b.einheit] / FAKTOR[neu.einheit] : 1);
  return { restmenge: Math.min(rest, neu.menge) };
}

async function artikelBearbeiten(b) {
  const werte = await formular({
    titel: `${b.code} bearbeiten`,
    felder: [
      { name: 'menge', label: 'Gekaufte Menge', art: 'zahl', ueber0: true,
        pflicht: true, wert: b.menge, halb: true },
      { name: 'einheit', label: 'Einheit', art: 'auswahl', optionen: EINHEITEN, wert: b.einheit, halb: true },
      { name: 'mhd', label: 'Haltbar bis (MHD)', art: 'datum', wert: b.mhd || '', halb: true },
      { name: 'chargen_nr', label: 'Chargennummer', art: 'text', wert: b.chargen_nr || '', halb: true },
      { name: 'kaufdatum', label: 'Kaufdatum', art: 'datum', wert: b.kaufdatum, pflicht: true },
      { name: 'notiz', label: 'Notiz', art: 'notiz', wert: b.notiz || '' },
    ],
    speichern: (w) => aendern(b, { ...w, ...restNachKorrektur(b, w) }),
  });
  if (!werte) return;
  toast('Gespeichert');
}

// ---------------- Für die Übersicht ----------------
/** Ab wie vielen Tagen vor Ablauf gewarnt wird (Tabelle einstellungen). */
export async function ladeWarntage() {
  const { data } = await db.from('einstellungen').select('wert').eq('schluessel', 'mhd_warntage').maybeSingle();
  return Number(data?.wert) || 9;
}

/** Der ganze Bestand, auch Aufgebrauchtes. */
export async function ladeBestand() {
  const { data, error } = await db.from('bestand').select(AUSWAHL).order('code');
  if (error) throw error;
  return data;
}

/** Alle geöffneten Artikel – das ist der Vorrat, aus dem die Produktion schöpft. */
export async function geoeffneterBestand() {
  const { data, error } = await db.from('bestand').select(AUSWAHL)
    .eq('status', 'geoeffnet').order('code');
  if (error) throw error;
  return data;
}
