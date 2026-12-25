// ============================================================
// Produktion: verbraucht geöffneten Lagerbestand, erzeugt Cookies
// und bucht die Einnahme zurück in die Buchhaltung.
// ============================================================
import {
  db, $, el, esc, chf, menge, datum, heute,
  SORTEN, GROESSEN, ORTE, symbol, dialogKopf,
  toast, fehler, frage, formular, naechsteNummer, laedt, leer,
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

  $('#neu-produktion').onclick = () => neueProduktion().then((ok) => ok && aktualisieren());
  await aktualisieren();
}

async function aktualisieren() {
  try {
    const { data, error } = await db.from('produktionen').select(AUSWAHL).order('code', { ascending: false });
    if (error) throw error;

    kennzahlenZeichnen(data);

    const liste = $('#prod-liste');
    if (!data.length) {
      liste.innerHTML = leer('cookie', 'Noch nichts produziert',
        'Mit «+ Neue Produktion» hältst du einen Backtag fest.');
      return;
    }
    liste.innerHTML = '';
    for (const p of data) liste.appendChild(produktionsZeile(p));
  } catch (e) { fehler(e); }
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
    <div class="zeile zeile--klickbar">
      <div class="zeile__haupt">
        <div class="zeile__titel">
          <span class="chip chip--code">${esc(p.code)}</span>
          ${anzahl} Cookie${anzahl === 1 ? '' : 's'}
        </div>
        <div class="zeile__unter">${unten.map((u) => `<span>${esc(u)}</span>`).join('')}</div>
      </div>
      ${p.einnahme_chf
        ? `<div class="zeile__betrag zeile__betrag--ein">+${chf(p.einnahme_chf)}</div>` : ''}
    </div>`);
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
          <div class="dialog__form" style="display:block">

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
              <div class="form__feld"><label>Für wen produziert</label>
                <input id="p-fuer" type="text" placeholder="Name oder Anlass"></div>
              <div class="form__feld"><label>Eingenommen (CHF)</label>
                <input id="p-einnahme" type="number" step="0.05" min="0" placeholder="0.00"></div>
            </div>

            <p class="form__trenner">Wann war was</p>
            <div class="form__paare">
              <div class="form__feld"><label>Teig gemacht</label><input id="p-teig" type="date"></div>
              <div class="form__feld"><label>Gebacken</label><input id="p-backen" type="date" value="${heute()}"></div>
              <div class="form__feld"><label>Verpackt</label><input id="p-verpackt" type="date"></div>
              <div class="form__feld"><label>Ausgegeben</label><input id="p-ausgabe" type="date"></div>
            </div>

            <div class="form__feld" style="margin-top:12px"><label>Notiz</label>
              <textarea id="p-notiz" rows="2"></textarea></div>
          </div>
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
          <input type="number" step="any" min="0" max="${rest}" placeholder="Menge"
                 data-menge="${b.id}" disabled>
          <span style="font-size:.8rem;color:var(--text-leise);width:26px">${esc(b.einheit)}</span>
        </label>`);
      const haken = zeile.querySelector('input[type=checkbox]');
      const feld = zeile.querySelector('input[type=number]');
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
          <select data-sorte>
            ${SORTEN.map((s) => `<option>${esc(s)}</option>`).join('')}
          </select>
          <select data-groesse>
            ${GROESSEN.map((g) => `<option>${esc(g)}</option>`).join('')}
          </select>
          <input type="number" min="1" step="1" placeholder="Anzahl" data-anzahl>
          <button type="button" class="knopf knopf--still knopf--klein" data-weg aria-label="Sorte entfernen">${symbol('zu', 18)}</button>
        </div>`);
      z.querySelector('[data-weg]').onclick = () => {
        if (ausbeuteBox.children.length > 1) z.remove();
      };
      return z;
    };
    ausbeuteBox.appendChild(ausbeuteZeile());
    d.querySelector('#zeile-mehr').onclick = () => ausbeuteBox.appendChild(ausbeuteZeile());

    const schliess = (ergebnis) => { d.remove(); fertig(ergebnis); };
    d.querySelector('.dialog__zue').onclick = () => schliess(false);
    d.querySelector('[data-nei]').onclick = () => schliess(false);
    d.onclick = (ev) => { if (ev.target === d) schliess(false); };

    d.querySelector('[data-ja]').onclick = async () => {
      const knopf = d.querySelector('[data-ja]');
      knopf.disabled = true;

      // Verbrauch einsammeln
      const verbrauch = [];
      for (const b of vorrat) {
        const haken = d.querySelector(`[data-bestand="${b.id}"]`);
        if (!haken?.checked) continue;
        const wert = Number(d.querySelector(`[data-menge="${b.id}"]`).value);
        if (!wert || wert <= 0) {
          toast(`Bei ${b.code} fehlt die Menge`, 'fehler');
          knopf.disabled = false; return;
        }
        const rest = Number(b.restmenge ?? b.menge);
        if (wert > rest) {
          toast(`${b.code}: nur noch ${menge(rest)} ${b.einheit} vorhanden`, 'fehler');
          knopf.disabled = false; return;
        }
        verbrauch.push({ bestand: b, verbraucht: wert });
      }

      // Ausbeute einsammeln
      const ausbeute = [];
      for (const z of ausbeuteBox.children) {
        const anzahl = Number(z.querySelector('[data-anzahl]').value);
        if (!anzahl || anzahl <= 0) continue;
        ausbeute.push({
          sorte: z.querySelector('[data-sorte]').value,
          groesse: z.querySelector('[data-groesse]').value,
          anzahl,
        });
      }
      if (!ausbeute.length) {
        toast('Wie viele Cookies sind entstanden?', 'fehler');
        knopf.disabled = false; return;
      }

      const einnahme = Number(d.querySelector('#p-einnahme').value) || 0;
      const kunde = d.querySelector('#p-fuer').value.trim() || null;

      try {
        const code = await naechsteNummer('P');

        const { data: prod, error } = await db.from('produktionen').insert({
          code,
          fuer_wen: kunde,
          einnahme_chf: einnahme || null,
          teig_am: d.querySelector('#p-teig').value || null,
          gebacken_am: d.querySelector('#p-backen').value || null,
          verpackt_am: d.querySelector('#p-verpackt').value || null,
          ausgabe_am: d.querySelector('#p-ausgabe').value || null,
          notiz: d.querySelector('#p-notiz').value.trim() || null,
        }).select('id, code').single();
        if (error) throw error;

        if (ausbeute.length) {
          const { error: e2 } = await db.from('produktion_output')
            .insert(ausbeute.map((a) => ({ produktion_id: prod.id, ...a })));
          if (e2) throw e2;
        }

        if (verbrauch.length) {
          const { error: e3 } = await db.from('produktion_verbrauch').insert(
            verbrauch.map((v) => ({
              produktion_id: prod.id,
              bestand_id: v.bestand.id,
              menge: v.verbraucht,
              einheit: v.bestand.einheit,
            })));
          if (e3) throw e3;

          // Restmengen im Lager abziehen
          for (const v of verbrauch) {
            const rest = Number(v.bestand.restmenge ?? v.bestand.menge);
            const neu = Math.max(0, rest - v.verbraucht);
            const { error: e4 } = await db.from('bestand').update({
              restmenge: neu,
              ...(neu <= 0 ? { status: 'aufgebraucht' } : {}),
            }).eq('id', v.bestand.id);
            if (e4) throw e4;
          }
        }

        // Einnahme in die Buchhaltung
        if (einnahme > 0) {
          const { error: e5 } = await db.from('einnahmen').insert({
            datum: d.querySelector('#p-ausgabe').value || heute(),
            betrag_chf: einnahme,
            kunde,
            produktion_id: prod.id,
            notiz: `Aus Produktion ${prod.code}`,
          });
          if (e5) throw e5;
        }

        const total = ausbeute.reduce((s, a) => s + a.anzahl, 0);
        toast(`${prod.code}: ${total} Cookies erfasst${einnahme ? `, CHF ${chf(einnahme)} gebucht` : ''}`);
        schliess(true);
      } catch (e) {
        fehler(e);
        knopf.disabled = false;
      }
    };

    document.body.appendChild(d);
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

  const zu = () => d.remove();
  d.querySelector('.dialog__zue').onclick = zu;
  d.onclick = (ev) => { if (ev.target === d) zu(); };

  d.querySelector('[data-bearbeiten]').onclick = async () => {
    zu(); await produktionBearbeiten(p); aktualisieren();
  };

  d.querySelector('[data-loeschen]').onclick = async () => {
    zu();
    if (!await frage(
      `${p.code} löschen? Die verbrauchten Mengen werden dem Lager wieder gutgeschrieben.`, 'Ja, löschen')) return;
    try {
      // Verbrauch rückgängig machen
      for (const v of (p.produktion_verbrauch || [])) {
        const { data: b } = await db.from('bestand')
          .select('id, menge, restmenge, status').eq('code', v.bestand?.code).maybeSingle();
        if (!b) continue;
        await db.from('bestand').update({
          restmenge: Math.min(Number(b.menge), Number(b.restmenge || 0) + Number(v.menge)),
          ...(b.status === 'aufgebraucht' ? { status: 'geoeffnet' } : {}),
        }).eq('id', b.id);
      }
      await db.from('einnahmen').delete().eq('produktion_id', p.id);
      const { error } = await db.from('produktionen').delete().eq('id', p.id);
      if (error) throw error;
      toast(`${p.code} gelöscht`);
      aktualisieren();
    } catch (e) { fehler(e); }
  };

  document.body.appendChild(d);
}

async function produktionBearbeiten(p) {
  const werte = await formular({
    titel: `${p.code} bearbeiten`,
    felder: [
      { name: 'fuer_wen', label: 'Für wen produziert', art: 'text', wert: p.fuer_wen || '' },
      { name: 'einnahme_chf', label: 'Eingenommen (CHF)', art: 'zahl', schritt: '0.05', min: '0',
        wert: p.einnahme_chf ?? '', halb: true },
      { name: 'teig_am', label: 'Teig gemacht', art: 'datum', wert: p.teig_am || '', halb: true },
      { name: 'gebacken_am', label: 'Gebacken', art: 'datum', wert: p.gebacken_am || '', halb: true },
      { name: 'verpackt_am', label: 'Verpackt', art: 'datum', wert: p.verpackt_am || '', halb: true },
      { name: 'ausgabe_am', label: 'Ausgegeben', art: 'datum', wert: p.ausgabe_am || '', halb: true },
      { name: 'notiz', label: 'Notiz', art: 'notiz', wert: p.notiz || '' },
    ],
  });
  if (!werte) return;

  try {
    const { error } = await db.from('produktionen').update(werte).eq('id', p.id);
    if (error) throw error;

    // Einnahme in der Buchhaltung mitziehen
    const betrag = Number(werte.einnahme_chf || 0);
    const { data: vorhanden } = await db.from('einnahmen')
      .select('id').eq('produktion_id', p.id).maybeSingle();

    if (betrag > 0) {
      const eintrag = {
        datum: werte.ausgabe_am || heute(),
        betrag_chf: betrag,
        kunde: werte.fuer_wen,
        produktion_id: p.id,
        notiz: `Aus Produktion ${p.code}`,
      };
      if (vorhanden) await db.from('einnahmen').update(eintrag).eq('id', vorhanden.id);
      else await db.from('einnahmen').insert(eintrag);
    } else if (vorhanden) {
      await db.from('einnahmen').delete().eq('id', vorhanden.id);
    }

    toast('Gespeichert');
  } catch (e) { fehler(e); }
}
