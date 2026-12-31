// ============================================================
// Barcode scannen und Produkt erkennen
//
// Zwei Wege, je nach Browser:
//   - Chrome/Android bringen einen Barcode-Leser schon mit (BarcodeDetector)
//   - Safari/iPhone nicht – dort wird eine kleine Bibliothek nachgeladen
//
// Aus einer normalen Ladenpackung (EAN-13) kommt nur "welches Produkt".
// Aus einer Lieferantenetikette (GS1-128) kommen zusätzlich MHD und
// Chargennummer – die stehen dort wirklich im Strichcode drin.
// ============================================================
import { db, el, dialogKopf, fensterZeigen, EINHEITEN } from './core.js';

const NUTZLICHE_FORMATE = [
  'ean_13', 'ean_8', 'upc_a', 'upc_e',
  'code_128', 'code_39', 'itf', 'data_matrix', 'qr_code',
];

// ---------------- GS1-Etiketten auslesen ----------------
// Feste Längen der gebräuchlichen Datenfelder. Alles andere ist
// variabel lang und endet beim Trennzeichen (ASCII 29) oder am Schluss.
const GS1_FESTE_LAENGE = {
  '00': 18, '01': 14, '02': 14,
  '11': 6, '12': 6, '13': 6, '15': 6, '16': 6, '17': 6,
  '20': 2, '41': 13,
};

/** JJMMTT aus einem GS1-Feld in ein richtiges Datum umrechnen. */
function gs1Datum(sechsZiffern) {
  if (!/^\d{6}$/.test(sechsZiffern)) return null;
  const jahr = 2000 + Number(sechsZiffern.slice(0, 2));
  const monat = Number(sechsZiffern.slice(2, 4));
  let tag = Number(sechsZiffern.slice(4, 6));
  if (monat < 1 || monat > 12) return null;
  // Tag 00 bedeutet laut Norm "Ende des Monats"
  if (tag === 0) tag = new Date(jahr, monat, 0).getDate();
  return `${jahr}-${String(monat).padStart(2, '0')}-${String(tag).padStart(2, '0')}`;
}

/**
 * Zerlegt den Inhalt einer GS1-Etikette.
 * Gibt { gtin, mhd, charge } zurück – jeweils soweit vorhanden.
 */
export function gs1Zerlegen(roh) {
  if (!roh) return {};
  // Manche Leser stellen ']C1' oder ']d2' voran
  let s = String(roh).replace(/^\][A-Za-z]\d/, '');
  // 8, 12, 13 oder 14 Ziffern sind ein gewöhnlicher Strichcode, auch wenn er mit 10 oder 17 beginnt
  if (/^(\d{8}|\d{12,14})$/.test(s)) return {};
  // Ohne Datenfeld-Kennungen lohnt sich das Zerlegen nicht
  if (!/^\d{2}/.test(s)) return {};

  const felder = {};
  let i = 0;
  let sicherheit = 0;

  while (i < s.length && sicherheit++ < 40) {
    const ai = s.slice(i, i + 2);
    let laenge = GS1_FESTE_LAENGE[ai];

    // Gewichts- und Mengenfelder (310n, 320n ...) sind 6 Ziffern lang
    if (laenge === undefined && /^3[0-9]$/.test(ai)) {
      const ai4 = s.slice(i, i + 4);
      if (/^3\d{3}$/.test(ai4)) {
        felder[ai4] = s.slice(i + 4, i + 10);
        i += 10;
        continue;
      }
    }

    if (laenge !== undefined) {
      felder[ai] = s.slice(i + 2, i + 2 + laenge);
      i += 2 + laenge;
    } else {
      // Variabel lang: bis zum Trennzeichen oder bis zum Ende
      const rest = s.slice(i + 2);
      const ende = rest.indexOf('\x1d');
      felder[ai] = ende === -1 ? rest : rest.slice(0, ende);
      i += 2 + felder[ai].length + (ende === -1 ? 0 : 1);
    }
    // Führendes Trennzeichen des nächsten Feldes überspringen
    while (s[i] === '\x1d') i++;
  }

  const ergebnis = {};
  if (felder['01']) ergebnis.gtin = felder['01'].replace(/^0+(?=\d{8})/, '');
  if (felder['17']) ergebnis.mhd = gs1Datum(felder['17']);
  else if (felder['15']) ergebnis.mhd = gs1Datum(felder['15']);
  if (felder['10']) ergebnis.charge = felder['10'];
  return ergebnis;
}

// ---------------- Produkt zu einem Barcode finden ----------------
/** Packungsangabe wie "500 g" oder "1,5 l" in Menge + Einheit zerlegen. */
function mengeZerlegen(text) {
  if (!text) return {};
  const t = String(text).toLowerCase().replace(',', '.');
  const treffer = t.match(/([\d.]+)\s*(kg|g|ml|cl|dl|l|stk|stück|st)\b/);
  if (!treffer) return {};
  let menge = Number(treffer[1]);
  let einheit = treffer[2];
  if (!isFinite(menge)) return {};
  // Auf die Einheiten umrechnen, die wir führen
  if (einheit === 'cl') { menge *= 10; einheit = 'ml'; }
  else if (einheit === 'dl') { menge *= 100; einheit = 'ml'; }
  else if (einheit === 'stück' || einheit === 'st') einheit = 'Stk';
  if (!EINHEITEN.includes(einheit)) return {};
  return { menge, einheit };
}

/**
 * Sucht ein Produkt zum Barcode – erst in der eigenen Datenbank,
 * dann in der freien Produktdatenbank Open Food Facts.
 */
export async function produktZuBarcode(code) {
  if (!code) return null;

  // 1. Eigene Datenbank: hier stehen die Sachen, die du schon mal erfasst hast
  const { data: eigenes } = await db.from('produkte')
    .select('id, name, marke, standard_einheit, standard_menge, kategorie, letzter_laden_id, laeden:letzter_laden_id(name)')
    .eq('barcode', code).maybeSingle();

  if (eigenes) {
    return {
      herkunft: 'eigene',
      name: eigenes.name,
      marke: eigenes.marke,
      menge: eigenes.standard_menge,
      einheit: eigenes.standard_einheit,
      laden: eigenes.laeden?.name || null,
    };
  }

  // 2. Freie Produktdatenbank. Klappt gut bei Markenware,
  //    bei Eigenmarken von Migros und Coop oft nicht.
  try {
    const antwort = await fetch(
      `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json` +
      `?fields=product_name,product_name_de,brands,quantity`,
      { signal: AbortSignal.timeout(8000) });
    if (!antwort.ok) return null;
    const daten = await antwort.json();
    if (daten.status !== 1 || !daten.product) return null;

    const p = daten.product;
    const name = (p.product_name_de || p.product_name || '').trim();
    if (!name) return null;

    return {
      herkunft: 'openfoodfacts',
      name,
      marke: (p.brands || '').split(',')[0].trim() || null,
      ...mengeZerlegen(p.quantity),
    };
  } catch {
    return null;   // kein Netz oder nichts gefunden – dann eben von Hand
  }
}

/** Merkt sich Barcode und Gewohnheiten beim Produkt, für das nächste Mal. */
export async function barcodeMerken(produktId, code, { marke, menge, ladenId } = {}) {
  if (!produktId || !code) return;
  const neu = { barcode: code };
  if (marke) neu.marke = marke;
  if (menge) neu.standard_menge = menge;
  if (ladenId) neu.letzter_laden_id = ladenId;
  const { error } = await db.from('produkte').update(neu).eq('id', produktId);
  if (error) console.warn('Barcode konnte nicht gemerkt werden:', error.message);
}

// ---------------- Kamera ----------------
let zxingLeser = null;

async function zxingLaden() {
  if (zxingLeser) return zxingLeser;
  const { BrowserMultiFormatReader } = await import('./zxing.js');
  zxingLeser = new BrowserMultiFormatReader();
  return zxingLeser;
}

/**
 * Öffnet die Kamera und liest einen Barcode.
 * Gibt { code, mhd, charge } zurück, oder null bei Abbruch.
 */
export function barcodeScannen() {
  return new Promise((fertig) => {
    const d = el(`
      <div class="overlay">
        <div class="dialog dialog--scan">
          ${dialogKopf('Barcode scannen')}
          <div class="scan">
            <video class="scan__bild" playsinline muted></video>
            <div class="scan__rahmen"><span></span></div>
            <p class="scan__hinweis">Barcode in den Rahmen halten</p>
          </div>
          <div class="dialog__knoepfe">
            <button type="button" class="knopf knopf--still" data-tippen>Von Hand eintippen</button>
            <button type="button" class="knopf knopf--still" data-nei>Abbrechen</button>
          </div>
        </div>
      </div>`);

    const video = d.querySelector('video');
    const hinweis = d.querySelector('.scan__hinweis');
    let stream = null;
    let steuerung = null;
    let laeuft = true;

    const aufraeumen = () => {
      laeuft = false;
      try { steuerung?.stop(); } catch {}
      try { stream?.getTracks().forEach((s) => s.stop()); } catch {}
      weg();
    };
    const abbrechen = () => { aufraeumen(); fertig(null); };

    const gefunden = (roh) => {
      if (!laeuft) return;
      const zerlegt = gs1Zerlegen(roh);
      const code = zerlegt.gtin || String(roh).trim();
      aufraeumen();
      fertig({ code, mhd: zerlegt.mhd || null, charge: zerlegt.charge || null, roh });
    };

    d.querySelector('.dialog__zue').onclick = abbrechen;
    d.querySelector('[data-nei]').onclick = abbrechen;

    d.querySelector('[data-tippen]').onclick = () => {
      const eingabe = prompt('Barcode eintippen (die Ziffern unter den Strichen):');
      if (eingabe && eingabe.trim()) gefunden(eingabe.trim());
    };

    const weg = fensterZeigen(d, abbrechen);

    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } },
        });
        video.srcObject = stream;
        await video.play();

        if ('BarcodeDetector' in window) {
          // Eingebauter Leser (Chrome, Android)
          const unterstuetzt = await window.BarcodeDetector.getSupportedFormats();
          const leser = new window.BarcodeDetector({
            formats: NUTZLICHE_FORMATE.filter((f) => unterstuetzt.includes(f)),
          });
          const schauen = async () => {
            if (!laeuft) return;
            try {
              const treffer = await leser.detect(video);
              if (treffer.length) return gefunden(treffer[0].rawValue);
            } catch { /* einzelne Bilder dürfen misslingen */ }
            requestAnimationFrame(schauen);
          };
          requestAnimationFrame(schauen);
        } else {
          // Safari/iPhone: kleine Bibliothek nachladen
          hinweis.textContent = 'Leser wird geladen …';
          const leser = await zxingLaden();
          if (!laeuft) return;
          hinweis.textContent = 'Barcode in den Rahmen halten';
          steuerung = await leser.decodeFromVideoElement(video, (ergebnis) => {
            if (ergebnis) gefunden(ergebnis.getText());
          });
        }
      } catch (e) {
        console.error(e);
        hinweis.textContent =
          e.name === 'NotAllowedError'
            ? 'Kamerazugriff wurde abgelehnt. Von Hand eintippen geht trotzdem.'
            : location.protocol === 'http:' && location.hostname !== 'localhost'
              ? 'Die Kamera braucht eine https-Adresse.'
              : 'Kamera nicht verfügbar. Von Hand eintippen geht trotzdem.';
        hinweis.style.color = 'var(--rot)';
      }
    })();
  });
}
