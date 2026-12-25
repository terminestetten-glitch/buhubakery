// ============================================================
// Buchhaltung: Ausgaben (mit Kassenzettel) und Einnahmen
// ============================================================
import {
  db, $, el, esc, chf, datum, heute, isoTag, monatsGrenzen, monatsName, summe, toast, fehler, frage, formular,
  ladeLaeden, ladenMerken, naechsteNummer, laedt, leer,
} from './core.js';
import { lagerAusAusgabe } from './lager.js';

let filterMonat = heute().slice(0, 7);   // 'JJJJ-MM', leer = ganzes Jahr
let filterArt = 'alle';

/** Umschalter oben: die Buchungen eines Monats oder das ganze Jahr auf einen Blick. */
export function umschalter(aktiv, geheZu) {
  const leiste = el(`
    <div class="umschalter" role="group" aria-label="Ansicht">
      <button type="button" data-ziel="buchhaltung" aria-pressed="${aktiv === 'buchhaltung'}">Buchungen</button>
      <button type="button" data-ziel="jahr" aria-pressed="${aktiv === 'jahr'}">Jahr</button>
    </div>`);
  leiste.onclick = (ev) => {
    const ziel = ev.target.dataset.ziel;
    if (ziel && ziel !== aktiv) geheZu(ziel);
  };
  return leiste;
}

export async function zeigeBuchhaltung(wurzel, geheZu) {
  wurzel.innerHTML = `
    <div class="seite__kopf">
      <button class="knopf" id="neu-einnahme">+ Einnahme</button>
      <button class="knopf knopf--haupt" id="neu-ausgabe">+ Ausgabe</button>
    </div>
    <div class="gitter gitter--3" id="kennzahlen"></div>
    <div class="karte">
      <div class="werkzeuge">
        <select id="f-monat" aria-label="Zeitraum"></select>
        <select id="f-art" aria-label="Art">
          <option value="alle">Alles</option>
          <option value="ausgaben">Nur Ausgaben</option>
          <option value="einnahmen">Nur Einnahmen</option>
        </select>
        <input class="suche" id="f-suche" type="search" placeholder="Suchen (Grund, Laden, Beleg-Nr.) …">
      </div>
      <div id="bewegungen">${laedt()}</div>
    </div>`;

  $('.seite__kopf', wurzel).prepend(umschalter('buchhaltung', geheZu));
  monatsAuswahlFuellen($('#f-monat'));
  $('#f-monat').value = filterMonat;
  $('#f-art').value = filterArt;

  $('#f-monat').onchange = (e) => { filterMonat = e.target.value; aktualisieren(); };
  $('#f-art').onchange = (e) => { filterArt = e.target.value; aktualisieren(); };
  $('#f-suche').oninput = () => aktualisieren();
  $('#neu-ausgabe').onclick = () => neueAusgabe().then(aktualisieren);
  $('#neu-einnahme').onclick = () => neueEinnahme().then(aktualisieren);

  await aktualisieren();
}

function monatsAuswahlFuellen(auswahl) {
  const jetzt = new Date();
  let html = '<option value="">Ganzes Jahr</option>';
  for (let i = 0; i < 18; i++) {
    const d = new Date(jetzt.getFullYear(), jetzt.getMonth() - i, 1);
    const wert = isoTag(d).slice(0, 7);
    html += `<option value="${wert}">${monatsName(d.getMonth())} ${d.getFullYear()}</option>`;
  }
  auswahl.innerHTML = html;
}

/** Zeitraum als [von, bis] für den aktuellen Filter. */
function zeitraum() {
  if (filterMonat) {
    const [j, m] = filterMonat.split('-').map(Number);
    return monatsGrenzen(j, m - 1);
  }
  const j = new Date().getFullYear();
  return [`${j}-01-01`, `${j}-12-31`];
}

async function aktualisieren() {
  const [von, bis] = zeitraum();
  const suche = ($('#f-suche')?.value || '').toLowerCase().trim();

  try {
    const [ausgabenErg, einnahmenErg] = await Promise.all([
      db.from('ausgaben')
        .select('*, laeden(name)')
        .gte('datum', von).lte('datum', bis)
        .order('datum', { ascending: false }),
      db.from('einnahmen')
        .select('*, produktionen(code)')
        .gte('datum', von).lte('datum', bis)
        .order('datum', { ascending: false }),
    ]);
    if (ausgabenErg.error) throw ausgabenErg.error;
    if (einnahmenErg.error) throw einnahmenErg.error;

    const ausgaben = ausgabenErg.data;
    const einnahmen = einnahmenErg.data;

    const summeAus = summe(ausgaben);
    const summeEin = summe(einnahmen);
    const saldo = summeEin - summeAus;

    $('#kennzahlen').innerHTML = `
      <div class="kennzahl kennzahl--gruen">
        <div class="kennzahl__label">Einnahmen</div>
        <div class="kennzahl__wert">${chf(summeEin)}</div>
        <div class="kennzahl__zusatz">${einnahmen.length} Buchung${einnahmen.length === 1 ? '' : 'en'}</div>
      </div>
      <div class="kennzahl kennzahl--rot">
        <div class="kennzahl__label">Ausgaben</div>
        <div class="kennzahl__wert">${chf(summeAus)}</div>
        <div class="kennzahl__zusatz">${ausgaben.length} Beleg${ausgaben.length === 1 ? '' : 'e'}</div>
      </div>
      <div class="kennzahl ${saldo >= 0 ? 'kennzahl--gruen' : 'kennzahl--rot'}">
        <div class="kennzahl__label">Saldo</div>
        <div class="kennzahl__wert">${saldo >= 0 ? '+' : '−'}${chf(Math.abs(saldo))}</div>
        <div class="kennzahl__zusatz">${filterMonat ? 'in diesem Monat' : 'in diesem Jahr'}</div>
      </div>`;

    // Beide Arten in eine Liste, nach Datum sortiert
    let bewegungen = [];
    if (filterArt !== 'einnahmen') bewegungen.push(...ausgaben.map((a) => ({ ...a, typ: 'aus' })));
    if (filterArt !== 'ausgaben') bewegungen.push(...einnahmen.map((e) => ({ ...e, typ: 'ein' })));
    bewegungen.sort((a, b) => (a.datum < b.datum ? 1 : a.datum > b.datum ? -1 : 0));

    if (suche) {
      bewegungen = bewegungen.filter((b) =>
        [b.grund, b.beleg_nr, b.kunde, b.notiz, b.laeden?.name, b.produktionen?.code]
          .filter(Boolean).join(' ').toLowerCase().includes(suche));
    }

    const behaelter = $('#bewegungen');
    if (!bewegungen.length) {
      behaelter.innerHTML = leer('beleg', 'Noch nichts gebucht in diesem Zeitraum',
        'Mit «+ Ausgabe» erfasst du einen Kassenzettel.');
      return;
    }

    behaelter.innerHTML = '';
    for (const b of bewegungen) behaelter.appendChild(bewegungsZeile(b));
  } catch (e) {
    fehler(e);
  }
}

function bewegungsZeile(b) {
  const istAus = b.typ === 'aus';
  const titel = istAus ? (b.grund || 'Ausgabe') : (b.kunde || 'Einnahme');
  const teile = [datum(b.datum)];
  if (istAus) {
    if (b.laeden?.name) teile.push(b.laeden.name);
    teile.push(b.beleg_nr);
  } else if (b.produktionen?.code) {
    teile.push('aus ' + b.produktionen.code);
  }
  if (b.notiz) teile.push(b.notiz);

  const zeile = el(`
    <div class="zeile zeile--klickbar">
      <div class="zeile__haupt">
        <div class="zeile__titel">${esc(titel)}</div>
        <div class="zeile__unter">${teile.map((t) => `<span>${esc(t)}</span>`).join('')}</div>
      </div>
      ${b.beleg_datei ? '<button class="knopf knopf--still knopf--klein" data-beleg>Beleg</button>' : ''}
      <div class="zeile__betrag zeile__betrag--${istAus ? 'aus' : 'ein'}">
        ${istAus ? '−' : '+'}${chf(b.betrag_chf)}
      </div>
    </div>`);

  const belegKnopf = zeile.querySelector('[data-beleg]');
  if (belegKnopf) {
    belegKnopf.onclick = (ev) => { ev.stopPropagation(); belegOeffnen(b.beleg_datei); };
  }
  zeile.onclick = () => bewegungBearbeiten(b);
  return zeile;
}

async function belegOeffnen(pfad) {
  // Fenster sofort öffnen: nach dem Warten würde das iPhone es blockieren
  const fenster = window.open('', '_blank');
  try {
    const { data, error } = await db.storage.from('belege').createSignedUrl(pfad, 3600);
    if (error) throw error;
    if (!fenster) { location.href = data.signedUrl; return; }
    fenster.opener = null;
    fenster.location.href = data.signedUrl;
  } catch (e) { fenster?.close(); fehler(e); }
}

// ---------------- Ausgabe erfassen ----------------
export async function neueAusgabe() {
  try {
    const [laeden, gruendeErg] = await Promise.all([
      ladeLaeden(),
      db.from('ausgabe_gruende').select('*').order('sortierung'),
    ]);
    if (gruendeErg.error) throw gruendeErg.error;
    const gruende = gruendeErg.data;

    const werte = await formular({
      titel: 'Neue Ausgabe',
      absenden: 'Buchen',
      felder: [
        { name: 'betrag_chf', label: 'Betrag in CHF', art: 'zahl', schritt: '0.05', min: '0',
          pflicht: true, halb: true, platzhalter: '0.00' },
        { name: 'datum', label: 'Datum', art: 'datum', wert: heute(), pflicht: true, halb: true },
        { name: 'grund', label: 'Grund', art: 'auswahl', pflicht: true,
          optionen: gruende.map((g) => g.name), wert: 'Lebensmittel' },
        { name: 'laden', label: 'In welchem Laden gekauft', art: 'lernliste',
          optionen: laeden.map((l) => l.name),
          hinweis: 'Neue Läden merkt sich die Liste automatisch.' },
        { name: 'beleg', label: 'Kassenzettel anhängen', art: 'datei',
          hinweis: 'Foto oder PDF – bekommt automatisch eine Beleg-Nummer.' },
        { name: 'notiz', label: 'Notiz', art: 'notiz' },
      ],
    });
    if (!werte) return false;

    const belegNr = await naechsteNummer('KB');
    const ladenId = await ladenMerken(werte.laden);

    // Kassenzettel hochladen, falls vorhanden
    let belegPfad = null;
    if (werte.beleg) {
      const endung = (werte.beleg.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '');
      belegPfad = `${werte.datum.slice(0, 7)}/${belegNr}.${endung}`;
      const { error } = await db.storage.from('belege')
        .upload(belegPfad, werte.beleg, { upsert: true, contentType: werte.beleg.type });
      if (error) throw error;
    }

    const { data: ausgabe, error } = await db.from('ausgaben').insert({
      beleg_nr: belegNr,
      datum: werte.datum,
      betrag_chf: werte.betrag_chf,
      grund: werte.grund,
      laden_id: ladenId,
      beleg_datei: belegPfad,
      notiz: werte.notiz,
    }).select('*').single();
    if (error) throw error;

    toast(`${belegNr} gebucht – CHF ${chf(werte.betrag_chf)}`);

    // Wenn es Lebensmittel sind: gleich ins Lager eintragen
    const grundInfo = gruende.find((g) => g.name === werte.grund);
    if (grundInfo?.ist_lebensmittel) {
      const jetztEintragen = await frage(
        'Das sind Lebensmittel. Sollen sie jetzt in den Lagerbestand?', 'Ja, ins Lager');
      if (jetztEintragen) {
        await lagerAusAusgabe({ ...ausgabe, ladenName: werte.laden });
      }
    }
    return true;
  } catch (e) {
    fehler(e);
    return false;
  }
}

// ---------------- Einnahme erfassen ----------------
export async function neueEinnahme(vorgabe = {}) {
  try {
    const werte = await formular({
      titel: 'Neue Einnahme',
      absenden: 'Buchen',
      felder: [
        { name: 'betrag_chf', label: 'Betrag in CHF', art: 'zahl', schritt: '0.05', min: '0',
          pflicht: true, halb: true, wert: vorgabe.betrag_chf ?? '' },
        { name: 'datum', label: 'Datum', art: 'datum', wert: vorgabe.datum || heute(), pflicht: true, halb: true },
        { name: 'kunde', label: 'Von wem', art: 'text', wert: vorgabe.kunde || '',
          platzhalter: 'Name oder Anlass' },
        { name: 'notiz', label: 'Notiz', art: 'notiz' },
      ],
    });
    if (!werte) return false;

    const { error } = await db.from('einnahmen').insert({
      datum: werte.datum,
      betrag_chf: werte.betrag_chf,
      kunde: werte.kunde,
      notiz: werte.notiz,
      produktion_id: vorgabe.produktion_id || null,
    });
    if (error) throw error;
    toast(`Einnahme von CHF ${chf(werte.betrag_chf)} gebucht`);
    return true;
  } catch (e) {
    fehler(e);
    return false;
  }
}

// ---------------- Bearbeiten / Löschen ----------------
async function bewegungBearbeiten(b) {
  const istAus = b.typ === 'aus';
  const tabelle = istAus ? 'ausgaben' : 'einnahmen';

  const felder = [
    { name: 'betrag_chf', label: 'Betrag in CHF', art: 'zahl', schritt: '0.05', min: '0',
      pflicht: true, halb: true, wert: b.betrag_chf },
    { name: 'datum', label: 'Datum', art: 'datum', wert: b.datum, pflicht: true, halb: true },
  ];
  if (istAus) {
    const { data: gruende } = await db.from('ausgabe_gruende').select('name').order('sortierung');
    felder.push({ name: 'grund', label: 'Grund', art: 'auswahl', pflicht: true,
      optionen: (gruende || []).map((g) => g.name), wert: b.grund });
  } else {
    felder.push({ name: 'kunde', label: 'Von wem', art: 'text', wert: b.kunde || '' });
  }
  felder.push({ name: 'notiz', label: 'Notiz', art: 'notiz', wert: b.notiz || '' });

  const werte = await formular({
    titel: istAus ? `Beleg ${b.beleg_nr}` : 'Einnahme',
    felder,
  });
  if (!werte) return;

  try {
    const { error } = await db.from(tabelle).update(werte).eq('id', b.id);
    if (error) throw error;
    toast('Gespeichert');
    aktualisieren();
  } catch (e) { fehler(e); }
}
