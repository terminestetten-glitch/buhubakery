// ============================================================
// Produktion: verbraucht geöffneten Lagerbestand, erzeugt Cookies
// und bucht die Einnahme zurück in die Buchhaltung.
// ============================================================
import {
  db, $, el, einzeln, esc, chf, menge, datum, heute,
  SORTEN, GROESSEN, ORTE, symbol, dialogKopf, fensterZeigen, zahlLesen, zahlenPruefen, mitZeitlimit,
  toast, fehler, fehlerText, frage, formular, laedt, leer,
} from './core.js';
import { geoeffneterBestand } from './lager.js';

const AUSWAHL = `*,
  produktion_output(id, sorte, groesse, anzahl),
  produktion_verbrauch(id, menge, einheit, bestand(code, produkte(name)))`;

export async function zeigeProduktion(wurzel) {
  wurzel.innerHTML = `
    <div class="seite__kopf">
      <button class="knopf knopf--haupt" id="neu-produktion">+ Neue Produktion</button>
    </div>
    <div class="gitter gitter--3" id="prod-kennzahlen"></div>
    <div class="karte">
      <div class="karte__kopf"><h2>Alle Produktionen</h2></div>
      <div id="prod-liste">${laedt()}</div>
    </div>`;

  $('#neu-produktion').onclick = einzeln(async () => { if (await neueProduktion()) await aktualisieren(); });
  await aktualisieren(true);
}

async function aktualisieren(erstesMal = false) {
  try {
    const { data, error } = await db.from('produktionen').select(AUSWAHL).order('code', { ascending: false });
    if (error) throw error;

    if (!$('#prod-liste')) return;   // inzwischen auf einer anderen Seite
    kennzahlenZeichnen(data);

    const liste = $('#prod-liste');
    if (!data.length) {
      liste.innerHTML = leer('cookie', 'Noch nichts produziert',
        'Mit «+ Neue Produktion» hältst du einen Backtag fest.');
      return;
    }
    liste.innerHTML = '';
    for (const p of data) liste.appendChild(produktionsZeile(p));
  } catch (e) {
    if (erstesMal) throw e;
    if ($('#prod-liste')) fehler(e);
  }
}

function kennzahlenZeichnen(alle) {
  const cookies = alle.reduce((s, p) =>
    s + (p.produktion_output || []).reduce((t, o) => t + o.anzahl, 0), 0);
  const einnahmen = alle.reduce((s, p) => s + Number(p.einnahme_chf || 0), 0);
  const monat = heute().slice(0, 7);
  const diesenMonat = alle.filter((p) => (p.ausgabe_am || p.gebacken_am || '').startsWith(monat)).length;

  $('#prod-kennzahlen').innerHTML = `
    <div class="kennzahl">
      <div class="kennzahl__label">Produktionen</div>
      <div class="kennzahl__wert">${alle.length}</div>
      <div class="kennzahl__zusatz">${diesenMonat} in diesem Monat</div>
    </div>
    <div class="kennzahl kennzahl--honig">
      <div class="kennzahl__label">Cookies total</div>
      <div class="kennzahl__wert">${cookies}</div>
      <div class="kennzahl__zusatz">über alle Produktionen</div>
    </div>
    <div class="kennzahl kennzahl--gruen">
      <div class="kennzahl__label">Eingenommen</div>
      <div class="kennzahl__wert">${chf(einnahmen)}</div>
      <div class="kennzahl__zusatz">aus Produktionen</div>
    </div>`;
}

function produktionsZeile(p) {
  const anzahl = (p.produktion_output || []).reduce((s, o) => s + o.anzahl, 0);
  const sorten = (p.produktion_output || [])
    .map((o) => `${o.anzahl}× ${o.sorte}${o.groesse !== '30g' ? ` (${o.groesse})` : ''}`).join(', ');
  const unten = [];
  if (p.fuer_wen) unten.push('für ' + p.fuer_wen);
  if (sorten) unten.push(sorten);
  const wann = p.ausgabe_am || p.verpackt_am || p.gebacken_am || p.teig_am;
  if (wann) unten.push(datum(wann));
  unten.push(`${(p.produktion_verbrauch || []).length} Zutaten verbraucht`);

  const zeile = el(`
    <button type="button" class="zeile zeile--klickbar">
      <span class="zeile__haupt">
        <span class="zeile__titel">
          <span class="chip chip--code">${esc(p.code)}</span>
          ${anzahl} Cookie${anzahl === 1 ? '' : 's'}
        </span>
        <span class="zeile__unter">${unten.map((u) => `<span>${esc(u)}</span>`).join('')}</span>
      </span>
      ${p.einnahme_chf
        ? `<span class="zeile__betrag zeile__betrag--ein">+${chf(p.einnahme_chf)}</span>` : ''}
    </button>`);
  zeile.onclick = () => produktionDetail(p);
  return zeile;
}

// ---------------- Neue Produktion ----------------
async function neueProduktion() {
  let vorrat;
  try {
    vorrat = await geoeffneterBestand();
  } catch (e) { fehler(e); return false; }

  if (!vorrat.length) {
    const trotzdem = await frage(
      'Im Lager ist gerade nichts geöffnet. Produktion trotzdem ohne Zutaten erfassen?', 'Ja, trotzdem');
    if (!trotzdem) return false;
  }

  return new Promise((fertig) => {
    const d = el(`
      <div class="overlay">
        <div class="dialog dialog--breit">
          ${dialogKopf(`Neue Produktion`)}
          <form class="dialog__form" style="display:block" novalidate>

            <p class="form__trenner">Was wurde verbraucht</p>
            <p class="form__hinweis" style="margin-bottom:10px">
              Zutaten aus dem geöffneten Bestand anklicken und Menge eintragen.
              Die Restmenge im Lager wird automatisch abgezogen.
            </p>
            <div class="verbrauch" id="vorrat"></div>

            <p class="form__trenner">Was ist entstanden</p>
            <div class="verbrauch" id="ausbeute"></div>
            <button type="button" class="knopf knopf--klein" id="zeile-mehr"
                    style="margin-top:8px">+ Weitere Sorte</button>

            <p class="form__trenner">Für wen und wie viel</p>
            <div class="form__paare">
              <div class="form__feld"><label for="p-fuer">Für wen produziert</label>
                <input id="p-fuer" type="text" placeholder="Name oder Anlass"></div>
              <div class="form__feld"><label for="p-einnahme">Eingenommen (CHF)</label>
                <input id="p-einnahme" type="text" inputmode="decimal" data-zahl autocomplete="off" placeholder="0.00"></div>
            </div>

            <p class="form__trenner">Wann war was</p>
            <div class="form__paare">
              <div class="form__feld"><label for="p-teig">Teig gemacht</label><input id="p-teig" type="date"></div>
              <div class="form__feld"><label for="p-backen">Gebacken</label><input id="p-backen" type="date" value="${heute()}"></div>
              <div class="form__feld"><label for="p-verpackt">Verpackt</label><input id="p-verpackt" type="date"></div>
              <div class="form__feld"><label for="p-ausgabe">Ausgegeben</label><input id="p-ausgabe" type="date"></div>
            </div>

            <div class="form__feld" style="margin-top:12px"><label for="p-notiz">Notiz</label>
              <textarea id="p-notiz" rows="2"></textarea></div>
          </form>
          <p class="dialog__fehler" role="alert" hidden></p>
          <div class="dialog__knoepfe">
            <button type="button" class="knopf knopf--still" data-nei>Abbrechen</button>
            <button type="button" class="knopf knopf--haupt" data-ja>Produktion speichern</button>
          </div>
        </div>
      </div>`);

    // --- Vorrat zum Anklicken ---
    const vorratBox = d.querySelector('#vorrat');
    if (!vorrat.length) {
      vorratBox.innerHTML = `<p style="color:var(--text-leise);font-size:.85rem">Nichts Geöffnetes im Lager.</p>`;
    }
    for (const b of vorrat) {
      const rest = b.restmenge ?? b.menge;
      const zeile = el(`
        <label class="verbrauch__zeile">
          <input type="checkbox" data-bestand="${b.id}">
          <span class="verbrauch__name">
            <strong>${esc(b.produkte?.name || '?')}</strong>
            <small>${esc(b.code)} · ${esc(ORTE[b.ort].name)} ·
              noch ${b.restmenge_ca ? '~' : ''}${menge(rest)} ${esc(b.einheit)}</small>
          </span>
          <input type="text" inputmode="decimal" data-zahl data-ueber0 required autocomplete="off" placeholder="Menge"
                 aria-label="Menge ${esc(b.produkte?.name || b.code)}" data-menge="${b.id}" disabled>
          <span style="font-size:.8rem;color:var(--text-leise);width:26px">${esc(b.einheit)}</span>
        </label>`);
      const haken = zeile.querySelector('input[type=checkbox]');
      const feld = zeile.querySelector('[data-menge]');
      haken.onchange = () => {
        feld.disabled = !haken.checked;
        if (haken.checked) { feld.focus(); }
        else feld.value = '';
      };
      vorratBox.appendChild(zeile);
    }

    // --- Ausbeute-Zeilen ---
    const ausbeuteBox = d.querySelector('#ausbeute');
    const ausbeuteZeile = () => {
      const z = el(`
        <div class="verbrauch__zeile verbrauch__zeile--ausbeute">
          <select data-sorte aria-label="Sorte">
            ${SORTEN.map((s) => `<option>${esc(s)}</option>`).join('')}
          </select>
          <select data-groesse aria-label="Grösse">
            ${GROESSEN.map((g) => `<option>${esc(g)}</option>`).join('')}
          </select>
          <input type="text" inputmode="numeric" data-zahl="ganz" data-ueber0 autocomplete="off" aria-label="Anzahl" placeholder="Anzahl" data-anzahl>
          <button type="button" class="knopf knopf--still knopf--klein" data-weg aria-label="Sorte entfernen">${symbol('zu', 18)}</button>
        </div>`);
      z.querySelector('[data-weg]').onclick = () => {
        if (ausbeuteBox.children.length > 1) z.remove();
      };
      return z;
    };
    ausbeuteBox.appendChild(ausbeuteZeile());
    d.querySelector('#zeile-mehr').onclick = () => ausbeuteBox.appendChild(ausbeuteZeile());

    let amSpeichern = false;
    const schliess = (ergebnis) => { if (amSpeichern) return; weg(); fertig(ergebnis); };
    d.querySelector('.dialog__zue').onclick = () => schliess(false);
    d.querySelector('[data-nei]').onclick = () => schliess(false);

    const form = d.querySelector('form');
    const meldung = d.querySelector('.dialog__fehler');
    const knopf = d.querySelector('[data-ja]');
    const melden = (text) => { meldung.textContent = text; meldung.hidden = !text; };
    // Beim zweiten Versuch dieselbe Produktion: die Datenbank legt sie nur einmal an
    const id = crypto.randomUUID();
    const wert = (feld) => d.querySelector(feld).value.trim() || null;

    form.onsubmit = (ev) => { ev.preventDefault(); knopf.click(); };
    knopf.onclick = async () => {
      if (amSpeichern) return;
      melden('');
      zahlenPruefen(form);
      if (!form.reportValidity()) return;

      const verbrauch = [];
      for (const b of vorrat) {
        if (!d.querySelector(`[data-bestand="${b.id}"]`).checked) continue;
        const verbraucht = zahlLesen(d.querySelector(`[data-menge="${b.id}"]`).value);
        const rest = Number(b.restmenge ?? b.menge);
        if (verbraucht > rest) return melden(`${b.code}: nur noch ${menge(rest)} ${b.einheit} vorhanden.`);
        verbrauch.push({ bestand_id: b.id, menge: verbraucht });
      }

      const ausbeute = [...ausbeuteBox.children].map((z) => ({
        sorte: z.querySelector('[data-sorte]').value,
        groesse: z.querySelector('[data-groesse]').value,
        anzahl: zahlLesen(z.querySelector('[data-anzahl]').value),
      })).filter((a) => a.anzahl);
      if (!ausbeute.length) return melden('Wie viele Cookies sind entstanden? Bitte die Anzahl eintragen.');

      const einnahme = zahlLesen(d.querySelector('#p-einnahme').value);
      amSpeichern = true;
      knopf.disabled = true;
      knopf.textContent = 'Speichert …';
      try {
        // Alles in einem Schritt: entweder steht am Schluss alles da oder nichts
        const { data: code, error } = await mitZeitlimit(db.rpc('produktion_speichern', {
          p_id: id,
          p: {
            fuer_wen: wert('#p-fuer'), einnahme_chf: einnahme || null,
            teig_am: wert('#p-teig'), gebacken_am: wert('#p-backen'),
            verpackt_am: wert('#p-verpackt'), ausgabe_am: wert('#p-ausgabe'),
            notiz: wert('#p-notiz'), ausbeute, verbrauch,
          },
        }), 30000, 'Die Datenbank antwortet nicht. Internet prüfen und nochmal versuchen.');
        if (error) throw error;

        const total = ausbeute.reduce((s, a) => s + a.anzahl, 0);
        toast(`${code}: ${total} Cookies erfasst${einnahme ? `, CHF ${chf(einnahme)} gebucht` : ''}`);
        amSpeichern = false;
        schliess(true);
      } catch (e) {
        console.error(e);
        amSpeichern = false;
        knopf.disabled = false;
        knopf.textContent = 'Produktion speichern';
        melden(fehlerText(e));
      }
    };

    const weg = fensterZeigen(d, () => schliess(false));
  });
}

// ---------------- Detail ----------------
async function produktionDetail(p) {
  const total = (p.produktion_output || []).reduce((s, o) => s + o.anzahl, 0);

  const d = el(`
    <div class="overlay">
      <div class="dialog">
        ${dialogKopf(`<span class="chip chip--code">${esc(p.code)}</span> Produktion`)}
        <div class="dialog__form" style="display:block">
          <p class="form__trenner">Entstanden (${total} Stück)</p>
          ${(p.produktion_output || []).map((o) => `
            <div class="zeile"><div class="zeile__haupt">${esc(o.sorte)}
              <small style="color:var(--text-leise)"> · ${esc(o.groesse)}</small></div>
              <strong>${o.anzahl}×</strong></div>`).join('') ||
            '<p style="color:var(--text-leise);font-size:.85rem">Nichts erfasst</p>'}

          <p class="form__trenner">Verbraucht</p>
          ${(p.produktion_verbrauch || []).map((v) => `
            <div class="zeile"><div class="zeile__haupt">
              ${esc(v.bestand?.produkte?.name || '?')}
              <small style="color:var(--text-leise)"> · ${esc(v.bestand?.code || '')}</small></div>
              <strong>${menge(v.menge)} ${esc(v.einheit)}</strong></div>`).join('') ||
            '<p style="color:var(--text-leise);font-size:.85rem">Keine Zutaten erfasst</p>'}

          <p class="form__trenner">Eckdaten</p>
          ${p.fuer_wen ? `<div class="zeile"><div class="zeile__haupt">Für wen</div>
            <strong>${esc(p.fuer_wen)}</strong></div>` : ''}
          ${p.einnahme_chf ? `<div class="zeile"><div class="zeile__haupt">Eingenommen</div>
            <strong style="color:var(--gruen)">CHF ${chf(p.einnahme_chf)}</strong></div>` : ''}
          ${[['Teig gemacht', p.teig_am], ['Gebacken', p.gebacken_am],
             ['Verpackt', p.verpackt_am], ['Ausgegeben', p.ausgabe_am]]
            .filter(([, w]) => w)
            .map(([l, w]) => `<div class="zeile"><div class="zeile__haupt">${l}</div>
              <strong>${esc(datum(w))}</strong></div>`).join('')}
          ${p.notiz ? `<div class="zeile"><div class="zeile__haupt">Notiz</div>
            <span>${esc(p.notiz)}</span></div>` : ''}
        </div>
        <div class="dialog__knoepfe">
          <button class="knopf knopf--still" data-bearbeiten>Bearbeiten</button>
          <button class="knopf knopf--gfahr" data-loeschen>Löschen</button>
        </div>
      </div>
    </div>`);

  const zu = () => weg();
  d.querySelector('.dialog__zue').onclick = zu;

  d.querySelector('[data-bearbeiten]').onclick = async () => {
    zu(); if (await produktionBearbeiten(p)) aktualisieren();
  };

  d.querySelector('[data-loeschen]').onclick = async () => {
    zu();
    if (!await frage(
      `${p.code} löschen? Die verbrauchten Mengen werden dem Lager wieder gutgeschrieben.`, 'Ja, löschen')) return;
    try {
      const { error } = await db.rpc('produktion_loeschen', { p_id: p.id });
      if (error) throw error;
      toast(`${p.code} gelöscht`);
      aktualisieren();
    } catch (e) { fehler(e); }
  };

  const weg = fensterZeigen(d, zu);
}

async function produktionBearbeiten(p) {
  const werte = await formular({
    titel: `${p.code} bearbeiten`,
    felder: [
      { name: 'fuer_wen', label: 'Für wen produziert', art: 'text', wert: p.fuer_wen || '' },
      { name: 'einnahme_chf', label: 'Eingenommen (CHF)', art: 'zahl',
        wert: p.einnahme_chf ?? '', halb: true },
      { name: 'teig_am', label: 'Teig gemacht', art: 'datum', wert: p.teig_am || '', halb: true },
      { name: 'gebacken_am', label: 'Gebacken', art: 'datum', wert: p.gebacken_am || '', halb: true },
      { name: 'verpackt_am', label: 'Verpackt', art: 'datum', wert: p.verpackt_am || '', halb: true },
      { name: 'ausgabe_am', label: 'Ausgegeben', art: 'datum', wert: p.ausgabe_am || '', halb: true },
      { name: 'notiz', label: 'Notiz', art: 'notiz', wert: p.notiz || '' },
    ],
    // Die Einnahme in der Buchhaltung ändert sich nur dort, wo hier etwas geändert wurde
    speichern: async (p_neu) => {
      const { error } = await db.rpc('produktion_aendern', { p_id: p.id, p: p_neu });
      if (error) throw error;
    },
  });
  if (!werte) return false;
  toast('Gespeichert');
  return true;
}
