// ============================================================
// Kern: Datenbank-Verbindung, Hilfsmittel, Bausteine fuer alle Seiten
// ============================================================
import { createClient } from './supabase.js';

// Sichtbar in der Kopfzeile und auf dem Anmeldebildschirm.
// Bei jeder Änderung hochzählen – so sieht man auf einen Blick, ob der
// Browser die neue Fassung hat oder noch eine alte im Zwischenspeicher.
export const VERSION = 'v8';

// Zugang zur Datenbank. Beides findest du im Supabase-Dashboard unter
// Project Settings → API Keys. Der Schlüssel ist der *öffentliche*
// (publishable / anon) – der darf hier im Code stehen, er allein gibt
// keinen Zugriff. Geschützt wird alles über die Anmeldung.
export const SUPABASE_URL = 'https://emuscipoldoewlwlzgml.supabase.co';
export const SUPABASE_KEY = 'sb_publishable_rGGmD3FwXq_G-Gf3qQzC3Q_GGqqBR8X';

export const db = createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { experimental: { passkey: true } } });

// ---------- Symbole ----------
// Linien aus Lucide (ISC-Lizenz), damit sie auf jedem Gerät gleich aussehen.
const LINIEN = {
  haus: '<path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  geld: '<circle cx="8" cy="8" r="6"/><path d="M18.09 10.37A6 6 0 1 1 10.34 18"/><path d="M7 6h1v4"/><path d="m16.71 13.88.7.71-2.82 2.82"/>',
  kuehl: '<path d="M5 6a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6Z"/><path d="M5 10h14"/><path d="M15 7v6"/>',
  cookie: '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5"/><path d="M8.5 8.5v.01"/><path d="M16 15.5v.01"/><path d="M12 12v.01"/><path d="M11 17v.01"/><path d="M7 14v.01"/>',
  beleg: '<path d="M4 2v20l2-1 2 1 2-1 2 1 2-1 2 1 2-1 2 1V2l-2 1-2-1-2 1-2-1-2 1-2-1-2 1Z"/><path d="M8 8h8"/><path d="M8 12h8"/><path d="M8 16h5"/>',
  person: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  zu: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  regal: '<rect width="20" height="5" x="2" y="3" rx="1"/><path d="M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"/><path d="M10 12h4"/>',
  frost: '<path d="M2 12h20"/><path d="M12 2v20"/><path d="m20 16-4-4 4-4"/><path d="m4 8 4 4-4 4"/><path d="m16 4-4 4-4-4"/><path d="m8 20 4-4 4 4"/>',
  barcode: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M8 7v10"/><path d="M12 7v10"/><path d="M17 7v10"/>',
  links: '<path d="m15 18-6-6 6-6"/>',
  rechts: '<path d="m9 18 6-6-6-6"/>',
};
export const symbol = (name, groesse = 24) =>
  `<svg class="symbol" width="${groesse}" height="${groesse}" viewBox="0 0 24 24" aria-hidden="true">${LINIEN[name]}</svg>`;

/** Kopf eines Fensters: Titel und Knopf zum Schliessen. titel ist fertiges HTML. */
export const dialogKopf = (titel, dazwischen = '') => `
  <header class="dialog__kopf">
    <h2>${titel}</h2>${dazwischen}
    <button type="button" class="dialog__zue" aria-label="Schliessen">${symbol('zu')}</button>
  </header>`;

// ---------- Lagerorte ----------
// B ist das Regal fuer Angebrochenes. Darum hat es keine eigene Nummernserie:
// was dorthin wandert, behaelt die Nummer, die es in C/G/K/L bekommen hat.
export const ORTE = {
  B: { name: 'Regal B', zweck: 'Geöffnetes',                  icon: 'regal',
       eigeneSerie: false, nurGeoeffnet: true, moebel: 'regal', faecher: 4 },
  C: { name: 'Regal C', zweck: 'Schoggi, Toppings, Backpulver', icon: 'regal',
       eigeneSerie: true, moebel: 'regal', faecher: 4 },
  G: { name: 'Regal G', zweck: 'Übrige Vorräte',              icon: 'regal',
       eigeneSerie: true, moebel: 'regal', faecher: 4 },
  K: { name: 'Kühlschrank', zweck: 'Gekühlt',                 icon: 'kuehl',
       eigeneSerie: true, kalt: true, moebel: 'kuehl', faecher: 3 },
  L: { name: 'Gefrierfach', zweck: 'Tiefgekühlt',             icon: 'frost',
       eigeneSerie: true, kalt: true, moebel: 'kuehl', faecher: 2 },
};
export const SERIEN = ['C', 'G', 'K', 'L'];

/**
 * Wohin ein Artikel gehört, sobald er geöffnet ist.
 * Gekühltes und Tiefgekühltes bleibt am kalten Platz – alles andere
 * wandert ins Regal B zu den angebrochenen Sachen.
 */
export const ortNachOeffnen = (ort) => (ORTE[ort]?.kalt ? ort : 'B');

export const EINHEITEN = ['g', 'kg', 'ml', 'l', 'Stk'];

export const STATUS = {
  versiegelt:   { label: 'Ungeöffnet', farbe: 'grau'  },
  geoeffnet:    { label: 'Geöffnet',   farbe: 'honig' },
  aufgebraucht: { label: 'Aufgebraucht', farbe: 'blass' },
};

// Sorten aus dem Cookie-Shop
export const SORTEN = ['Oreo', 'Lotus', 'Ovomaltine Classic', 'Ovomaltine Noir', 'Cinnamon Dream'];
export const GROESSEN = ['30g', '100g Tafel'];

// ---------- Formatierung ----------
export const chf = (n) =>
  (Number(n) || 0).toLocaleString('de-CH', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const menge = (n) => {
  const v = Number(n) || 0;
  return Number.isInteger(v) ? String(v) : v.toFixed(2).replace(/\.?0+$/, '');
};

/**
 * Datum als JJJJ-MM-TT nach der Uhr hier im Land.
 * Nie toISOString() nehmen: das rechnet auf Weltzeit um, und aus
 * «1. Dezember, 0 Uhr» wird dann der 30. November.
 */
export const isoTag = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const heute = () => isoTag(new Date());

/** Erster und letzter Tag eines Monats. Der Monat zählt ab 0 und darf überlaufen (-1 = Dezember davor). */
export const monatsGrenzen = (jahr, monat) =>
  [isoTag(new Date(jahr, monat, 1)), isoTag(new Date(jahr, monat + 1, 0))];

/** Beträge zusammenzählen, auf den Rappen genau. */
export const summe = (liste) =>
  Math.round(liste.reduce((s, b) => s + Number(b.betrag_chf) * 100, 0)) / 100;

export const datum = (iso) => {
  if (!iso) return '–';
  const [j, m, t] = iso.slice(0, 10).split('-');
  return `${t}.${m}.${j}`;
};

export const monatsName = (m) =>
  ['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'][m];

/** Tage bis zum Datum. Negativ = schon vorbei. */
export const tageBis = (iso) => {
  if (!iso) return null;
  const ziel = new Date(iso + 'T00:00:00');
  const jetzt = new Date(heute() + 'T00:00:00');
  return Math.round((ziel - jetzt) / 86400000);
};

/** Frist in Worten: "noch 2 Tage", "läuft heute ab", "seit 1 Tag abgelaufen". */
export const fristText = (t) => {
  const tage = `${Math.abs(t)} Tag${Math.abs(t) === 1 ? '' : 'e'}`;
  if (t < 0) return `seit ${tage.replace('Tage', 'Tagen')} abgelaufen`;
  return t === 0 ? 'läuft heute ab' : `noch ${tage}`;
};

/** Merkzeichen dazu: rot erst, wenn es wirklich eilt. */
export const fristChip = (t) =>
  `<span class="chip${t <= 3 ? ' chip--rot' : ''}">${esc(fristText(t))}</span>`;

/** Frist, die wirklich zaehlt: nach dem Oeffnen verbrauchen bis, sonst MHD. */
export const frist = (b) => b.verbrauchen_bis || b.mhd || null;

// ---------- kleine DOM-Helfer ----------
/** Macht aus tun() einen Knopf, der ein zweites Antippen überhört, bis tun() fertig ist. */
export const einzeln = (tun) => {
  let laeuft = false;
  return async () => {
    if (laeuft) return;
    laeuft = true;
    try { await tun(); } catch (e) { fehler(e); } finally { laeuft = false; }
  };
};

export const $ = (sel, wurzel = document) => wurzel.querySelector(sel);
export const $$ = (sel, wurzel = document) => [...wurzel.querySelectorAll(sel)];

/** Text sicher in HTML einsetzen. */
export const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}

// ---------- Rueckmeldungen ----------
export function toast(text, art = 'ok') {
  const box = $('#toasts');
  const t = el(`<div class="toast toast--${art}">${esc(text)}</div>`);
  box.appendChild(t);
  setTimeout(() => { t.classList.add('toast--weg'); setTimeout(() => t.remove(), 300); }, 3200);
}

export function fehler(e) {
  console.error(e);
  toast(fehlerText(e), 'fehler');
}

/** Aus einer Meldung der Datenbank einen Satz machen, mit dem man etwas anfangen kann. */
export function fehlerText(e) {
  const text = e?.message || '';
  const code = e?.code || '';
  if (/failed to fetch|load failed|networkerror|network request failed|fetch failed/i.test(text)) {
    return 'Keine Verbindung. Internet prüfen und nochmal versuchen.';
  }
  if (code === 'PGRST301' || code === 'PGRST303' || /jwt/i.test(text)) return 'Die Anmeldung ist abgelaufen. Bitte neu anmelden.';
  if (code === 'PGRST202') return 'Der Datenbank fehlt noch eine Erweiterung (04_produktion.sql). Es wurde nichts gespeichert.';
  if (code === '23503') return 'Das geht nicht: Ein anderer Eintrag braucht diese Angabe noch.';
  if (code === '23505') return 'Das gibt es schon.';
  if (code === '23514' || code === '22003') return 'Eine Zahl passt nicht. Bitte die Mengen und Beträge prüfen.';
  // P0001 und Meldungen ohne Code sind unsere eigenen, auf Deutsch
  if (text && (!code || code === 'P0001') && !(e instanceof TypeError)) return text;
  return 'Das hat nicht geklappt. Bitte nochmal versuchen.';
}

// ---------- Fenster ----------
// Zurück auf dem Handy schliesst zuerst das offene Fenster. Dafür liegt beim Öffnen
// ein Merkpunkt im Verlauf; ist beim Zurück kein Fenster offen, wird er übersprungen.
let merkpunkt = null;
function merkpunktSetzen() {
  if (merkpunkt === location.hash) return;
  try { history.pushState({ fenster: true }, ''); merkpunkt = location.hash; }
  catch { /* in einer Vorschau nicht erlaubt */ }
}
window.addEventListener('popstate', () => {
  if (history.state?.fenster) { merkpunkt = location.hash; return; }
  const war = merkpunkt;
  merkpunkt = null;
  if (war === null || war !== location.hash) return;
  const oben = $$('.overlay').at(-1);
  if (!oben) { history.back(); return; }
  oben.schliessen();
  if ($('.overlay')) merkpunktSetzen();
});

/**
 * Zeigt ein Fenster an und hält die Tastatur darin. zu() ist, was beim Antippen
 * daneben, bei Escape und beim Zurück passiert. Gibt die Funktion zurück, die es entfernt.
 */
export function fensterZeigen(d, zu) {
  const vorher = document.activeElement;
  const dialog = d.querySelector('.dialog');
  const titel = d.querySelector('h2, .dialog__frage');
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');
  dialog.tabIndex = -1;
  if (titel) { titel.id ||= 'fenster_' + Math.random().toString(36).slice(2); dialog.setAttribute('aria-labelledby', titel.id); }

  // Nur schliessen, wenn auch der Druck daneben begann, nicht beim Markieren von Text
  let daneben = false;
  d.addEventListener('pointerdown', (ev) => { daneben = ev.target === d; });
  d.addEventListener('click', (ev) => { if (daneben && ev.target === d) zu(); });
  d.addEventListener('keydown', (ev) => {
    if (ev.key !== 'Tab') return;
    const ziele = $$('button, input, select, textarea, a[href]', d).filter((k) => !k.disabled && k.offsetParent);
    const [erstes, letztes] = [ziele[0], ziele.at(-1)];
    if (!erstes) return;
    if (ev.shiftKey && (document.activeElement === erstes || document.activeElement === dialog)) { ev.preventDefault(); letztes.focus(); }
    else if (!ev.shiftKey && document.activeElement === letztes) { ev.preventDefault(); erstes.focus(); }
  });

  d.schliessen = zu;
  merkpunktSetzen();
  document.body.appendChild(d);
  dialog.focus();
  return () => {
    if (!d.isConnected) return;
    d.remove();
    if (vorher?.isConnected) vorher.focus({ preventScroll: true });
  };
}

/** Ja/Nei-Frage. Gibt ein Versprechen auf true/false zurueck. */
export function frage(text, jaText = 'Ja, machen') {
  return new Promise((fertig) => {
    const d = el(`
      <div class="overlay">
        <div class="dialog dialog--klein">
          <p class="dialog__frage">${esc(text)}</p>
          <div class="dialog__knoepfe">
            <button class="knopf knopf--still" data-nei>Abbrechen</button>
            <button class="knopf knopf--gfahr" data-ja>${esc(jaText)}</button>
          </div>
        </div>
      </div>`);
    const schliess = (antwort) => { weg(); fertig(antwort); };
    d.querySelector('[data-nei]').onclick = () => schliess(false);
    d.querySelector('[data-ja]').onclick = () => schliess(true);
    const weg = fensterZeigen(d, () => schliess(false));
  });
}

/**
 * Formular in einem Fenster. felder = Liste von Feld-Beschreibungen.
 * Gibt die eingegebenen Werte zurueck, oder null bei Abbruch.
 */
/**
 * @param beiAenderung  optionaler Rückruf (feldName, form) – läuft einmal beim
 *   Öffnen und danach bei jeder Eingabe. Damit können sich Felder gegenseitig
 *   beeinflussen, z.B. "Nummernserie ergibt sich aus dem Lagerort".
 * @param speichern  async (werte): das Fenster bleibt offen, bis es fertig ist. Geht etwas
 *   schief, steht der Fehler im Fenster und alles Getippte ist noch da. Darum muss
 *   speichern mehrmals laufen dürfen, ohne doppelt zu buchen.
 * @param loeschen  optional { text, frage, tun }: roter Knopf unten links.
 */
export function formular({ titel, felder, absenden = 'Speichern', breit = false,
                           kopfKnopf = null, beiAenderung = null,
                           speichern = null, loeschen = null }) {
  return new Promise((fertig) => {
    const d = el(`
      <div class="overlay">
        <div class="dialog${breit ? ' dialog--breit' : ''}">
          ${dialogKopf(esc(titel), kopfKnopf
            ? `<button type="button" class="knopf knopf--klein" data-kopfknopf>${kopfKnopf.symbol ? symbol(kopfKnopf.symbol, 20) : ''}${esc(kopfKnopf.text)}</button>` : '')}
          <form class="dialog__form" novalidate></form>
          <p class="dialog__fehler" role="alert" hidden></p>
          <div class="dialog__knoepfe">
            ${loeschen ? `<button type="button" class="knopf knopf--gfahr dialog__links" data-weg>${esc(loeschen.text)}</button>` : ''}
            <button type="button" class="knopf knopf--still" data-nei>Abbrechen</button>
            <button type="submit" class="knopf knopf--haupt" data-ja>${esc(absenden)}</button>
          </div>
        </div>
      </div>`);

    const form = d.querySelector('.dialog__form');
    for (const f of felder) form.appendChild(feldBauen(f));

    let amSpeichern = false;
    const schliess = (werte) => { if (amSpeichern) return; weg(); fertig(werte); };

    /** Liest den aktuellen Stand aller Felder aus. */
    const werteLesen = () => {
      const werte = {};
      for (const f of felder) {
        if (f.art === 'ueberschrift') continue;
        const knoten = form.querySelector(`[name="${f.name}"]`);
        if (!knoten) continue;
        if (f.art === 'schalter') werte[f.name] = knoten.checked;
        else if (f.art === 'datei') werte[f.name] = knoten.files[0] || null;
        else if (f.art === 'zahl') werte[f.name] = zahlLesen(knoten.value);
        else werte[f.name] = knoten.value.trim() === '' ? null : knoten.value.trim();
      }
      return werte;
    };

    const meldung = d.querySelector('.dialog__fehler');
    /** Führt tun() aus und schliesst erst danach. Bei einem Fehler bleibt alles stehen. */
    const ausfuehren = async (tun, ergebnis, knopf, warteText) => {
      if (amSpeichern) return;
      amSpeichern = true;
      meldung.hidden = true;
      const knoepfe = $$('button', d);
      const text = knopf.textContent;
      knoepfe.forEach((k) => { k.disabled = true; });
      knopf.textContent = warteText;
      try {
        // Ein Foto braucht auf schlechtem Netz länger
        await mitZeitlimit(tun(), form.querySelector('[type="file"]')?.files.length ? 120000 : 30000,
          'Die Datenbank antwortet nicht. Internet prüfen und nochmal versuchen.');
        amSpeichern = false;
        schliess(ergebnis);
      } catch (e) {
        console.error(e);
        amSpeichern = false;
        knoepfe.forEach((k) => { k.disabled = false; });
        knopf.textContent = text;
        meldung.textContent = fehlerText(e);
        meldung.hidden = false;
        knopf.focus();
      }
    };

    const absendenTun = () => {
      zahlenPruefen(form);
      if (!form.reportValidity()) return;
      const werte = werteLesen();
      if (speichern) ausfuehren(() => speichern(werte), werte, d.querySelector('[data-ja]'), 'Speichert …');
      else schliess(werte);
    };

    if (loeschen) {
      d.querySelector('[data-weg]').onclick = async (ev) => {
        const knopf = ev.currentTarget;
        if (await frage(loeschen.frage, 'Ja, löschen')) ausfuehren(loeschen.tun, { geloescht: true }, knopf, 'Löscht …');
      };
    }

    // Zusatzknopf oben (z.B. "Barcode scannen"): schliesst das Fenster und
    // meldet dem Aufrufer, was gedrückt wurde – samt allem schon Getippten.
    if (kopfKnopf) {
      d.querySelector('[data-kopfknopf]').onclick = () =>
        schliess({ ...werteLesen(), __knopf: kopfKnopf.name });
    }

    d.querySelector('[data-ja]').onclick = absendenTun;
    form.onsubmit = (ev) => { ev.preventDefault(); absendenTun(); };
    d.querySelector('[data-nei]').onclick = () => schliess(null);
    d.querySelector('.dialog__zue').onclick = () => schliess(null);

    // Felder, die sich gegenseitig beeinflussen
    if (beiAenderung) {
      const reagieren = (ev) => {
        try { beiAenderung(ev?.target?.name || null, form); }
        catch (e) { console.error('Formular-Reaktion:', e); }
      };
      form.addEventListener('change', reagieren);
      form.addEventListener('input', reagieren);
      reagieren();   // einmal beim Öffnen, damit der Anfangszustand stimmt
    }

    const weg = fensterZeigen(d, () => schliess(null));
    const erstes = form.querySelector('input, select, textarea');
    if (erstes) setTimeout(() => erstes.focus(), 50);
  });
}

/** Wartet höchstens so lange, sonst gibt es eine klare Meldung statt endloser Stille. */
export function mitZeitlimit(versprechen, ms, text) {
  let uhr;
  return Promise.race([
    versprechen,
    new Promise((_, ablehnen) => { uhr = setTimeout(() => ablehnen(new Error(text)), ms); }),
  ]).finally(() => clearTimeout(uhr));
}

/** Liest «12.50», «12,50» und «1'200». Leer gibt null, Unsinn gibt NaN. */
export const zahlLesen = (text) => {
  const t = String(text).trim().replace(/['’\s]/g, '').replace(',', '.');
  if (t === '') return null;
  return /^\d*\.?\d+$|^\d+\.$/.test(t) ? Number(t) : NaN;
};

/** Prüft alle Zahlenfelder und legt die Meldung am Feld ab (für reportValidity). */
export function zahlenPruefen(form) {
  for (const f of $$('[data-zahl]', form)) {
    const n = zahlLesen(f.value);
    f.setCustomValidity(
      f.disabled || n === null ? ''
      : Number.isNaN(n) ? 'Bitte eine Zahl eingeben, zum Beispiel 12.50'
      : f.dataset.zahl === 'ganz' && !Number.isInteger(n) ? 'Bitte eine ganze Zahl eingeben'
      : f.dataset.ueber0 !== undefined && n <= 0 ? 'Bitte mehr als 0 eingeben'
      : n > 99999999 ? 'Diese Zahl ist zu gross' : '');
    f.oninput = () => f.setCustomValidity('');
  }
}

function feldBauen(f) {
  if (f.art === 'ueberschrift') {
    return el(`<p class="form__trenner">${esc(f.text)}</p>`);
  }

  const id = 'f_' + f.name;
  const pflicht = f.pflicht ? 'required' : '';
  const wert = f.wert ?? '';
  let eingabe;

  switch (f.art) {
    case 'auswahl': {
      const optionen = f.optionen
        .map((o) => {
          const w = typeof o === 'string' ? o : o.wert;
          const t = typeof o === 'string' ? o : o.text;
          return `<option value="${esc(w)}"${String(w) === String(wert) ? ' selected' : ''}>${esc(t)}</option>`;
        })
        .join('');
      eingabe = `<select id="${id}" name="${f.name}" ${pflicht}>
          ${f.leerText ? `<option value="">${esc(f.leerText)}</option>` : ''}${optionen}
        </select>`;
      break;
    }
    case 'lernliste': {
      // Freitext mit Vorschlaegen: neue Eintraege merkt sich die Datenbank selber
      const vorschlaege = (f.optionen || [])
        .map((o) => `<option value="${esc(typeof o === 'string' ? o : o.text)}"></option>`).join('');
      eingabe = `<input id="${id}" name="${f.name}" list="${id}_liste" value="${esc(wert)}"
                   placeholder="${esc(f.platzhalter || 'tippen oder auswählen')}" autocomplete="off" ${pflicht}>
                 <datalist id="${id}_liste">${vorschlaege}</datalist>`;
      break;
    }
    case 'zahl':
      eingabe = `<input id="${id}" name="${f.name}" type="text" inputmode="decimal"
                   data-zahl autocomplete="off" ${f.ueber0 ? 'data-ueber0' : ''} value="${esc(wert)}"
                   placeholder="${esc(f.platzhalter || '')}" ${pflicht}>`;
      break;
    case 'datum':
      eingabe = `<input id="${id}" name="${f.name}" type="date" value="${esc(wert)}" ${pflicht}>`;
      break;
    case 'notiz':
      eingabe = `<textarea id="${id}" name="${f.name}" rows="2"
                   placeholder="${esc(f.platzhalter || '')}">${esc(wert)}</textarea>`;
      break;
    case 'datei':
      eingabe = `<input id="${id}" name="${f.name}" type="file"
                   accept="${esc(f.akzeptiert || 'image/*,application/pdf')}">`;
      break;
    case 'schalter':
      return el(`<label class="form__schalter">
          <input id="${id}" name="${f.name}" type="checkbox" ${f.wert ? 'checked' : ''}>
          <span>${esc(f.label)}</span>
        </label>`);
    default:
      eingabe = `<input id="${id}" name="${f.name}" type="text" value="${esc(wert)}"
                   placeholder="${esc(f.platzhalter || '')}" ${pflicht}>`;
  }

  return el(`<div class="form__feld${f.halb ? ' form__feld--halb' : ''}">
      <label for="${id}">${esc(f.label)}${f.pflicht ? ' <em>*</em>' : ''}</label>
      ${eingabe}
      ${f.hinweis ? `<small class="form__hinweis">${esc(f.hinweis)}</small>` : ''}
    </div>`);
}

// ---------- Stammdaten, die sich selber anlernen ----------
export async function ladeLaeden() {
  const { data, error } = await db.from('laeden').select('*').order('name');
  if (error) throw error;
  return data;
}

export async function ladeProdukte() {
  const { data, error } = await db.from('produkte').select('*').order('name');
  if (error) throw error;
  return data;
}

/** Laden holen oder neu anlegen (das ist das "speichert es selber"). */
export async function ladenMerken(name) {
  if (!name) return null;
  const { data, error } = await db
    .from('laeden').upsert({ name }, { onConflict: 'name' }).select('id').single();
  if (error) throw error;
  return data.id;
}

export async function produktMerken(name, einheit = 'g', kategorie = 'Lebensmittel') {
  if (!name) return null;
  const { data: vorhanden } = await db.from('produkte').select('id').eq('name', name).maybeSingle();
  if (vorhanden) return vorhanden.id;
  const { data, error } = await db
    .from('produkte').insert({ name, standard_einheit: einheit, kategorie }).select('id').single();
  if (error) throw error;
  return data.id;
}

/** Naechste freie Nummer holen, z.B. KB001 / G014 / P007. */
export async function naechsteNummer(praefix) {
  const { data, error } = await db.rpc('naechste_nummer', { p_praefix: praefix });
  if (error) throw error;
  return data;
}

// ---------- Ladeanzeige ----------
export const laedt = (text = 'Lädt …') =>
  `<div class="laedt"><span class="laedt__punkt"></span>${esc(text)}</div>`;

export const leer = (icon, text, tipp = '') =>
  `<div class="leer"><div class="leer__icon">${symbol(icon, 40)}</div><p>${esc(text)}</p>
   ${tipp ? `<small>${esc(tipp)}</small>` : ''}</div>`;
