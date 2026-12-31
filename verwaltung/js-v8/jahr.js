// ============================================================
// Jahresübersicht: alle zwölf Monate als Raster.
// Auf einen Monat klicken öffnet die genaue Ansicht mit allen Buchungen.
// ============================================================
import {
  db, $, el, esc, chf, datum, monatsGrenzen, monatsName, summe, symbol, dialogKopf, fensterZeigen,
  fehler, fehlerText, laedt, leer,
} from './core.js';
import { umschalter } from './buchhaltung.js';

const KURZ = ['Jan', 'Feb', 'März', 'April', 'Mai', 'Juni',
              'Juli', 'Aug', 'Sept', 'Okt', 'Nov', 'Dez'];

let jahr = new Date().getFullYear();

/** Welches Jahr beim nächsten Öffnen erscheint. */
export const jahrWaehlen = (j) => { jahr = j; };
let lauf = 0;

export async function zeigeJahr(wurzel, geheZu) {
  wurzel.innerHTML = `
    <div class="seite__kopf"></div>
    <div class="jahr__leiste">
      <button class="knopf knopf--rund" id="j-zurueck" aria-label="Vorheriges Jahr">${symbol('links')}</button>
      <span class="jahr__zahl" id="j-zahl">${jahr}</span>
      <button class="knopf knopf--rund" id="j-vor" aria-label="Nächstes Jahr">${symbol('rechts')}</button>
    </div>
    <div class="gitter gitter--3" id="j-summen"></div>
    <div id="j-monate">${laedt()}</div>`;

  $('.seite__kopf', wurzel).append(umschalter('jahr', geheZu));
  $('#j-zurueck').onclick = () => { jahr--; neuLaden(); };
  $('#j-vor').onclick = () => { jahr++; neuLaden(); };

  await neuLaden(true);
}

async function neuLaden(erstesMal = false) {
  const dieser = ++lauf;
  const gewaehlt = jahr;
  $('#j-zahl').textContent = jahr;
  $('#j-vor').disabled = jahr >= new Date().getFullYear();

  try {
    const [aus, ein] = await Promise.all([
      db.from('ausgaben').select('datum, betrag_chf')
        .gte('datum', `${jahr}-01-01`).lte('datum', `${jahr}-12-31`),
      db.from('einnahmen').select('datum, betrag_chf')
        .gte('datum', `${jahr}-01-01`).lte('datum', `${jahr}-12-31`),
    ]);
    if (aus.error) throw aus.error;
    if (ein.error) throw ein.error;
    // Inzwischen weitergeblättert oder auf einer anderen Seite?
    if (dieser !== lauf || gewaehlt !== jahr || !$('#j-summen')) return;

    // Pro Monat aufsummieren
    const monate = Array.from({ length: 12 }, () => ({ ein: 0, aus: 0, anzahl: 0 }));
    for (const a of aus.data) {
      const m = Number(a.datum.slice(5, 7)) - 1;
      monate[m].aus += Number(a.betrag_chf); monate[m].anzahl++;
    }
    for (const e of ein.data) {
      const m = Number(e.datum.slice(5, 7)) - 1;
      monate[m].ein += Number(e.betrag_chf); monate[m].anzahl++;
    }

    const jahrEin = monate.reduce((s, m) => s + m.ein, 0);
    const jahrAus = monate.reduce((s, m) => s + m.aus, 0);
    const jahrSaldo = jahrEin - jahrAus;

    $('#j-summen').innerHTML = `
      <div class="kennzahl kennzahl--gruen">
        <div class="kennzahl__label">Einnahmen ${jahr}</div>
        <div class="kennzahl__wert">${chf(jahrEin)}</div>
      </div>
      <div class="kennzahl kennzahl--rot">
        <div class="kennzahl__label">Ausgaben ${jahr}</div>
        <div class="kennzahl__wert">${chf(jahrAus)}</div>
      </div>
      <div class="kennzahl ${jahrSaldo >= 0 ? 'kennzahl--gruen' : 'kennzahl--rot'}">
        <div class="kennzahl__label">Saldo ${jahr}</div>
        <div class="kennzahl__wert">${jahrSaldo >= 0 ? '+' : '−'}${chf(Math.abs(jahrSaldo))}</div>
      </div>`;

    // Gleiche Skala für alle Balken, damit die Monate vergleichbar sind
    const groesster = Math.max(1, ...monate.flatMap((m) => [m.ein, m.aus]));
    const jetzt = new Date();
    const istDiesesJahr = jahr === jetzt.getFullYear();

    const raster = el('<div class="monate"></div>');
    monate.forEach((m, i) => {
      const saldo = m.ein - m.aus;
      const heutigerMonat = istDiesesJahr && i === jetzt.getMonth();
      const klassen = [
        'monat',
        m.anzahl === 0 ? 'monat--leer' : saldo >= 0 ? 'monat--plus' : 'monat--minus',
        heutigerMonat ? 'monat--jetzt' : '',
      ].filter(Boolean).join(' ');

      const kachel = el(`
        <button class="${klassen}" type="button"
                aria-label="${esc(monatsName(i))} ${jahr} ansehen">
          <span class="monat__kopf">
            <span class="monat__name">${KURZ[i]}</span>
            ${heutigerMonat ? '<span class="monat__jetzt">jetzt</span>' : ''}
          </span>
          <span class="monat__saldo">${m.anzahl === 0 ? '–'
            : (saldo >= 0 ? '+' : '−') + chf(Math.abs(saldo))}</span>
          <span class="monat__balken">
            <span class="mbalken"><span class="mbalken__fuell mbalken__fuell--ein"
              style="width:${(m.ein / groesster * 100).toFixed(1)}%"></span></span>
            <span class="mbalken"><span class="mbalken__fuell mbalken__fuell--aus"
              style="width:${(m.aus / groesster * 100).toFixed(1)}%"></span></span>
          </span>
          <span class="monat__zahlen">
            <span class="ein">+<b>${chf(m.ein)}</b></span>
            <span class="aus">−<b>${chf(m.aus)}</b></span>
          </span>
        </button>`);

      kachel.onclick = () => monatOeffnen(i);
      raster.appendChild(kachel);
    });

    const behaelter = $('#j-monate');
    behaelter.innerHTML = '';
    behaelter.appendChild(raster);
  } catch (e) {
    if (erstesMal) throw e;
    if (dieser === lauf && $('#j-summen')) fehler(e);
  }
}

// ---------------- Ein Monat im Detail ----------------
async function monatOeffnen(monatIndex) {
  const [von, bis] = monatsGrenzen(jahr, monatIndex);

  const d = el(`
    <div class="overlay">
      <div class="dialog dialog--breit">
        ${dialogKopf(`${esc(monatsName(monatIndex))} ${jahr}`)}
        <div class="dialog__form" style="display:block">${laedt()}</div>
      </div>
    </div>`);

  const weg = fensterZeigen(d, () => weg());
  d.querySelector('.dialog__zue').onclick = weg;

  const koerper = d.querySelector('.dialog__form');

  try {
    const [aus, ein, prod] = await Promise.all([
      db.from('ausgaben').select('*, laeden(name)')
        .gte('datum', von).lte('datum', bis).order('datum', { ascending: false }),
      db.from('einnahmen').select('*, produktionen(code)')
        .gte('datum', von).lte('datum', bis).order('datum', { ascending: false }),
      db.from('produktionen').select('gebacken_am, ausgabe_am, produktion_output(anzahl)'),
    ]);
    if (aus.error) throw aus.error;
    if (ein.error) throw ein.error;
    if (prod.error) throw prod.error;

    const summeAus = summe(aus.data);
    const summeEin = summe(ein.data);
    const saldo = summeEin - summeAus;

    // Ausgaben nach Grund gruppieren – zeigt, wohin das Geld geht
    const nachGrund = {};
    for (const a of aus.data) {
      nachGrund[a.grund] = (nachGrund[a.grund] || 0) + Number(a.betrag_chf);
    }
    const gruende = Object.entries(nachGrund).sort((a, b) => b[1] - a[1]);
    const groesster = Math.max(1, ...gruende.map(([, v]) => v));

    // Zählt im gleichen Monat wie auf der Seite Produktion: Ausgabetag, sonst Backtag
    const imMonat = prod.data.filter((p) => {
      const tag = p.ausgabe_am || p.gebacken_am;
      return tag && tag >= von && tag <= bis;
    });
    const cookies = imMonat.reduce((s, p) =>
      s + (p.produktion_output || []).reduce((t, o) => t + o.anzahl, 0), 0);

    koerper.innerHTML = `
      <div class="gitter gitter--3" style="margin-bottom:16px">
        <div class="kennzahl kennzahl--gruen">
          <div class="kennzahl__label">Einnahmen</div>
          <div class="kennzahl__wert">${chf(summeEin)}</div>
          <div class="kennzahl__zusatz">${ein.data.length} Buchung${ein.data.length === 1 ? '' : 'en'}</div>
        </div>
        <div class="kennzahl kennzahl--rot">
          <div class="kennzahl__label">Ausgaben</div>
          <div class="kennzahl__wert">${chf(summeAus)}</div>
          <div class="kennzahl__zusatz">${aus.data.length} Beleg${aus.data.length === 1 ? '' : 'e'}</div>
        </div>
        <div class="kennzahl ${saldo >= 0 ? 'kennzahl--gruen' : 'kennzahl--rot'}">
          <div class="kennzahl__label">Saldo</div>
          <div class="kennzahl__wert">${saldo >= 0 ? '+' : '−'}${chf(Math.abs(saldo))}</div>
          ${cookies ? `<div class="kennzahl__zusatz">${cookies} Cookies produziert</div>` : ''}
        </div>
      </div>

      ${gruende.length ? `
        <p class="form__trenner">Wofür das Geld weg ist</p>
        ${gruende.map(([g, betrag]) => `
          <div style="margin-bottom:9px">
            <div style="display:flex;font-size:.83rem;margin-bottom:3px">
              <span style="flex:1">${esc(g)}</span>
              <b style="font-variant-numeric:tabular-nums">${chf(betrag)}</b>
            </div>
            <div class="balken"><div class="balken__fuell"
              style="width:${(betrag / groesster * 100).toFixed(1)}%;background:var(--rot)"></div></div>
          </div>`).join('')}` : ''}

      <p class="form__trenner">Alle Buchungen</p>
      <div id="j-buchungen"></div>`;

    const liste = koerper.querySelector('#j-buchungen');
    const alle = [
      ...aus.data.map((a) => ({ ...a, typ: 'aus' })),
      ...ein.data.map((e) => ({ ...e, typ: 'ein' })),
    ].sort((a, b) => (a.datum < b.datum ? 1 : -1));

    if (!alle.length) {
      liste.innerHTML = leer('beleg', 'In diesem Monat wurde nichts gebucht');
      return;
    }

    liste.innerHTML = alle.map((b) => {
      const istAus = b.typ === 'aus';
      const unten = [datum(b.datum)];
      if (istAus) {
        if (b.laeden?.name) unten.push(b.laeden.name);
        unten.push(b.beleg_nr);
      } else if (b.produktionen?.code) unten.push('aus ' + b.produktionen.code);
      if (b.notiz) unten.push(b.notiz);

      return `<div class="zeile">
          <div class="zeile__haupt">
            <div class="zeile__titel">${esc(istAus ? b.grund : (b.kunde || 'Einnahme'))}</div>
            <div class="zeile__unter">${unten.map((u) => `<span>${esc(u)}</span>`).join('')}</div>
          </div>
          <div class="zeile__betrag zeile__betrag--${istAus ? 'aus' : 'ein'}">
            ${istAus ? '−' : '+'}${chf(b.betrag_chf)}</div>
        </div>`;
    }).join('');
  } catch (e) {
    koerper.innerHTML = `<p style="color:var(--rot)">${esc(fehlerText(e))}</p>`;
  }
}
