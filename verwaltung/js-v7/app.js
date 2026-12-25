// ============================================================
// Zusammenbau: Anmeldung und Umschalten zwischen den Seiten
// ============================================================
import { db, $, $$, esc, fehler, VERSION, symbol, dialogKopf, el } from './core.js';
import { zeigeUebersicht } from './uebersicht.js';
import { zeigeBuchhaltung } from './buchhaltung.js';
import { zeigeLager } from './lager.js';
import { zeigeProduktion } from './produktion.js';
import { zeigeJahr } from './jahr.js';

const SEITEN = {
  uebersicht:  { titel: 'Übersicht',   zeige: zeigeUebersicht },
  buchhaltung: { titel: 'Buchhaltung', zeige: zeigeBuchhaltung },
  lager:       { titel: 'Lager',       zeige: zeigeLager },
  produktion:  { titel: 'Produktion',  zeige: zeigeProduktion },
  // Das Jahr gehört zur Buchhaltung und wird dort oben umgeschaltet
  jahr:        { titel: 'Buchhaltung', zeige: zeigeJahr, reiter: 'buchhaltung' },
};

let aktuelleSeite = null;

export async function geheZu(name) {
  if (!SEITEN[name]) name = 'uebersicht';
  aktuelleSeite = name;
  location.hash = name;

  const { titel, zeige, reiter = name } = SEITEN[name];
  $('#titel').textContent = titel;
  document.title = `${titel} – BuhuBakery Verwaltung`;
  $$('.nav__knopf').forEach((k) => {
    if (k.dataset.seite === reiter) k.setAttribute('aria-current', 'page');
    else k.removeAttribute('aria-current');
  });

  const inhalt = $('#inhalt');
  window.scrollTo({ top: 0 });
  try {
    await zeige(inhalt, geheZu);
  } catch (e) {
    fehler(e);
    // Nicht einfach leer lassen – sichtbar sagen, was schiefging
    inhalt.innerHTML = `
      <div class="karte karte--achtung">
        <div class="karte__kopf"><h2>Diese Seite konnte nicht geladen werden</h2></div>
        <p>${esc(e.message || e)}</p>
        <button class="knopf knopf--haupt" style="margin-top:12px" data-neu-laden>Nochmal versuchen</button>
      </div>`;
  }
}

// ---------------- Anmeldung ----------------
const startWeg = () => { const s = $('#start'); if (s) s.remove(); };

// Versionsnummer überall hinschreiben, wo sie hilft
$$('[data-version]').forEach((k) => { k.textContent = VERSION; });

let angemeldetAls = '';

function zeigeAnmeldung() {
  startWeg();
  $('#anmeldung').hidden = false;
  $('#anwendung').hidden = true;
}

async function zeigeAnwendung(benutzer) {
  startWeg();
  $('#anmeldung').hidden = true;
  $('#anwendung').hidden = false;
  angemeldetAls = benutzer.email;
  await geheZu(location.hash.slice(1) || 'uebersicht');
}

$('#anmeldeformular').onsubmit = async (ev) => {
  ev.preventDefault();
  const meldung = $('#anm_meldung');
  const knopf = ev.target.querySelector('[type="submit"]');
  const knopfText = knopf.textContent;
  meldung.textContent = '';
  meldung.style.color = 'var(--rot)';
  knopf.disabled = true;
  knopf.textContent = 'Einen Moment …';

  try {
    // Hängt die Verbindung, soll nicht einfach nichts passieren
    const { data, error } = await mitZeitlimit(
      db.auth.signInWithPassword({
        email: $('#anm_mail').value.trim(),
        password: $('#anm_pass').value,
      }),
      15000,
      'Die Datenbank antwortet nicht. Internetverbindung prüfen und nochmal versuchen.',
    );

    if (error) {
      meldung.textContent =
        error.message.includes('Invalid login') ? 'E-Mail oder Passwort stimmt nicht.'
        : error.message.includes('Email not confirmed') ? 'Der Zugang ist noch nicht bestätigt.'
        : error.message;
      return;
    }
    await zeigeAnwendung(data.user);
  } catch (e) {
    meldung.textContent = e.message;
    console.error(e);
  } finally {
    knopf.disabled = false;
    knopf.textContent = knopfText;
  }
};

// Derselbe Passkey wie im Bestell-Admin: gleiche Adresse, gleiches Konto
$('#anm_passkey').onclick = async (ev) => {
  const knopf = ev.currentTarget;
  const meldung = $('#anm_meldung');
  meldung.textContent = '';
  meldung.style.color = 'var(--rot)';
  knopf.disabled = true;
  try {
    const { error } = await db.auth.signInWithPasskey();
    if (error) throw error;
    const { data: { session } } = await db.auth.getSession();
    await zeigeAnwendung(session.user);
  } catch (e) {
    console.error(e);
    meldung.textContent = 'Mit dem Passkey hat es nicht geklappt. Nochmal versuchen oder das Passwort nehmen.';
  } finally {
    knopf.disabled = false;
  }
};

$('#konto').onclick = () => {
  const d = el(`
    <div class="overlay">
      <div class="dialog">
        ${dialogKopf('Konto')}
        <div class="dialog__form dialog__form--text">
          <p>Angemeldet als<br><strong>${esc(angemeldetAls)}</strong></p>
          <p class="ruhig">Version ${esc(VERSION)}</p>
        </div>
        <div class="dialog__knoepfe">
          <a class="knopf" href="https://buhubakery.ch/admin/">Zu den Bestellungen</a>
          <button class="knopf" data-ab>Abmelden</button></div>
      </div>
    </div>`);
  const zu = () => d.remove();
  d.querySelector('.dialog__zue').onclick = zu;
  d.onclick = (ev) => { if (ev.target === d) zu(); };
  d.querySelector('[data-ab]').onclick = async () => {
    zu();
    await db.auth.signOut({ scope: 'local' });   // nur dieses Gerät
    zeigeAnmeldung();
  };
  document.body.appendChild(d);
};

// Escape schliesst das oberste Fenster
document.addEventListener('keydown', (ev) => {
  if (ev.key !== 'Escape') return;
  const oben = $$('.overlay').at(-1);
  oben?.querySelector('.dialog__zue, [data-nei]')?.click();
});

// Symbole in die festen Knöpfe einsetzen
$$('[data-symbol]').forEach((k) => { k.innerHTML = symbol(k.dataset.symbol); });

$$('.nav__knopf').forEach((k) => { k.onclick = () => geheZu(k.dataset.seite); });

window.addEventListener('hashchange', () => {
  const name = location.hash.slice(1) || 'uebersicht';
  if (name !== aktuelleSeite) geheZu(name);
});

/** Wartet höchstens so lange – sonst gibt es eine klare Meldung statt endloser Stille. */
function mitZeitlimit(versprechen, ms, text) {
  return Promise.race([
    versprechen,
    new Promise((_, ablehnen) => setTimeout(() => ablehnen(new Error(text)), ms)),
  ]);
}

/** Statt einer weissen Seite: sagen, was los ist. */
function startfehlerZeigen(text, rat) {
  document.body.innerHTML = `
    <div class="anmeldung">
      <div class="anmeldung__karte">
        <img class="anmeldung__logo" src="assets/buhu-klein.webp" alt="">
        <h1>Die Seite kann nicht starten</h1>
        <p style="margin-top:10px">${text}</p>
        <p style="color:var(--text-leise);font-size:.82rem">${rat}</p>
        <button class="knopf knopf--haupt" data-neu-laden>Nochmal versuchen</button>
      </div>
    </div>`;
}

// ---------------- Start ----------------
(async () => {
  // Dem Wächter in index.html sagen, dass die Bausteine angekommen sind
  window.__buhuGestartet = true;

  try {
    const { data: { session } } = await mitZeitlimit(
      db.auth.getSession(), 15000,
      'Die Datenbank antwortet nicht.');

    if (session?.user) await zeigeAnwendung(session.user);
    else zeigeAnmeldung();

    db.auth.onAuthStateChange((ereignis) => {
      if (ereignis === 'SIGNED_OUT') zeigeAnmeldung();
    });
  } catch (e) {
    console.error(e);
    startfehlerZeigen(e.message, 'Internetverbindung prüfen und nochmal versuchen.');
  }
})();
