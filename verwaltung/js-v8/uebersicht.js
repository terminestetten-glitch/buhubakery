// ============================================================
// Übersicht: die Startseite. Soll in fünf Sekunden beantworten:
// Was muss zuerst weg? Was fehlt? Wie steht der Monat?
// ============================================================
import {
  db, $, $$, el, einzeln, esc, chf, menge, datum, heute, isoTag, monatsGrenzen, monatsName, summe,
  ORTE, frist, fristChip, tageBis, symbol,
  toast, fehler, laedt, leer,
} from './core.js';
import { artikelDetail, artikelErfassen, ladeBestand, ladeWarntage } from './lager.js';
import { neueAusgabe, neueEinnahme } from './buchhaltung.js';
import { jahrWaehlen } from './jahr.js';

const TATEN = [
  { name: 'ausgabe',    text: 'Ausgabe',    symbol: 'beleg',  tun: neueAusgabe },
  { name: 'artikel',    text: 'Einlagern',  symbol: 'kuehl',  tun: artikelErfassen },
  { name: 'produktion', text: 'Produktion', symbol: 'cookie' },
  { name: 'einnahme',   text: 'Einnahme',   symbol: 'geld',   tun: neueEinnahme },
];

export async function zeigeUebersicht(wurzel, geheZu) {
  wurzel.innerHTML = `
    <div class="taten">
      ${TATEN.map((t, i) => `
        <button class="tat${i ? '' : ' tat--haupt'}" data-tun="${t.name}">${symbol(t.symbol, 26)}${t.text}</button>`).join('')}
    </div>

    <div class="spalten">
      <div class="spalte">
        <div class="karte">
          <div class="karte__kopf"><h2>Zuerst aufbrauchen</h2></div>
          <div id="u-aufbrauchen">${laedt()}</div>
        </div>
        <div class="karte">
          <div class="karte__kopf"><h2>Einkaufen</h2></div>
          <div id="u-einkaufen">${laedt()}</div>
        </div>
        <div class="karte">
          <div class="karte__kopf"><h2>Angebrochen</h2>
            <button class="link" data-zu="lager">Zum Lager</button></div>
          <div id="u-offen">${laedt()}</div>
        </div>
      </div>
      <div class="spalte">
        <button class="karte monatskarte" data-zu="buchhaltung" id="u-monat">${laedt()}</button>
        <div class="karte">
          <div class="karte__kopf"><h2>Die letzten Monate</h2>
            <button class="link" data-zu="jahr">Ganzes Jahr</button></div>
          <div id="u-verlauf">${laedt()}</div>
        </div>
        <div class="karte">
          <div class="karte__kopf"><h2>Zuletzt gebucht</h2>
            <button class="link" data-zu="buchhaltung">Alle</button></div>
          <div id="u-buchungen">${laedt()}</div>
        </div>
      </div>
    </div>`;

  $$('[data-zu]', wurzel).forEach((k) => { k.onclick = () => geheZu(k.dataset.zu); });
  $$('[data-tun]', wurzel).forEach((k) => {
    const { tun } = TATEN.find((t) => t.name === k.dataset.tun);
    k.onclick = tun ? einzeln(async () => { if (await tun()) await laden(geheZu); }) : () => geheZu('produktion');
  });

  await laden(geheZu, true);
}

// ---------------- Daten holen und zeichnen ----------------
async function laden(geheZu, erstesMal = false) {
  const jetzt = new Date();
  // Sechs Monate zurück, damit der Verlauf etwas zeigt
  const [von] = monatsGrenzen(jetzt.getFullYear(), jetzt.getMonth() - 5);
  const [, bis] = monatsGrenzen(jetzt.getFullYear(), jetzt.getMonth());

  try {
    const [aus, ein, bestand, warnTage, erledigt] = await Promise.all([
      db.from('ausgaben').select('datum, betrag_chf, grund, beleg_nr, laeden(name)')
        .gte('datum', von).lte('datum', bis).order('datum', { ascending: false }),
      db.from('einnahmen').select('datum, betrag_chf, kunde')
        .gte('datum', von).lte('datum', bis).order('datum', { ascending: false }),
      ladeBestand(), ladeWarntage(), ladeErledigt(),
    ]);
    for (const r of [aus, ein]) if (r.error) throw r.error;
    // Inzwischen auf eine andere Seite gewechselt? Dann gibt es nichts zu zeichnen.
    if (!$('#u-monat')) return;

    const monate = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(jetzt.getFullYear(), jetzt.getMonth() - i, 1);
      const imMonat = (b) => b.datum.startsWith(isoTag(d).slice(0, 7));
      const e = ein.data.filter(imMonat), a = aus.data.filter(imMonat);
      monate.push({ jahr: d.getFullYear(), name: monatsName(d.getMonth()), ein: summe(e), aus: summe(a), anzahl: e.length + a.length });
    }

    const neu = () => laden(geheZu);
    aufbrauchenZeigen(bestand, warnTage, neu);
    einkaufenZeigen(bestand, erledigt);
    angebrocheneZeigen(bestand.filter((b) => b.status === 'geoeffnet'), neu);
    monatZeigen(monate.at(-1), monate.at(-2));
    verlaufZeigen(monate, geheZu);
    buchungenZeigen(aus.data, ein.data, heute().slice(0, 7));
  } catch (e) {
    if (erstesMal) throw e;
    if ($('#u-monat')) fehler(e);
  }
}

const vorzeichen = (n) => (n >= 0 ? '+' : '−') + chf(Math.abs(n));

function monatZeigen(jetzt, vor) {
  const saldo = jetzt.ein - jetzt.aus;
  const diff = Math.round((saldo - (vor.ein - vor.aus)) * 100) / 100;
  const vergleich = !vor.anzahl ? `Im ${vor.name} war nichts gebucht`
    : diff === 0 ? `Gleich viel wie im ${vor.name}`
    : `${chf(Math.abs(diff))} ${diff > 0 ? 'mehr' : 'weniger'} als im ${vor.name}`;

  $('#u-monat').innerHTML = `
    <h2>${esc(jetzt.name)}</h2>
    <strong class="monatskarte__saldo ${saldo >= 0 ? 'ein' : 'aus'}">${vorzeichen(saldo)}</strong>
    <span class="monatskarte__mehr">${chf(jetzt.ein)} eingenommen, ${chf(jetzt.aus)} ausgegeben<br>${esc(vergleich)}</span>`;
}

function aufbrauchenZeigen(bestand, warnTage, neu) {
  const box = $('#u-aufbrauchen');
  const liste = bestand
    .filter((b) => b.status !== 'aufgebraucht' && frist(b))
    .map((b) => ({ ...b, tage: tageBis(frist(b)) }))
    .filter((b) => b.tage <= warnTage)
    .sort((a, b) => a.tage - b.tage);

  if (!liste.length) {
    box.innerHTML = `<p class="ruhig">In den nächsten ${warnTage} Tagen läuft nichts ab.</p>`;
    return;
  }

  const zeigen = (wieViele) => {
    box.innerHTML = '';
    for (const b of liste.slice(0, wieViele)) {
      const zeile = el(`
        <button class="zeile zeile--klickbar">
          <span class="zeile__haupt">
            <span class="zeile__titel">${esc(b.produkte?.name || '?')}</span>
            <span class="zeile__unter"><span>${esc(ORTE[b.ort].name)}</span><span>${esc(b.code)}</span></span>
          </span>
          ${fristChip(b.tage)}
        </button>`);
      zeile.onclick = () => artikelDetail(b, neu);
      box.appendChild(zeile);
    }
    if (liste.length > wieViele) {
      const mehr = el(`<button class="link">Alle ${liste.length} zeigen</button>`);
      mehr.onclick = () => zeigen(liste.length);
      box.appendChild(mehr);
    }
  };
  zeigen(5);
}

// ---------------- Einkaufen ----------------
// Vorschlag aus dem Lager: was leer ist oder zur Neige geht. Abgehaktes merkt
// sich die Tabelle einstellungen, zusammen mit dem Artikel, der zuletzt da war.
// Wird das Produkt neu eingelagert und geht wieder aus, erscheint es von selbst.
const GRUNDEINHEIT = { kg: ['g', 1000], l: ['ml', 1000] };
const umrechnen = (n, einheit) => {
  const [basis, faktor] = GRUNDEINHEIT[einheit] || [einheit, 1];
  return { n: Number(n) * faktor, einheit: basis };
};
const KNAPP = 0.2;            // unter einem Fünftel einer Packung
const VERGESSEN = 180;        // so viele Tage nach dem Kauf nicht mehr vorschlagen

function einkaufsliste(bestand) {
  const nachProdukt = new Map();
  for (const b of bestand) {
    if (!b.produkte) continue;
    if (!nachProdukt.has(b.produkte.id)) nachProdukt.set(b.produkte.id, []);
    nachProdukt.get(b.produkte.id).push(b);
  }

  const liste = [];
  for (const [id, artikel] of nachProdukt) {
    const letzter = artikel.reduce((a, b) =>
      (b.kaufdatum > a.kaufdatum || (b.kaufdatum === a.kaufdatum && b.code > a.code) ? b : a));
    const packung = umrechnen(letzter.menge, letzter.einheit);
    const da = artikel.filter((b) => b.status !== 'aufgebraucht');
    const reste = da.map((b) => umrechnen(b.restmenge ?? b.menge, b.einheit));
    // Stück und Gramm lassen sich nicht zusammenzählen: dann lieber nichts vorschlagen
    if (reste.some((r) => r.einheit !== packung.einheit)) continue;
    const rest = reste.reduce((s, r) => s + r.n, 0);
    if (rest > packung.n * KNAPP) continue;
    if (!da.length && tageBis(letzter.kaufdatum) < -VERGESSEN) continue;

    liste.push({
      id, letzter: letzter.id, name: letzter.produkte.name,
      text: rest > 0 ? `noch ${menge(rest)} ${packung.einheit}` : 'aufgebraucht',
      rest,
    });
  }
  return liste.sort((a, b) => a.rest - b.rest || a.name.localeCompare(b.name, 'de'));
}

async function ladeErledigt() {
  const { data, error } = await db.from('einstellungen').select('wert').eq('schluessel', 'einkauf_erledigt').maybeSingle();
  if (error) throw error;
  try { return JSON.parse(data?.wert) || {}; } catch { return {}; }
}

function einkaufenZeigen(bestand, erledigt) {
  const box = $('#u-einkaufen');
  const liste = einkaufsliste(bestand).filter((p) => erledigt[p.id] !== p.letzter);
  if (!liste.length) {
    box.innerHTML = '<p class="ruhig">Es ist von allem genug da.</p>';
    return;
  }

  box.innerHTML = '';
  for (const p of liste) {
    const zeile = el(`
      <label class="zeile haken">
        <input type="checkbox">
        <span class="zeile__haupt zeile__titel">${esc(p.name)}</span>
        <span class="haken__rest">${esc(p.text)}</span>
      </label>`);
    const feld = zeile.querySelector('input');
    feld.onchange = async () => {
      feld.disabled = true;
      try {
        // Frisch lesen, damit zwei Geräte sich nicht gegenseitig überschreiben
        const stand = await ladeErledigt();
        if (feld.checked) stand[p.id] = p.letzter; else delete stand[p.id];
        const { error } = await db.from('einstellungen')
          .upsert({ schluessel: 'einkauf_erledigt', wert: JSON.stringify(stand) }, { onConflict: 'schluessel' });
        if (error) throw error;
        if (feld.checked) toast(`${p.name} abgehakt`);
      } catch (e) {
        feld.checked = !feld.checked;
        fehler(e);
      }
      feld.disabled = false;
    };
    box.appendChild(zeile);
  }
}

function angebrocheneZeigen(angebrochen, neu) {
  const box = $('#u-offen');
  if (!angebrochen.length) {
    box.innerHTML = '<p class="ruhig">Alles im Lager ist noch zu.</p>';
    return;
  }
  // Am wenigsten übrig zuerst – das geht als Nächstes aus
  const anteil = (b) => (b.menge > 0 ? Math.max(0, Math.min(1, (b.restmenge ?? b.menge) / b.menge)) : 0);
  const sortiert = [...angebrochen].sort((a, b) => anteil(a) - anteil(b));

  box.innerHTML = '';
  for (const b of sortiert.slice(0, 6)) {
    const zeile = el(`
      <button class="zeile zeile--klickbar">
        <span class="zeile__haupt">
          <span class="zeile__titel">${esc(b.produkte?.name || '?')}</span>
          <span class="zeile__unter">
            <span>${esc(ORTE[b.ort].name)}</span>
            <span>${b.restmenge_ca ? '~' : ''}${menge(b.restmenge ?? b.menge)} von ${menge(b.menge)} ${esc(b.einheit)}</span>
          </span>
          <span class="balken"><span class="balken__fuell${anteil(b) <= KNAPP ? ' balken__fuell--knapp' : ''}"
            style="width:${(anteil(b) * 100).toFixed(0)}%"></span></span>
        </span>
      </button>`);
    zeile.onclick = () => artikelDetail(b, neu);
    box.appendChild(zeile);
  }
}

function buchungenZeigen(ausgaben, einnahmen, monat) {
  const alle = [
    ...ausgaben.filter((a) => a.datum.startsWith(monat)).map((a) => ({ ...a, typ: 'aus' })),
    ...einnahmen.filter((e) => e.datum.startsWith(monat)).map((e) => ({ ...e, typ: 'ein' })),
  ].sort((a, b) => (a.datum < b.datum ? 1 : -1)).slice(0, 6);

  $('#u-buchungen').innerHTML = alle.length
    ? alle.map((b) => `
        <div class="zeile">
          <div class="zeile__haupt">
            <div class="zeile__titel">${b.typ === 'aus'
              ? esc(b.grund) : esc(b.kunde || 'Einnahme')}</div>
            <div class="zeile__unter">
              <span>${esc(datum(b.datum))}</span>
              ${b.laeden?.name ? `<span>${esc(b.laeden.name)}</span>` : ''}
              ${b.beleg_nr ? `<span>${esc(b.beleg_nr)}</span>` : ''}</div>
          </div>
          <div class="zeile__betrag zeile__betrag--${b.typ}">
            ${b.typ === 'aus' ? '−' : '+'}${chf(b.betrag_chf)}</div>
        </div>`).join('')
    : leer('beleg', 'Diesen Monat noch nichts gebucht');
}

/** Sechs Monatssäulen nebeneinander – zeigt den Gang der Dinge auf einen Blick. */
function verlaufZeigen(monate, geheZu) {
  const groesster = Math.max(1, ...monate.flatMap((m) => [m.ein, m.aus]));

  const box = $('#u-verlauf');
  box.innerHTML = `
    <div class="verlauf">
      ${monate.map((m, i) => `
        <button type="button" class="verlauf__monat${i === monate.length - 1 ? ' verlauf__monat--jetzt' : ''}">
          <div class="verlauf__saeulen">
            <span class="verlauf__saeule verlauf__saeule--ein"
                  style="height:${Math.max(2, m.ein / groesster * 100)}%"
                  title="Einnahmen ${chf(m.ein)}"></span>
            <span class="verlauf__saeule verlauf__saeule--aus"
                  style="height:${Math.max(2, m.aus / groesster * 100)}%"
                  title="Ausgaben ${chf(m.aus)}"></span>
          </div>
          <span class="verlauf__name">${esc(m.name.slice(0, 3))}</span>
          <span class="verlauf__saldo ${m.ein - m.aus >= 0 ? 'plus' : 'minus'}">
            ${m.anzahl ? vorzeichen(Math.round(m.ein - m.aus)).slice(0, -3) : '–'}
          </span>
        </button>`).join('')}
    </div>
    <div class="verlauf__legende">
      <span><i class="punkt punkt--ein"></i> Einnahmen</span>
      <span><i class="punkt punkt--aus"></i> Ausgaben</span>
    </div>`;

  box.querySelectorAll('.verlauf__monat').forEach((k, i) => {
    k.onclick = () => { jahrWaehlen(monate[i].jahr); geheZu('jahr'); };
  });
}
