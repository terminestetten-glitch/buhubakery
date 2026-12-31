/* ==========================================================================
   Buhu Bakery – Shop
   Zoberscht staht alles, wo mer aapasse cha: Sorte, Priis, Verpackig, Kafi.
   Ablauf: Tüte fülle (#tuete) → Chorb (#chorb) → Abhole (#abhole) → Merci (#merci).
   ========================================================================== */
const EMAIL = "bestellung@buhubakery.ch";

/* Kaländer, uusverchaufti Sorte, Pause und «Bald neu» chömed us de Datebank vo de Laura (/admin/, Adrässe: shop-daten.js).
   Gaht d'Verbindig nöd, gälted die Wärt da, und d'Bstellig chunt nur per Mail. */
let shop = { week: ["coffee", "open", "open", "open", "open", "open", "open"], days: {}, leadDays: 2, paused: false, pausedText: "", pausedTextEn: "", soldOut: [], comingSoon: ["Toblerone Brownie"], limitOn: false };

/* D'Pause vom letschte Bsuech gilt, bis d'Datebank antwortet. So blitzt nöd zerscht de offe Lade uf. */
try { const p = localStorage.getItem("buhu_pause"); if (p !== null) { const [text, en] = p.startsWith("[") ? JSON.parse(p) : [p, ""]; shop = { ...shop, paused: true, pausedText: text, pausedTextEn: en }; } } catch { /* egal */ }

/* Cookie-Grössine. De Priis vo re Tüte isch Aazahl × Priis, minus Rabatt. */
const COOKIE_SIZES = [
  { id: "buhu",   name: "Mocke",     gram: 64, price: 5,   note: "de Chlassiker, en rächte Brocke i de Hand.", en: ["Big one", "the classic, a proper handful."] },
  { id: "halb",   name: "Zwei Biss", gram: 25, price: 2,   note: "grad rächt für zwüschedure.", en: ["Two bites", "just right in between."] },
  { id: "bienli", name: "Ein Biss",  gram: 15, price: 1.5, note: "verschwindet i eim Biss, und i jedi Tüte chunt eine meh.", en: ["One bite", "gone in one bite, and every bag gets one extra."] },
];
const MINI_SIZE = "bienli";   // da passt i jedi Tüte ein Cookie meh
const BAG_SIZES = [{ n: 4, discount: 0 }, { n: 6, discount: 0.08 }, { n: 12, discount: 0.12 }, { n: 18, discount: 0.12 }, { n: 24, discount: 0.12 }, { n: 36, discount: 0.12 }];
const AUTO_SIZE = 12;         // bis da wachst d'Tüte vo sälber, grösseri wählt mer extra
const BIG = 18;               // ab so vill Cookies isch e Bstellig en Aafrag, wo d'Laura zerscht aanimmt. Gliich wie im Admin und i shop.sql
const MELT_PRICE = 0.5;       // Soft Melt pro Cookie, nöd rabattiert
const WRAP_PRICE = 0.5;       // jede Cookie einzeln schön verpackt, pro Cookie
const MAX_BAGS = 30;          // meh nimmt d'Datebank nöd aa

/* Verpackig vo de ganze Bstellig. De Ufpriis hanget vo de Aazahl Cookies ab. */
const PACKAGING = [
  { id: "kraft", label: "Papiertüte",       en: "Paper bag",        price: () => 0 },
  { id: "nice",  label: "Schöni Verpackig", en: "Pretty packaging", price: (n) => (n >= 30 ? 2.5 : n > 9 ? 1 : 0.5) },
  { id: "gift",  label: "Gschänk-Box",      en: "Gift box",         price: () => 2.5 },
];
const COFFEES = [
  { id: "cappuccino", name: "Cappuccino",   price: 4.8 },
  { id: "espresso",   name: "Espresso",     price: 3.5 },
  { id: "creme",      name: "Kaffee Crème", price: 4 },
];

/* Allergene: `allergens` isch s'Bsundrige pro Sorte. Gluten, Eier und Milch hend alli, das staht i ALLERGY.
   D'interni id heisst us historische Gründ no "oreo", s'Produkt sind Neo-Guetzli. */
const COOKIES = [
  { id: "oreo", slug: "neo", pic: "neo-cookies", name: "Neo Cookies", short: "Neo", note: "Dunkle Schoggi-Cookie mit wiisser Schoggi-Drizzle & halbem Neo-Guetzli.", allergens: ["Soja"], from: "us de Neo-Guetzli",
    en: { note: "Dark chocolate cookie with white chocolate drizzle & half a Neo biscuit.", from: "from the Neo biscuits" } },
  { id: "lotus", slug: "lotus", pic: "lotus-biscoff-cookie", name: "Lotus (Biscoff)", short: "Lotus", note: "Goldige Cookie mit wiisse Schoggi-Stückli, Milchschoggi-Drizzle & Biscoff-Guetzli.", allergens: ["Soja"], from: "us de Guetzli und de Schoggi", mayContain: "Nüss (i de wiisse Schoggi)",
    en: { note: "Golden cookie with white chocolate chunks, milk chocolate drizzle & a Biscoff biscuit.", from: "from the biscuits and the chocolate", may: "nuts (in the white chocolate)" } },
  { id: "ovoclassic", slug: "ovomaltine-classic", pic: "ovomaltine-classic-cookie", name: "Ovomaltine Classic", short: "Ovo Classic", note: "Milchschoggi-Cookie mit Ovi-Stück & Fleur de Sel.", allergens: ["Haselnuss", "Gerstemalz", "Soja"], from: "us de Ovomaltine-Schoggi",
    en: { note: "Milk chocolate cookie with a piece of Ovomaltine chocolate & fleur de sel.", from: "from the Ovomaltine chocolate" } },
  { id: "ovonoir", slug: "ovomaltine-noir", pic: "ovomaltine-noir-cookie", name: "Ovomaltine Noir", short: "Ovo Noir", note: "Dunkle Schoggi-Cookie mit Ovi-Stück & wiisser Drizzle.", allergens: ["Haselnuss", "Gerstemalz", "Soja"], from: "us de Ovomaltine-Schoggi",
    en: { note: "Dark chocolate cookie with a piece of Ovomaltine chocolate & white drizzle.", from: "from the Ovomaltine chocolate" } },
  { id: "cinnamon", slug: "cinnamon-dream", pic: "cinnamon-dream-cookie", name: "Cinnamon Dream", short: "Cinnamon", note: "Zimt-Cookie mit Zimt-Swirl & Pekannuss.", allergens: ["Pekannuss"], plainOnly: true,
    en: { note: "Cinnamon cookie with a cinnamon swirl & pecan." } },
];
const ALLERGEN_EN = { Soja: "soy", Haselnuss: "hazelnut", Gerstemalz: "barley malt", Pekannuss: "pecan" };
const ALLERGY = () => t("Alli Cookies enthalted Gluten, Eier und Milch. Bache wird i re Privatchuchi, wo au Nüss verarbeitet werded. Bi ere schwere Allergie schriib mer bitte churz vorher.",
  "All cookies contain gluten, eggs and milk. They are baked in a private kitchen where nuts are also processed. If you have a severe allergy, please write to me first.");

/* --- Sprach -------------------------------------------------------------------
   Züridütsch isch de Standard. Im HTML staht s'Änglische im data-en, da im Skript: t("Züridütsch", "English"). */
let lang = "gsw";
try { if (localStorage.getItem("buhu_lang") === "en") lang = "en"; } catch { /* egal */ }
const t = (gsw, en) => (lang === "en" ? en : gsw);

/* --- Chliini Hälfer ------------------------------------------------------------ */
const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt()};`);
const chf = (n) => "CHF " + n.toFixed(2);
const round05 = (v) => Math.round(v * 20) / 20;
const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const cookieOf = (id) => COOKIES.find((c) => c.id === id);
const sizeOf = (id) => COOKIE_SIZES.find((g) => g.id === id);
const sizeName = (id) => t(sizeOf(id).name, sizeOf(id).en[0]);
const photo = (id, extra = "") => `<img src="assets/cookies/${cookieOf(id).pic}.webp" alt="" width="396" height="396" ${extra}>`;
const ICONS = {
  basket: '<path d="m15 11-1 9"/><path d="m19 11-4-7"/><path d="M2 11h20"/><path d="m3.5 11 1.6 7.4a2 2 0 0 0 2 1.6h9.8a2 2 0 0 0 2-1.6l1.7-7.4"/><path d="M4.5 15.5h15"/><path d="m5 11 4-7"/><path d="m9 11 1 9"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>', check: '<path d="M20 6 9 17l-5-5"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', minus: '<path d="M5 12h14"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="M5 12h14M12 5l7 7-7 7"/>',
  trash: '<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2M10 11v6M14 11v6"/>',
  coffee: '<path d="M10 2v2M14 2v2M6 2v2M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"/>',
  alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>', moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>',
  mail: '<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  cookie: '<path d="M12 2a10 10 0 1 0 10 10 4 4 0 0 1-5-5 4 4 0 0 1-5-5M8.5 8.5v.01M16 15.5v.01M12 12v.01M11 17v.01M7 14v.01"/>',
};
const icon = (name, size = 20) => `<svg class="i" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

/* Zeichnet en Teil neu, ohni dass Fokus, Iigab oder laufendi Bewegig verlore gönd. */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.dataset?.key ?? "") !== (b.dataset?.key ?? "")) { a.replaceWith(b); return; }
  if (a.nodeType !== 1) { if (a.data !== b.data) a.data = b.data; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.nodeName === "TEXTAREA" || a.nodeName === "INPUT") {
    const value = a.nodeName === "INPUT" ? b.getAttribute("value") ?? "" : b.value;
    if (a !== document.activeElement && a.value !== value) a.value = value;
    return;
  }
  morphKids(a, b);
}
function morphKids(a, b) {
  const next = [...b.childNodes], keyed = new Map([...a.children].filter((c) => c.dataset.key).map((c) => [c.dataset.key, c]));
  next.forEach((y, i) => {
    const x = a.childNodes[i], k = y.dataset?.key;
    if (k && keyed.has(k)) { const same = keyed.get(k); if (same !== x) a.insertBefore(same, x ?? null); morph(same, y); }
    else if (!x) a.append(y);
    else if (x.dataset?.key && x.dataset.key !== k) a.insertBefore(y, x);
    else morph(x, y);
  });
  while (a.childNodes.length > next.length) a.lastChild.remove();
}
function draw(el, html) {
  const tpl = document.createElement("template");
  tpl.innerHTML = html;
  morphKids(el, tpl.content);
}
let toastTimer;
function toast(text, label, undo) {
  clearTimeout(toastTimer);
  document.querySelector(".toast")?.remove();
  const box = document.createElement("div");
  box.className = "toast"; box.setAttribute("role", "status");
  document.body.append(box);
  box.append(text);
  if (undo) {
    const b = document.createElement("button");
    b.type = "button"; b.textContent = label;
    b.addEventListener("click", () => { box.remove(); undo(); render(); });
    box.append(b);
  }
  const wait = undo || text.length > 40 ? 6000 : 2800, end = () => { if (box.matches(":focus-within")) toastTimer = setTimeout(end, wait); else box.remove(); };
  toastTimer = setTimeout(end, wait);
}

/* --- Datum --------------------------------------------------------------------- */
const WEEKDAYS = () => t(["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunschtig", "Friitig", "Samschtig"], ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"]);
const SHORT_DAYS = () => t(["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"], ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
const MONTHS = () => t(["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "Auguscht", "Septämber", "Oktober", "Novämber", "Dezämber"], ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]);
// De Kalendertag muess au churz nach Mitternacht und i jedere Ziitzone stimme.
const dateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (key) => new Date(key + "T00:00:00");
function dayFromToday(n) {
  const [y, m, d] = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()).split("-").map(Number);
  return new Date(y, m - 1, d + n);
}
const niceDate = (key) => { const d = toDate(key); return `${WEEKDAYS()[d.getDay()]}, ${d.getDate()}${t(".", "")} ${MONTHS()[d.getMonth()]}`; };
const mailDate = (key) => { const d = toDate(key); return `${SHORT_DAYS()[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.${d.getFullYear()}`; };
/* Was gilt a dem Tag: "open", "coffee" oder "closed" */
const dayState = (key) => shop.days[key] ?? shop.week[toDate(key).getDay()];
const isCoffeeDay = (key = state.day) => Boolean(key) && dayState(key) === "coffee";
let fullDays = [];   // Täg, wo s'Limit vo de Laura erreicht isch
const isFullDay = (key) => dayState(key) !== "closed" && fullDays.includes(key);
const canPickUp = (key) => key >= dateKey(dayFromToday(shop.leadDays)) && dayState(key) !== "closed" && !fullDays.includes(key);
const soldOut = (id) => shop.soldOut.includes(id);
const allSoldOut = () => COOKIES.every((c) => soldOut(c.id));
const leadText = () => t(shop.leadDays === 1 ? "1 Tag" : `${shop.leadDays} Täg`, shop.leadDays === 1 ? "1 day" : `${shop.leadDays} days`);

/* --- Zuestand -------------------------------------------------------------------
   En Tüte: { size, cookieSize, melt, items: [{ u, id }], auto, q, u }. `auto`: d'Tüte wachst mit, bis öpper d'Aazahl sälber wählt. */
let uid = Date.now();
const freshBag = (cookieSize = "buhu") => ({ size: 4, cookieSize, melt: false, items: [], auto: true });
const freshOrder = () => ({ bag: freshBag(), cart: [], edit: null, held: null, pack: "kraft", wrap: false, coffees: {}, ownCup: false, day: null, later: false });
const state = { ...freshOrder(), name: "", contact: "", note: "", errors: {}, last: null, sending: false, sizeTip: false, big: false, noteOpen: false, sumOpen: false };
const KEPT = Object.keys(freshOrder());   // überläbt s'Neulade vo de Siite, ohni Name und Kontakt
try { Object.assign(state, JSON.parse(sessionStorage.getItem("buhu_order"))); } catch { /* egal */ }
function keep() {
  try { sessionStorage.setItem("buhu_order", JSON.stringify(Object.fromEntries(KEPT.map((k) => [k, state[k]])))); } catch { /* egal */ }
}

/* Die letscht Bstellig bliibt uf dem Grät: Tag und Inhalt, nie Name oder Kontakt. Nach de Abholig cha mer si nomal bstelle. */
const MINE_DAYS = 180;
let mine = null;
try {
  const m = JSON.parse(localStorage.getItem("buhu_last"));
  if (m?.cart?.length && Date.now() - m.at < MINE_DAYS * 864e5 && m.cart.every((b) => sizeOf(b.cookieSize) && b.items.every((i) => cookieOf(i.id)))) mine = m;
} catch { /* egal */ }
function saveMine(m) {
  mine = m;
  try { if (m) localStorage.setItem("buhu_last", JSON.stringify(m)); else localStorage.removeItem("buhu_last"); } catch { /* egal */ }
}

const extra = (cookieSize) => (cookieSize === MINI_SIZE ? 1 : 0);
const capOf = (bag) => bag.size + extra(bag.cookieSize);
const maxOf = (bag) => (bag.auto ? Math.max(bag.size, AUTO_SIZE) : bag.size) + extra(bag.cookieSize);
const isFull = (bag) => bag.items.length >= capOf(bag);
const countOf = (bag, id) => bag.items.filter((i) => i.id === id).length;
const isMelt = (bag, id) => bag.melt && !cookieOf(id).plainOnly;
const bagLines = (bag) => COOKIES.map((c) => ({ c, n: countOf(bag, c.id) })).filter((l) => l.n);
const discountOf = (n) => BAG_SIZES.find((z) => z.n === n).discount;
/* Rabatt gilt uf d'Cookies, nöd uf de Soft-Melt-Uufpriis. */
const cookiePrice = (n, bag, size = bag.size) => round05(n * sizeOf(bag.cookieSize).price * (1 - discountOf(size)));
const bagPrice = (bag) => cookiePrice(bag.items.length, bag) + bag.items.filter((i) => isMelt(bag, i.id)).length * MELT_PRICE;
const fullPrice = (bag, n) => cookiePrice(n + extra(bag.cookieSize), bag, n);
const hasSoldOut = (bag) => bag.items.some((i) => soldOut(i.id));
const cookiesInCart = () => state.cart.reduce((n, b) => n + b.items.length * b.q, 0);
const isBig = () => cookiesInCart() >= BIG;
const bagsInCart = () => state.cart.reduce((n, b) => n + b.q, 0);
function sums() {
  const cookies = cookiesInCart();
  const pack = PACKAGING.find((p) => p.id === state.pack), packPrice = cookies ? pack.price(cookies) : 0;
  const wrapPrice = state.wrap ? cookies * WRAP_PRICE : 0;
  const coffees = COFFEES.filter((k) => state.coffees[k.id]).map((k) => ({ ...k, n: state.coffees[k.id], sum: k.price * state.coffees[k.id] }));
  const total = state.cart.reduce((n, b) => n + bagPrice(b) * b.q, 0) + packPrice + wrapPrice + coffees.reduce((n, k) => n + k.sum, 0);
  return { cookies, pack, packPrice, wrapPrice, coffees, total };
}

/* --- Tüte fülle ------------------------------------------------------------------ */
let parked = [];    // was i de chlinere Tüte kei Platz het, chunt zrugg, wenn si wieder grösser wird
let bonus = null;   // de Extra-Cookie bi «Ein Biss», wo de Buhu drzue gleit het
const newItem = (id) => ({ u: ++uid, id });
/* Die chlinscht Tüte, wo alles ine passt. Vo sälber wird nur e Tüte chliner, wo au vo sälber gwachse isch. */
function fitSize(bag) {
  const n = bag.items.length;
  if (bag.auto || n > capOf(bag)) bag.size = (BAG_SIZES.find((z) => z.n + extra(bag.cookieSize) >= n) || BAG_SIZES.at(-1)).n;
}
function trim(bag) { while (bag.items.length > capOf(bag)) parked.push(bag.items.pop().id); }
function unpark(bag) { while (parked.length && !isFull(bag)) bag.items.push(newItem(parked.pop())); }
/* De Buhu füllt uf: immer die Sorte, wo's am wenigschte drvo hät. */
function fillUp(bag) {
  parked = [];
  const there = COOKIES.filter((c) => !soldOut(c.id));
  let last = null;
  while (there.length && !isFull(bag)) {
    last = newItem(there.reduce((a, b) => (countOf(bag, b.id) < countOf(bag, a.id) ? b : a)).id);
    bag.items.push(last);
  }
  return last;
}
function addCookie(id) {
  if (state.bag.items.length >= maxOf(state.bag) || soldOut(id)) return;
  parked = []; state.sizeTip = false;
  state.bag.items.push(newItem(id));
  fitSize(state.bag);
}
function removeCookie(i) {
  if (i < 0) return;
  parked = []; state.sizeTip = false;
  state.bag.items.splice(i, 1);
  fitSize(state.bag);
}
function setBagSize(n) {
  const bag = state.bag, before = bag.size, auto = bag.auto, had = bag.items.length;
  bag.size = n; bag.auto = false; state.sizeTip = false;
  trim(bag); unpark(bag);
  const gone = had - bag.items.length;
  if (gone > 0) toast(t(gone === 1 ? "1 Cookie het kei Platz meh" : `${gone} Cookies hend kei Platz meh`, gone === 1 ? "1 cookie no longer fits" : `${gone} cookies no longer fit`), t("Zrugg", "Undo"),
    () => { bag.size = before; bag.auto = auto; unpark(bag); });
}
/* Anderi Cookie-Grössi: e volli Tüte bliibt voll. «Ein Biss» het ein Platz meh, bim Zruggwächsle gaht genau dä Cookie wieder use. */
function setCookieSize(id) {
  const bag = state.bag, was = isFull(bag);
  bag.cookieSize = id; state.sizeTip = true;
  unpark(bag);
  if (was && !isFull(bag)) bonus = fillUp(bag);
  else if (bag.items.length > capOf(bag)) {
    const i = bag.items.findIndex((x) => x.u === bonus?.u);
    if (i >= 0) bag.items.splice(i, 1);
    trim(bag);
    bonus = null;
  }
}
/* Goht mer us ere Tüte use, wo grad gänderet wird: isch si voll, gilt d'Änderig, susch bliibt die alt. */
function leaveEdit() {
  if (state.edit === null) return;
  const i = state.cart.findIndex((b) => b.u === state.edit), old = state.cart[i], ids = (b) => b.items.map((x) => x.id).sort().join() + b.cookieSize + b.melt;
  if (old && isFull(state.bag)) state.cart[i] = { ...state.bag, q: old.q, u: old.u };
  else if (old && ids(old) !== ids(state.bag)) toast(t("D’Tüte isch nöd voll gsi. Di alt bliibt im Chorb.", "The bag wasn’t full. The old one stays in the basket."));
  state.edit = null; state.bag = state.held || freshBag(); state.held = null;
  parked = []; bonus = null;
}
function bagToCart() {
  if (bagsInCart() >= MAX_BAGS) { toast(t(`Meh als ${MAX_BAGS} Tüte? Schriib mer a ${EMAIL}`, `More than ${MAX_BAGS} bags? Write to ${EMAIL}`)); return false; }
  state.cart.push({ ...state.bag, q: 1, u: ++uid });
  state.bag = freshBag(state.bag.cookieSize);
  parked = []; bonus = null;
  return true;
}

/* --- Bstellig als Date und als Mail ------------------------------------------------- */
/* Für d'Laura immer Züridütsch, egal weli Sprach d'Chundin gwählt het. */
function orderData(s) {
  return { lang,
    bags: state.cart.flatMap((b) => Array(b.q).fill({ size: sizeOf(b.cookieSize).name, price: bagPrice(b), lines: bagLines(b).map(({ c, n }) => ({ id: c.id, name: c.name, melt: isMelt(b, c.id), n })) })),
    extras: [
      ...s.coffees.map((k) => ({ text: `${k.n}× ${k.name}`, price: k.sum })),
      ...(s.coffees.length ? [{ text: state.ownCup ? "Eigene Becher" : "Einweg-Becher" }] : []),
      { text: s.pack.label, price: s.packPrice },
      ...(s.wrapPrice ? [{ text: "Jede Cookie einzeln schön verpackt", price: s.wrapPrice }] : []),
    ] };
}
function orderMail(s) {
  const bags = state.cart.map((b, i) => `\n${b.q > 1 ? b.q + "× " : ""}${t("Tüte", "Bag")} ${i + 1}: ${capOf(b)} Cookies – ${chf(bagPrice(b) * b.q)}\n   ${t("Cookie-Grössi", "Cookie size")}: ${sizeName(b.cookieSize)} (${sizeOf(b.cookieSize).gram} g)\n` +
    bagLines(b).map(({ c, n }) => `   • ${n}× ${c.name} (${isMelt(b, c.id) ? "Soft Melt" : t("eifach so", "plain")})\n`).join("")).join("");
  const coffees = s.coffees.length ? "\n" + s.coffees.map((k) => `- ${k.n}× ${k.name}\n`).join("") + (state.ownCup ? t("- Becher: ich bring min eigene mit ♻️\n", "- Cup: I’ll bring my own ♻️\n") : t("- Becher: Einweg bitte\n", "- Cup: disposable, please\n")) : "";
  const pack = `\n${t("Verpackig", "Packaging")}: ${t(s.pack.label, s.pack.en)}${s.packPrice ? ` (+${chf(s.packPrice)})` : ""}, ${s.wrapPrice ? t(`jede Cookie einzeln schön verpackt (+${chf(s.wrapPrice)})`, `every cookie packed beautifully (+${chf(s.wrapPrice)})`) : t("jede Cookie einzeln iipackt", "every cookie wrapped individually")}\n`;
  const note = state.note.trim();
  return t("Hoi BuhuBakery!\n\nIch hätt gärn:\n", "Hi BuhuBakery!\n\nI would like:\n") + bags + coffees + pack +
    `\nTotal: ${chf(s.total)}\n\n${t("Wunschtermin für d’Abholig", "Pickup day")}: ${state.day ? mailDate(state.day) : t("es spöters Datum, gseh Bemerkig", "a later date, see note")}\n` +
    (note ? `${t("Bemerkig", "Note")}: ${note}\n` : "") + `Name: ${state.name.trim()}\n${t("Kontakt", "Contact")}: ${state.contact.trim()}\n\n` + t("Merci & en Gruess!", "Thank you and best wishes!");
}
const mailto = (subject, body) => `mailto:${EMAIL}?subject=${encodeURIComponent(subject + " – BuhuBakery")}&body=${encodeURIComponent(body)}`;
const lastMail = () => mailto(state.last.id ? t(`Bstellig ${state.last.id}`, `Order ${state.last.id}`) : t("Cookie-Tüte Aafrag", "Cookie bag request"), state.last.mail);
/* Meh als 36: kei Priis, defür e vorbereiteti Mail mit em, wo scho gwählt isch. */
function requestMail() {
  const b = state.bag, g = sizeOf(b.cookieSize), picked = bagLines(b).map((l) => l.c.name).join(", ");
  return mailto(t("Aafrag für meh als 36 Cookies", "Request for more than 36 cookies"),
    t(`Hoi BuhuBakery!\n\nIch hätt gärn meh als 36 Cookies.\n\nAazahl: \nCookie-Grössi: ${g.name} (${g.gram} g)\nSorte: ${picked}\nSoft Melt Chärn: ${b.melt ? "ja" : "nei"}\nWunschtermin für d’Abholig: \nName: \n\nMerci & en Gruess!`,
      `Hi BuhuBakery!\n\nI would like more than 36 cookies.\n\nHow many: \nCookie size: ${g.en[0]} (${g.gram} g)\nFlavours: ${picked}\nSoft Melt centre: ${b.melt ? "yes" : "no"}\nPickup day: \nName: \n\nThank you and best wishes!`));
}

/* --- Verbindig zur Datebank ----------------------------------------------------------- */
const DB = typeof SHOP_DB !== "undefined" && SHOP_DB.url ? SHOP_DB : null;
const dbFetch = (path, body) => fetch(DB.url + "/rest/v1/" + path, {
  method: body ? "POST" : "GET", headers: { apikey: DB.key, "Content-Type": "application/json" },
  body: body && JSON.stringify(body), cache: "no-store", signal: AbortSignal.timeout(9000),
});
let loaded = 0;   // wenn d'Iistellige s'letscht Mal cho sind
async function loadSettings() {
  try {
    const res = await dbFetch("shop_settings?id=eq.1&select=data");
    if (!res.ok) throw 0;
    shop = { ...shop, ...(await res.json())[0].data };
    loaded = Date.now();
  } catch {
    if (!loaded) { shop = { ...shop, paused: false }; dropDay(); render(); }
    return;
  }
  try { if (shop.paused) localStorage.setItem("buhu_pause", JSON.stringify([shop.pausedText || "", shop.pausedTextEn || ""])); else localStorage.removeItem("buhu_pause"); } catch { /* egal */ }
  // Was nüm gaht, flügt use. Fertigi Tüte im Chorb bliibed und säged, was fählt.
  if (hasSoldOut(state.bag)) { state.bag.items = state.bag.items.filter((i) => !soldOut(i.id)); fitSize(state.bag); }
  dropDay();
  render();
  await loadFullDays();
}
/* En Tag, wo nüm gaht, muess wäg. De Kafi bliibt gwählt, bis öpper en Tag ohni Kafi nimmt. */
function dropDay() {
  if (!state.day || canPickUp(state.day)) return;
  state.day = null;
  state.errors.day = t("Dä Tag gaht leider nüm. Wähl bitte en andere.", "That day is no longer possible. Please pick another one.");
}
function dropCoffee() {
  if (Object.values(state.coffees).some(Boolean)) toast(t("A dem Tag gits kei Kafi. Ich ha en us de Bstellig gnah.", "There’s no coffee on that day. I’ve taken it off your order."));
  state.coffees = {}; state.ownCup = false;
}
/* Welli Täg sind für de Chorb scho voll? D'Datebank git nur d'Datum use. Ohni Verbindig prüeft si's bim Abschicke. */
async function loadFullDays() {
  const before = fullDays.join(), n = cookiesInCart();
  if (!DB || !shop.limitOn || !n) fullDays = [];
  else {
    try {
      const res = await dbFetch("rpc/shop_full_days", { p_cookies: n });
      if (res.ok) fullDays = await res.json();
    } catch { return; }
  }
  if (fullDays.join() === before) return;
  if (state.day && !canPickUp(state.day)) { state.day = null; state.errors.day = t("Dä Tag isch grad voll worde. Wähl bitte en andere.", "That day has just filled up. Please pick another one."); }
  render();
}
/* Schickt d'Bstellig a d'Datebank. Git { id }, { refused } oder {} zrugg, wenn d'Verbindig nöd gaht. */
async function placeOrder(order) {
  if (!DB) return {};
  try {
    const res = await dbFetch("rpc/shop_place_order", order), answer = await res.json();
    return res.ok ? { id: Number(answer) } : ["shop_paused", "bad_date", "day_closed", "day_full", "sold_out"].includes(answer.message) ? { refused: answer.message } : {};
  } catch { return {}; }
}
const pauseNote = () => t(shop.pausedText, shop.pausedTextEn || shop.pausedText);
const pauseText = () => [t("De Shop macht grad Pause.", "The shop is taking a break right now."), pauseNote()].filter(Boolean).join(" ");
const pauseBox = () => (shop.paused ? `<p class="pause" role="status">${icon("moon")}<span>${esc(pauseText())}</span></p>` : "");
/* Schwiizer Nummere hend 10 Ziffere, mit Vorwahl (+41 oder 0041) mindeschtens 11. */
function contactOk(text) {
  if (/\S+@\S+\.\S+/.test(text)) return true;
  const d = text.replace(/\D/g, "");
  return d.length >= (/^\s*\+/.test(text) ? 11 : d.startsWith("00") ? 13 : d.startsWith("0") ? 10 : 9);
}
/* Jedi Bstellig het en eigete Schlüssel. Chunt si wäge me schlächte Netz zweimal aa, kännt d'Datebank si und leit si nur eimal aa. */
let sent = { text: "", key: "" };
function orderKey(request) {
  const text = JSON.stringify(request);
  if (text !== sent.text) sent = { text, key: Array.from(crypto.getRandomValues(new Uint8Array(16)), (x) => x.toString(16).padStart(2, "0")).join("") };
  return sent.key;
}
async function sendOrder() {
  if (state.sending || shop.paused) return;
  const e = {};
  if (!state.day && !state.later) e.day = t("Wähl zerscht en Tag im Kaländer.", "Pick a day in the calendar first.");
  if (!state.name.trim()) e.name = t("Schriib mer no din Name.", "Please add your name.");
  if (!contactOk(state.contact)) e.contact = state.contact.trim() ? t("Das gseht nöd ganz fertig us. Lueg bitte nomal.", "That doesn’t look complete. Please check.") : t("Gib mer dini Handynummere oder E-Mail.", "Please give me your phone number or email.");
  if (state.later && !state.note.trim()) e.note = t("Schriib mer no, welles Datum dir passt.", "Please tell me which date suits you.");
  state.errors = e;
  if (Object.keys(e).length) { render(); showError(); return; }

  // Zerscht luege, öb no alles stimmt: vilicht isch d'Siite scho lang offe
  state.sending = true; render();
  const day = state.day;
  if (DB && Date.now() - loaded > 20000) await loadSettings();
  if (shop.paused || state.cart.some(hasSoldOut) || state.day !== day) { state.sending = false; render(); if (state.errors.day) showError(); return; }

  const s = sums(), mail = orderMail(s);
  const request = { p_name: state.name.trim(), p_contact: state.contact.trim(), p_note: state.note.trim(), p_pickup: state.day, p_items: orderData(s), p_total: s.total };
  request.p_items.key = orderKey(request);
  const last = { request, mail, name: request.p_name, day: state.day, cookies: s.cookies, big: isBig(), coffee: s.coffees.length > 0, total: s.total, cart: state.cart, pack: state.pack, wrap: state.wrap };
  const answer = await placeOrder(request);
  state.sending = false;
  if (answer.refused) {
    await loadSettings();
    if (!shop.paused && answer.refused !== "sold_out") { state.day = null; state.errors = { day: answer.refused === "day_full" ? t("Dä Tag isch leider scho voll. Wähl bitte en andere.", "That day is already full. Please pick another one.") : t("Dä Tag gaht leider nüm. Wähl bitte en andere.", "That day is no longer possible. Please pick another one.") }; }
    render();
    if (!shop.paused) showError();
    return;
  }
  state.last = { ...last, id: answer.id };
  if (answer.id) rememberOrder();
  // Erscht wenn si gspeicheret isch, wird de Chorb läär. Susch cha mer zrugg und nomal probiere.
  if (answer.id) clearOrder();
  go("merci");
  location.href = lastMail();
}
function rememberOrder() {
  const { id, day, cookies, big, coffee, total, cart, pack, wrap } = state.last;
  saveMine({ id, day, cookies, big, coffee, total, cart, pack, wrap, at: Date.now() });
}
/* E Tüte, wo no nöd im Chorb isch, bliibt für s'nächscht Mal. */
function clearOrder() { const { bag, edit } = state; Object.assign(state, freshOrder(), edit === null && bag.items.length ? { bag } : {}, { note: "", errors: {}, noteOpen: false, sumOpen: false }); parked = []; bonus = null; }
function showError() {
  const first = document.querySelector("#flow .msg.bad, #flow [aria-invalid]")?.closest("label, .cal");
  first?.scrollIntoView({ block: "center", behavior: calm() ? "auto" : "smooth" });
  first?.querySelector("input, textarea, button:not(:disabled)")?.focus({ preventScroll: true });
}

/* --- Bildli vo de Tüte ------------------------------------------------------------------
   D'Cookies stönd i Reihe hinder em Papier, die hinderscht Reihe füllt sich zerscht.
   D'Verpackig vo de Bstellig gseht mer mit: Bändeli uf de Tüte oder e wiissi Cookie-Box. */
const ROWS = { 18: [6, 6, 6], 19: [6, 7, 6], 24: [8, 8, 8], 25: [8, 9, 8], 36: [9, 9, 9, 9], 37: [9, 10, 9, 9], 4: [2, 2], 5: [2, 3], 6: [3, 3], 7: [3, 4], 12: [4, 4, 4], 13: [4, 5, 4] };
const COOKIE_WIDTH = { 18: 26, 19: 26, 24: 25, 25: 25, 36: 22, 37: 22, 4: 42, 5: 38, 6: 38, 7: 34, 12: 30, 13: 27.5 };
function spot(i, bag) {
  const cap = capOf(bag), rows = ROWS[cap], w = COOKIE_WIDTH[cap] * (0.45 + 0.55 * Math.sqrt(sizeOf(bag.cookieSize).gram / 64));
  let row = 0, col = i;
  while (col >= rows[row]) col -= rows[row++];
  const n = rows[row], front = rows.length - 1 - row, gap = n > 1 ? Math.min(w * 0.95, (90 - w) / (n - 1)) : 0, wobble = (i * 37) % 11 / 11 - 0.5;
  return `width:${w.toFixed(1)}%;left:${(50 + (col - (n - 1) / 2) * gap - w / 2 + wobble * 2).toFixed(1)}%;top:${(34 - w * 0.56 - front * w * 0.5 + wobble * 4).toFixed(1)}%;rotate:${(wobble * 70).toFixed(0)}deg`;
}
const bagArt = (bag, live, pack = "kraft") => { const box = pack === "gift", layer = (f) => `<img class="paper" src="assets/${f}.webp" alt="" width="810" height="824">`; return `<div class="bag${box ? " box" : ""}">${layer(box ? "box" : "bag")}${bag.items.map((it, i) => {
  const cls = `c${isMelt(bag, it.id) ? " melt" : ""}`;
  return live ? `<button type="button" class="${cls}" data-key="c${it.u}" data-act="out" data-id="${it.u}" style="${spot(i, bag)}" aria-label="${cookieOf(it.id).name} ${t("usenäh", "– take out")}">${photo(it.id)}</button>`
    : `<span class="${cls}" style="${spot(i, bag)}">${photo(it.id)}</span>`;
}).join("")}${layer(box ? "box-front" : "bag-front")}${pack === "nice" ? layer("ribbon") : ""}${box ? "" : `<img class="sticker" src="assets/logo.png" alt="" width="720" height="720">`}</div>`; };

/* --- Teil, wo meh als eimal vorchömed ------------------------------------------------------ */
const stepper = (n, name, act, id, max) => `<span class="stepper"><button type="button" data-act="${act}" data-id="${id}" data-by="-1"${n ? "" : " disabled"} aria-label="${name}: ${t("eine weniger", "one less")}">${icon("minus")}</button><b aria-live="polite">${n}</b><button type="button" data-act="${act}" data-id="${id}" data-by="1"${max ? " disabled" : ""} aria-label="${name}: ${t("eine meh", "one more")}">${icon("plus")}</button></span>`;
const toggle = (on, act, title, small = "") => `<button type="button" class="tog" role="switch" aria-checked="${on}" data-act="${act}"><span class="grow"><b>${title}</b>${small ? `<span class="small">${small}</span>` : ""}</span><span class="sw" aria-hidden="true"></span></button>`;
const meltToggle = () => toggle(state.bag.melt, "melt", t("Mit Soft Melt Chärn", "With a Soft Melt centre"), t("flüssig i de Mitti, + CHF 0.50 pro Cookie", "liquid in the middle, + CHF 0.50 per cookie"));
const soldOutTag = () => `<span class="tag">${t("Grad uusverchauft", "Sold out right now")}</span>`;
const payBar = (sum, small, button) => `<div class="pay"><div><p class="num tnum">${sum}</p><p class="small">${small}</p></div>${button}</div>`;
const langButton = () => `<button type="button" class="icon-btn lang" data-act="lang" lang="${t("en", "gsw")}" aria-label="${t("In English", "Uf Schwiizerdütsch")}">${t("EN", "CH")}</button>`;
/* Ufem Handy het de Wäg dur d'Bstellig en eigeti Chopfziile mit Zrugg. */
const FLOW = ["bag", "cart", "order"];
const fbar = (title) => {
  const step = FLOW.indexOf(route.page);
  return `<div class="fbar"><button type="button" class="round" data-act="back" aria-label="${t("Zrugg", "Back")}">${icon("left", 24)}</button><b class="t-3">${title}</b><span class="end">${langButton()}${step >= 0 ? `<span class="of">${step + 1} ${t("vo", "of")} 3</span>` : `<a class="round" href="#chorb" aria-label="${t("Chorb", "Basket")}">${icon("basket", 22)}</a>`}</span></div>`;
};
const way = () => `<ol class="way" aria-label="${t("Schritt", "Steps")}">${[["tuete", t("Tüte", "Bag")], ["chorb", t("Chorb", "Basket")], ["abhole", t("Abhole", "Pickup")]].map(([hash, name], i) => {
  const at = FLOW.indexOf(route.page), inner = `<span class="num">${i < at ? icon("check", 17) : i + 1}</span>${name}`;
  return `<li>${i === at ? `<span aria-current="step">${inner}</span>` : i < at || state.cart.length ? `<a href="#${i === 2 && waiting() ? "chorb" : hash}">${inner}</a>` : `<span class="off">${inner}</span>`}</li>`;
}).join("")}</ol>`;

/* E Tüte mit Cookies, wo no nöd im Chorb isch */
const waiting = () => state.edit === null && state.bag.items.length > 0;

/* --- Siite --------------------------------------------------------------------------------- */
const PAGES = {
  cookie() {
    const c = cookieOf(route.id), b = state.bag, n = countOf(b, c.id);
    return `${fbar("")}<div class="detail"><div class="pic">${photo(c.id)}</div><div class="text"><h1 class="t-1" tabindex="-1">${c.name}</h1><p class="lead">${esc(t(c.note, c.en.note))}</p>
      <div class="picks" role="group" aria-label="${t("Grössi", "Size")}">${COOKIE_SIZES.map((g) => `<button type="button" class="pick" data-act="cookieSize" data-id="${g.id}" aria-pressed="${b.cookieSize === g.id}">${photo(c.id, `style="width:${Math.round(56 * Math.sqrt(g.gram / 64))}px"`)}<b>${sizeName(g.id)}</b><span>${g.gram} g</span><b class="tnum">${chf(g.price)}</b></button>`).join("")}</div>
      ${c.plainOnly ? `<p class="meta">${t("Die Sorte gits nur ohni Soft Melt Chärn.", "This one only comes without a Soft Melt centre.")}</p>` : meltToggle()}
      <div class="buy">${shop.paused ? `<span class="tag">${t("Mir mached grad Pause", "We’re on a break")}</span>` : soldOut(c.id) ? soldOutTag() : n ? `${stepper(n, c.name, "put", c.id, b.items.length >= maxOf(b))}<a class="btn main" href="#tuete">${t("Zur Tüte", "To the bag")}${icon("right")}</a>` : `<button type="button" class="btn main" data-act="put" data-id="${c.id}" data-by="1"${b.items.length >= maxOf(b) ? " disabled" : ""}>${icon("plus")}${t("I d’Tüte", "Add to bag")}</button>`}</div>
      <div class="allergens"><p><b>${allergens(c)}</b></p><p>${ALLERGY()}</p></div></div></div>
      <nav class="w more" aria-label="${t("Anderi Sorte", "Other flavours")}">${COOKIES.filter((x) => x !== c).map((x) => `<a href="#sorte-${x.slug}">${photo(x.id)}<b>${x.short}</b></a>`).join("")}</nav>`;
  },

  bag() {
    const showBig = state.big || state.bag.size > AUTO_SIZE;
    const b = state.bag, n = b.items.length, cap = capOf(b), max = n >= maxOf(b), full = isFull(b), none = allSoldOut();
    const main = full ? `<button type="button" class="btn main" data-act="done">${state.edit !== null ? t("Fertig", "Done") : t("I de Chorb", "Add to basket")}</button>`
      : `<button type="button" class="btn${n ? " main" : ""}" data-act="mix"${none ? " disabled" : ""}>${n ? t("Räscht mische", "Mix the rest") : t("Misch mer eini", "Mix one for me")}</button>`;
    return `${fbar("")}<div class="w build">
      <div class="stage"><img class="room" src="assets/cafe.webp" alt="" width="1691" height="930"><div class="says"><img src="assets/buhu-klein.webp" alt="" width="128" height="128"><p aria-live="polite">${esc(buhuSays())}</p></div>${bagArt(b, true)}</div>
      <div class="side">${way()}<h1 class="t-2" tabindex="-1">${t("Füll dini Tüte", "Fill your bag")}</h1>${pauseBox()}
        <section class="card"><div class="seg" role="group" aria-label="${t("Grössi vo de Cookies", "Cookie size")}">${COOKIE_SIZES.map((g) => `<button type="button" data-act="cookieSize" data-id="${g.id}" aria-pressed="${b.cookieSize === g.id}"><b>${sizeName(g.id)}</b><small>${g.gram} g, <span class="nowrap">${chf(g.price)}</span></small></button>`).join("")}</div>
          <div class="seg sizes" role="group" aria-label="${t("Aazahl Cookies", "Number of cookies")}">${BAG_SIZES.filter((z) => z.n <= AUTO_SIZE).map((z) => `<button type="button" data-act="bagSize" data-id="${z.n}" aria-pressed="${b.size === z.n}"><b>${z.n + extra(b.cookieSize)}</b><small class="tnum">${chf(fullPrice(b, z.n))}</small>${z.discount ? `<small>−${Math.round(z.discount * 100)}%</small>` : ""}</button>`).join("")}<button type="button" data-act="big" aria-expanded="${showBig}" aria-pressed="${b.size > AUTO_SIZE}" aria-label="${t("Meh als 12 Cookies", "More than 12 cookies")}"><b>12+</b><small>${t("uf Aafrag", "on request")}</small></button></div>
          ${showBig ? `<div class="big" data-key="big"><div class="seg sizes" role="group" aria-label="${t("Meh als 12 Cookies", "More than 12 cookies")}">${BAG_SIZES.filter((z) => z.n > AUTO_SIZE).map((z) => `<button type="button" data-act="bagSize" data-id="${z.n}" aria-pressed="${b.size === z.n}"><b>${z.n + extra(b.cookieSize)}</b><small class="tnum">${chf(fullPrice(b, z.n))}</small></button>`).join("")}</div><p class="meta">${t("So vill bach ich gern, wenn’s mer a dem Tag gaht. Ich schriib der, öb’s klappt.", "I’m happy to bake that many if I can on that day. I’ll write to you to confirm.")} <a class="link" href="${esc(requestMail())}" data-act="more">${t("No meh? Schriib mer", "Even more? Write to me")}</a></p></div>` : ""}
          ${meltToggle()}
          <ul class="shelf">${COOKIES.map((c) => { const k = countOf(b, c.id), out = soldOut(c.id); return `<li class="row"><button type="button" class="name" data-act="put" data-id="${c.id}" data-by="1"${max || out ? " disabled" : ""} aria-label="${t(`${c.name} i d’Tüte`, `Add ${c.name} to the bag`)}">${photo(c.id)}<b>${c.name}</b></button>${out && !k ? `<span class="tag">${t("Uusverchauft", "Sold out")}</span>` : stepper(k, c.name, "put", c.id, max || out)}</li>`; }).join("")}</ul></section>
        ${payBar(chf(bagPrice(b)), `${n} ${t("vo", "of")} ${cap} Cookies · <span class="nowrap">${sizeName(b.cookieSize)}</span>`, main)}</div></div>`;
  },

  cart() {
    const b = state.bag, n = b.items.length;
    const open = !n ? "" : isFull(b) ? t("Dini Tüte isch voll, aber no nöd im Chorb.", "Your bag is full, but not in the basket yet.") : t(`I dinere Tüte het’s ${n} vo ${capOf(b)} Cookies. Füll si uf, denn chunt si da ine.`, `Your bag has ${n} of ${capOf(b)} cookies. Fill it up and it goes in here.`);
    const next = isFull(b) ? `<button type="button" class="btn main" data-act="done">${t("I de Chorb", "Add to basket")}</button>` : `<a class="btn main" href="#tuete">${n ? t("Wiiter fülle", "Keep filling") : t("Tüte fülle", "Fill a bag")}</a>`;
    if (!state.cart.length) return `${fbar(t("Chorb", "Basket"))}<div class="w empty"><img src="assets/buhu-baker.webp" alt="" width="1254" height="1254"><h1 class="t-1" tabindex="-1">${t("De Chorb isch no läär", "Your basket is empty")}</h1><p class="lead">${open || t("Füll zerscht e Tüte mit dine Lieblingscookies.", "Fill a bag with your favourite cookies first.")}</p>${next}</div>`;
    const s = sums(), bad = state.cart.some(hasSoldOut), many = bagsInCart() >= MAX_BAGS;
    return `${fbar(t("Chorb", "Basket"))}<div class="w two"><div class="left">${way()}<h1 class="t-1" tabindex="-1">${t("Din Chorb", "Your basket")}</h1>
      <ul class="bags">${state.cart.map((x, i) => { const out = [...new Set(x.items.filter((k) => soldOut(k.id)).map((k) => cookieOf(k.id).name))], name = `${capOf(x)} Cookies, ${sizeName(x.cookieSize)}`; return `<li class="card" data-key="b${x.u}">${bagArt(x, false, state.pack)}<div><div class="line"><h2 class="t-3">${name}</h2><p class="t-3 tnum">${chf(bagPrice(x) * x.q)}</p></div><p class="meta">${bagLines(x).map((l) => `${l.n}× ${l.c.short}`).join(", ")}${x.items.some((k) => isMelt(x, k.id)) ? t(", mit Soft Melt", ", with Soft Melt") : ""}</p>
        ${out.length ? `<p class="msg bad">${icon("alert", 18)}${out.join(", ")}: ${t("grad uusverchauft. Ändere d’Tüte bitte.", "sold out right now. Please change this bag.")}</p>` : ""}
        <div class="do"><span class="stepper"><button type="button" data-act="qty" data-id="${i}" data-by="-1" aria-label="${name}: ${x.q > 1 ? t("ei Tüte weniger", "one bag less") : t("Tüte entferne", "remove bag")}">${icon(x.q > 1 ? "minus" : "trash")}</button><b aria-live="polite">${x.q}</b><button type="button" data-act="qty" data-id="${i}" data-by="1"${x.q > 8 || many ? " disabled" : ""} aria-label="${name}: ${t("ei Tüte meh", "one bag more")}">${icon("plus")}</button></span><button type="button" class="link" data-act="edit" data-id="${i}" aria-label="${t("Ändere", "Change")}: ${name}">${t("Ändere", "Change")}</button></div></div></li>`; }).join("")}</ul>
      ${open ? `<div class="card waiting"><p>${open}</p>${next.replace("btn main", "btn small-btn")}</div>` : `<a class="btn another" href="#tuete">${icon("plus")}${t("No e Tüte", "Another bag")}</a>`}</div>
      <div class="right"><section class="card"><h2 class="t-3">${t("Verpackig", "Packaging")}</h2><div class="picks" role="group" aria-label="${t("Verpackig", "Packaging")}">${PACKAGING.map((p) => { const more = p.price(s.cookies); return `<button type="button" class="pick pack" data-act="pack" data-id="${p.id}" aria-pressed="${state.pack === p.id}"><img src="assets/pack-${p.id}.webp" alt="" width="66" height="66"><b>${t(p.label, p.en)}</b><span>${more ? "+ " + chf(more) : t("inbegriffe", "included")}</span></button>`; }).join("")}</div>
        ${toggle(state.wrap, "wrap", t("Jede Cookie einzeln schön verpackt", "Every cookie packed beautifully"), t("+ CHF 0.50 pro Cookie", "+ CHF 0.50 per cookie"))}</section>
        ${payBar(chf(s.total), `${s.cookies} Cookies`, bad ? `<button type="button" class="btn main" disabled>${t("Zur Abholig", "To pickup")}</button>` : `<a class="btn main" href="#abhole">${t("Zur Abholig", "To pickup")}</a>`)}</div></div>`;
  },

  order() {
    const s = sums(), e = state.errors;
    const first = dayFromToday(shop.leadDays), back = (first.getDay() + 6) % 7;   // drü Wuche, ab em Mäntig
    const bad = (k) => (e[k] ? `<span class="msg bad" id="e-${k}" role="alert">${icon("alert", 18)}${e[k]}</span>` : "");
    const invalid = (k) => (e[k] ? ` aria-invalid="true" aria-describedby="e-${k}"` : "");
    const tip = state.later ? t("Kei Problem. Schriib mer une dis Datum.", "No problem. Write your date below.") : state.day ? `<b>${niceDate(state.day)}</b>` : t(`${leadText()} bruch ich zum Bache. Bi ${icon("coffee", 16)} gits au Kafi.`, `I need ${leadText()} to bake. Days with ${icon("coffee", 16)} have coffee too.`);
    const noteOpen = state.noteOpen || state.later || Boolean(state.note);
    const short = [...state.cart.map((b) => `${b.q > 1 ? b.q + "× " : ""}${capOf(b)} Cookies, ${sizeName(b.cookieSize)}`), t(s.pack.label, s.pack.en), ...(s.wrapPrice ? [t("jede Cookie schön verpackt", "every cookie packed beautifully")] : []), ...s.coffees.map((k) => `${k.n}× ${k.name}`), ...(state.day ? [niceDate(state.day)] : [])].join(" · ");
    const line = (text, value) => `<div><dt>${text}</dt><dd class="tnum">${value}</dd></div>`;
    return `${fbar(t("Abhole", "Pickup"))}<form class="w two" data-form novalidate><div class="left">${way()}<h1 class="t-1" tabindex="-1">${t("Wänn chunsch verbii?", "When will you come by?")}</h1>
      <section class="card cal"><div class="week dow" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span>${SHORT_DAYS()[d]}</span>`).join("")}</div>${[0, 1, 2].map((w) => `<div class="week">${[0, 1, 2, 3, 4, 5, 6].map((d) => {
        const date = dayFromToday(shop.leadDays - back + w * 7 + d), key = dateKey(date), free = canPickUp(key), full = !free && isFullDay(key) && key >= dateKey(first), coffee = free && isCoffeeDay(key);
        return `<button type="button" data-act="day" data-id="${key}" aria-pressed="${state.day === key}" aria-label="${niceDate(key)}${coffee ? t(", mit Kafi", ", with coffee") : full ? t(", voll", ", full") : ""}"${free ? "" : " disabled"}><b class="tnum">${date.getDate()}${t(".", "")}</b>${coffee ? icon("coffee", 16) : `<small>${full ? t("Voll", "Full") : date.getDate() === 1 || (!w && !d) ? MONTHS()[date.getMonth()].slice(0, 3) : ""}</small>`}</button>`;
      }).join("")}</div>`).join("")}
        ${e.day ? bad("day") : `<p class="msg" aria-live="polite">${tip}</p>`}
        ${toggle(state.later, "later", t("Es spöters Datum", "A later date"))}</section>
      ${isCoffeeDay() || s.coffees.length ? `<section class="card coffee" data-key="coffee"><div class="head"><h2 class="t-3">${t("En Kafi drzue?", "A coffee with that?")}</h2><img src="assets/cup.webp" alt="" width="277" height="330"></div><div class="cofs">${COFFEES.map((k) => `<div class="cof"><b>${k.name}</b><span class="small tnum">${chf(k.price)}</span>${stepper(state.coffees[k.id] || 0, k.name, "coffee", k.id, state.coffees[k.id] > 8)}</div>`).join("")}</div>${s.coffees.length ? toggle(state.ownCup, "cup", t("Ich bring min Becher mit ♻️", "I’ll bring my own cup ♻️"), state.ownCup ? "" : t("Susch gits en Einweg-Becher.", "Otherwise you get a disposable cup.")) : ""}</section>` : ""}</div>
      <div class="right"><section class="card who" data-key="who"><h2 class="t-3">${t("Wer holt’s ab?", "Who picks it up?")}</h2>
        <label><b>${t("Wie heissisch du?", "What’s your name?")}</b><input class="field" data-in="name" autocomplete="name" maxlength="100" value="${esc(state.name)}"${invalid("name")}>${bad("name")}</label>
        <label><b>${t("Wie chan ich dich erreiche?", "How can I reach you?")}</b><input class="field" data-in="contact" autocomplete="email" autocapitalize="none" spellcheck="false" maxlength="150" placeholder="${t("Handynummere oder E-Mail", "Phone number or email")}" value="${esc(state.contact)}"${invalid("contact")}>${bad("contact")}</label>
        <button type="button" class="link note-btn" data-act="noteOpen" aria-expanded="${noteOpen}"${noteOpen ? " hidden" : ""}>${icon("plus", 18)}${t("Wettsch mer no öppis säge?", "Anything else you’d like to tell me?")}</button>
        <label class="note${noteOpen ? "" : " shut"}"><b>${state.later ? t("Welles Datum wettsch?", "Which date would you like?") : t("Wettsch mer no öppis säge?", "Anything else you’d like to tell me?")}</b><textarea class="field" data-in="note" rows="2" maxlength="1000" placeholder="${state.later ? t("Zum Biispiil: am 20. Februar", "For example: 20 February") : ""}"${invalid("note")}>${esc(state.note)}</textarea>${bad("note")}</label>
        <p class="small">${t("Die Aagabe speicher ich nur für dini Bstellig.", "I save these only so I can handle your order.")}</p></section>
      <section class="card sum"><div class="head"><h2 class="t-3">${t("Dini Bstellig", "Your order")}</h2><button type="button" class="link" data-act="sumOpen" aria-expanded="${state.sumOpen}">${state.sumOpen ? t("Zuemache", "Close") : t("Aaluege", "Details")}</button></div>
        ${state.sumOpen ? `<dl>${state.cart.map((b) => line(`${b.q > 1 ? b.q + "× " : ""}${capOf(b)} Cookies, ${sizeName(b.cookieSize)}<span class="small">${bagLines(b).map((l) => `${l.n}× ${l.c.short}`).join(", ")}${b.items.some((k) => isMelt(b, k.id)) ? ", Soft Melt" : ""}</span>`, (bagPrice(b) * b.q).toFixed(2))).join("")}${line(t(s.pack.label, s.pack.en), s.packPrice ? s.packPrice.toFixed(2) : t("inbegriffe", "included"))}${s.wrapPrice ? line(t("Jede Cookie schön verpackt", "Every cookie packed beautifully"), s.wrapPrice.toFixed(2)) : ""}${s.coffees.map((k) => line(`${k.n}× ${k.name}`, k.sum.toFixed(2))).join("")}${state.day || state.later ? line(t("Abhole", "Pickup"), state.day ? niceDate(state.day) : t("spöters Datum", "later date")) : ""}</dl><a class="link" href="#chorb">${t("Chorb ändere", "Change basket")}</a>` : `<p>${short}</p>`}</section>${pauseBox()}
        ${state.cart.some(hasSoldOut) ? `<p class="pause" role="alert">${icon("alert")}<span>${t("Öppis us dim Chorb isch grad uusverchauft.", "Something in your basket has just sold out.")} <a href="#chorb">${t("Chorb ändere", "Change basket")}</a></span></p>` : ""}
        ${waiting() ? `<p class="pause">${icon("basket")}<span>${t("Du hesch no e Tüte, wo nöd im Chorb isch.", "You have another bag that isn’t in the basket.")} <a href="#chorb">${t("Zum Chorb", "To the basket")}</a></span></p>` : ""}
        ${isBig() ? `<p class="pause ask">${icon("cookie")}<span>${t(`${s.cookies} Cookies sind e grossi Bstellig. Ich lueg zerscht, öb’s gaht, und schriib der denn.`, `${s.cookies} cookies is a large order. I’ll check first whether I can do it, then write to you.`)}</span></p>` : ""}
        ${payBar(chf(s.total), isBig() ? t("Ich säg der zerscht, öb’s gaht", "I’ll tell you first if I can") : t("TWINT, erscht nach de Bstätigung", "TWINT, only after confirmation"), `<button class="btn main"${state.sending || shop.paused || state.cart.some(hasSoldOut) ? " disabled" : ""}>${state.sending ? t("Wird gschickt …", "Sending …") : isBig() ? t("Aafrag schicke", "Send request") : t("Abschicke", "Send")}</button>`)}</div></form>`;
  },

  thanks() {
    const o = state.last, saved = Boolean(o.id);
    const next = o.big ? t("Ich lueg, öb ich so vill schaffe, und schriib der zrugg.", "I’ll check whether I can bake that many and write back.") : o.day ? t("Ich schriib der zrugg, mit de genaue Adress und de Nummere für TWINT. D’Ziit mached mer denn grad zäme ab.", "I’ll write back with the exact address and the TWINT number. We’ll agree on the time then too.") : t("Ich schriib der zrugg, wägem Datum, mit de Adress und de Nummere für TWINT.", "I’ll write back about the date, with the address and the TWINT number.");
    return `<div class="thanks"><div class="front"><img class="room" src="assets/entrance.webp" alt="" width="1774" height="887"></div><div class="in">
      <section class="ticket"><div class="stub">${bagArt(o.cart[0], false, o.pack)}</div><div class="info"><h1 class="t-2" tabindex="-1">${saved ? `${t("Merci", "Thank you")}, ${esc(o.name.split(" ")[0])}!` : t("No nöd abgschickt", "Not sent yet")}</h1>
        <p class="when"><span class="small">${!saved ? t("Wunschtermin", "Your wish") : o.big ? t("Aafrag für", "Request for") : t("Abhole z’Dübendorf", "Pickup in Dübendorf")}</span><b class="num">${o.day ? niceDate(o.day) : t("Datum chunt no", "Date to follow")}</b></p>
        <p class="meta">${o.cookies} Cookies${o.coffee ? t(" und Kafi", " and coffee") : ""}, ${chf(o.total)}${saved ? `<br>${t("Bstellig", "Order")} ${o.id}` : ""}</p></div></section>
      <div class="next">${saved ? "" : `<p class="msg bad" role="alert">${icon("alert")}${t("D’Verbindig het nöd klappt.", "The connection didn’t work.")}</p>`}<p class="lead">${saved ? t("Schick mer bitte no d’Mail, denn gsehn ich dini Bstellig sofort.", "Please also send the email, so I see your order right away.") : t("<b>Schick mer bitte d’Mail ab.</b> Erscht denn chunt dini Bstellig aa.", "<b>Please send the email.</b> Your order only reaches me that way.")} ${next}</p>
        <div class="do"><button type="button" class="btn main" data-act="mail"${state.sending ? " disabled" : ""}>${icon("mail")}${t("Mail ufmache", "Open email")}</button>${saved ? `<button type="button" class="btn" data-act="finish">${t("Fertig", "Done")}</button>` : `<a class="btn" href="#chorb">${t("Zrugg zum Chorb", "Back to the basket")}</a>`}</div>
        <p class="small">${t(`Kei Mail ufgange? Schick de Text a <b>${EMAIL}</b>.`, `No email window? Send the text to <b>${EMAIL}</b>.`)} <button type="button" class="link" data-act="copy">${t("Text kopiere", "Copy text")}</button></p>
        ${saved ? "" : `<button type="button" class="link" data-act="finish">${t("Ich ha d’Mail abgschickt", "I’ve sent the email")}</button>`}</div></div></div>`;
  },
};
function allergens(c) {
  return `${t("Mit", "With")} ${c.allergens.map((a) => t(a, ALLERGEN_EN[a])).join(", ")}${c.from ? " " + t(c.from, c.en.from) : ""}.${c.mayContain ? t(` Cha ${c.mayContain} enthalte.`, ` May contain ${c.en.may}.`) : ""}`;
}
/* De Buhu hilft bim Uswähle. */
function buhuSays() {
  const b = state.bag, left = capOf(b) - b.items.length, g = sizeOf(b.cookieSize);
  if (state.sizeTip) return `${sizeName(g.id)}: ${t(g.note, g.en[1])}`;
  if (left <= 0) return state.edit !== null ? t("Voll! So isch si wieder parat.", "Full! Ready again.") : t("D’Tüte isch voll. Mmh, das gseht guet us!", "The bag is full. Mmm, that looks good!");
  if (allSoldOut()) return t("Grad isch alles uusverchauft.", "Everything is sold out right now.");
  if (!b.items.length) return state.cart.length ? t("No e Tüte, sehr gern!", "Another bag, with pleasure!") : t("Hoi, ich bi de Buhu. Was söll ine?", "Hi, I’m Buhu. What goes in?");
  return left === 1 ? t("Es het no Platz für ein Cookie.", "There’s room for one more cookie.") : t(`Es het no Platz für ${left} Cookies.`, `There’s room for ${left} more cookies.`);
}
/* Wenn de Lade Pause macht, füehred d'Chnöpf zu de Cookies statt zur Tüte. */
function pauseHome() {
  document.body.classList.toggle("paused", shop.paused);
  $("pause-sign").hidden = !shop.paused;
  $("pause-text").textContent = shop.paused ? pauseNote() || t("Bald gaht’s wiiter.", "Back soon.") : "";
  document.querySelectorAll("[data-fill]").forEach((a) => {
    a.href = shop.paused ? "#sortiment" : "#tuete";
    a.textContent = shop.paused ? t("Cookies aaluege", "See the cookies") : t("Tüte fülle", "Fill a bag");
  });
}
/* Die letscht Bstellig: bis zur Abholig de Tag, nachher «Nomal die gliich?» */
function myOrder() {
  if (!mine) return "";
  const over = mine.day ? mine.day < dateKey(dayFromToday(0)) : Date.now() - mine.at > 30 * 864e5;
  const what = mine.cart.map((b) => `<li>${b.q > 1 ? b.q + "× " : ""}${capOf(b)} Cookies, ${sizeName(b.cookieSize)}: ${bagLines(b).map((l) => `${l.n}× ${l.c.short}`).join(", ")}${b.items.some((k) => isMelt(b, k.id)) ? t(", mit Soft Melt", ", with Soft Melt") : ""}</li>`).join("");
  return `<section class="ticket" aria-label="${t("Dini letscht Bstellig", "Your last order")}"><div class="stub">${bagArt(mine.cart[0], false, mine.pack)}</div><div class="info">
    <h2 class="t-3">${over ? t("Nomal die gliich Tüte?", "The same bag again?") : mine.day ? `${mine.big ? t("Aafrag für", "Request for") : t("Abhole", "Pickup")}: ${niceDate(mine.day)}` : t("Dini Bstellig, Datum chunt no", "Your order, date to follow")}</h2>
    <ul class="meta">${what}</ul><p class="small">${over ? "" : `${mine.id ? `${t("Bstellig", "Order")} ${mine.id}, ` : ""}${chf(mine.total)}${mine.coffee ? t(", mit Kafi", ", with coffee") : ""}`}</p>
    <div class="do">${over && !shop.paused ? `<button type="button" class="btn main small-btn" data-act="again">${t("I de Chorb", "Add to basket")}</button>` : ""}<button type="button" class="link" data-act="forget">${t("Usblende", "Hide")}</button></div></div></section>`;
}
function cookieCards() {
  const b = state.bag, soon = shop.comingSoon.map((s) => String(s).trim()).filter(Boolean);
  return COOKIES.map((c) => { const n = countOf(b, c.id); return `<li><a class="pic" href="#sorte-${c.slug}" aria-label="${t(`${c.name} aaluege`, `Look at ${c.name}`)}">${photo(c.id)}</a><h3 class="t-3"><a href="#sorte-${c.slug}" tabindex="-1">${c.name}</a></h3><p class="meta">${esc(t(c.note, c.en.note))}<span class="small">${allergens(c)}</span></p><div class="add">${shop.paused ? "" : soldOut(c.id) ? soldOutTag() : n ? stepper(n, c.name, "put", c.id, b.items.length >= maxOf(b)) : `<button type="button" class="btn small-btn" data-act="put" data-id="${c.id}" data-by="1"${b.items.length >= maxOf(b) ? " disabled" : ""} aria-label="${t(`${c.name} zur Tüte`, `Add ${c.name} to the bag`)}">${icon("plus", 18)}${t("Zur Tüte", "Add to bag")}</button>`}</div></li>`; }).join("") +
    (soon.length ? `<li class="soon" data-key="soon"><div><p><b>${t("Bald neu", "Coming soon")}</b></p>${soon.map((s) => `<p class="t-3">${esc(s)}</p>`).join("")}</div></li>` : "");
}

/* --- Alles zeichne ---------------------------------------------------------------------------- */
const TITLES = { home: [document.title, "BuhuBakery: handmade cookies and dessert near Zurich"], about: ["Über mich", "About"], bag: ["Dini Tüte", "Your bag"], cart: ["Din Chorb", "Your basket"], order: ["Abhole", "Pickup"], thanks: ["Merci", "Thank you"], unsent: ["No nöd abgschickt", "Not sent yet"] };
function render() {
  // Erscht wenn de Kaländer vo de Laura da isch, susch gaht de Kafi bim Neulade verlore
  if (loaded && (state.later || (state.day && !isCoffeeDay()))) { state.coffees = {}; state.ownCup = false; }
  const page = route.page, b = state.bag, n = b.items.length, bags = bagsInCart();
  document.body.dataset.page = page;
  $("home").hidden = page !== "home";
  $("about").hidden = page !== "about";
  $("flow").hidden = !PAGES[page];
  $("site-footer").hidden = page === "thanks";
  if (PAGES[page]) {
    $("flow").className = `flow p-${page}`;
    draw($("flow"), PAGES[page]());
  }
  if (page === "home") { draw($("sorten"), cookieCards()); draw($("mine"), myOrder()); }
  if (page === "about") draw(document.querySelector("[data-fbar]"), fbar(t("Über mich", "About")));
  pauseHome();
  document.querySelectorAll("[data-lead]").forEach((el) => { el.textContent = leadText(); });
  document.querySelectorAll("[data-nav]").forEach((a) => { if (a.dataset.nav === page) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });

  $("basket").setAttribute("aria-label", t(`Chorb, ${bags} Tüte`, `Basket, ${bags} ${bags === 1 ? "bag" : "bags"}`));
  draw($("basket"), icon("basket", 23) + (bags ? `<b class="badge tnum">${bags}</b>` : ""));
  $("go-bag").hidden = shop.paused || FLOW.includes(page) || page === "thanks";
  $("go-bag").classList.toggle("main", page !== "cookie");
  draw($("go-bag"), n ? `${t("Dini Tüte", "Your bag")} <span class="tnum">${n}/${capOf(b)}</span>` : t("Bstelle", "Order"));
  $("dock").hidden = !(page === "home" && n) || shop.paused;
  document.body.classList.toggle("has-dock", !$("dock").hidden);
  draw($("dock"), `<span class="minis" aria-hidden="true">${b.items.slice(-4).map((i) => photo(i.id)).join("")}</span><span class="grow"><b>${t("Dini Tüte", "Your bag")}</b><span class="small tnum">${n} ${t("vo", "of")} ${capOf(b)}, ${chf(bagPrice(b))}</span></span><span class="arrow">${icon("right", 22)}</span>`);
  document.title = page === "home" ? t(...TITLES.home) : `${page === "cookie" ? cookieOf(route.id).name : t(...TITLES[page === "thanks" && !state.last.id ? "unsent" : page])} – BuhuBakery`;
  keep();
  beeMeasure();
}
/* Die feschte Texte vo de Startsiite und vo Über mich */
function setLang(next) {
  lang = next;
  try { localStorage.setItem("buhu_lang", lang); } catch { /* egal */ }
  document.documentElement.lang = t("de-CH", "en");
  document.querySelectorAll("[data-en]").forEach((el) => { el.dataset.gsw ??= el.innerHTML; el.innerHTML = t(el.dataset.gsw, el.dataset.en); });
  for (const [attr, en, gsw] of [["aria-label", "enLabel", "gswLabel"], ["alt", "enAlt", "gswAlt"]])
    document.querySelectorAll(`[data-en-${attr === "alt" ? "alt" : "label"}]`).forEach((el) => { el.dataset[gsw] ??= el.getAttribute(attr); el.setAttribute(attr, t(el.dataset[gsw], el.dataset[en])); });
  document.querySelectorAll("[data-allergy]").forEach((el) => { el.textContent = ALLERGY(); });
  const b = document.querySelector("#site-header .lang");
  b.textContent = t("EN", "CH"); b.lang = t("en", "gsw"); b.setAttribute("aria-label", t("In English", "Uf Schwiizerdütsch"));
  state.errors = {};
  render();
}

/* --- Wäg dur d'Siite: jedi Siite het en eigeti Adrässe hinder em # --------------------------------- */
const HASHES = { tuete: "bag", cafe: "bag", chorb: "cart", abhole: "order", merci: "thanks", "ueber-mich": "about" };
function parse() {
  const hash = decodeURIComponent(location.hash.slice(1)), c = COOKIES.find((x) => hash === "sorte-" + x.slug);
  if (c) return { page: "cookie", id: c.id };
  return HASHES[hash] ? { page: HASHES[hash] } : { page: "home", anchor: ["sortiment", "bestellen", "froege"].includes(hash) ? hash : null };
}
let route = { page: "home" };
const go = (hash) => { location.hash = hash; };
history.scrollRestoration = "manual";
let at = history.state?.i ?? 0, places = {};
try { places = JSON.parse(sessionStorage.getItem("buhu_places")) || {}; } catch { /* egal */ }
function markScroll() {
  document.body.classList.toggle("scrolled", scrollY > 24);
  document.body.classList.toggle("on-honey", route.page === "home" && scrollY < document.querySelector(".hero").offsetHeight - 30);
  document.body.classList.toggle("past-art", scrollY > 225);
}
addEventListener("scroll", () => { places[at] = scrollY; markScroll(); }, { passive: true });
addEventListener("pagehide", () => { try { sessionStorage.setItem("buhu_places", JSON.stringify(places)); } catch { /* egal */ } });

function navigate(first) {
  const next = parse(), before = route;
  if (before.page === "bag" && next.page !== "bag") leaveEdit();
  if (next.page === "order" && !state.cart.length) { location.replace("#chorb"); return; }
  if (next.page === "thanks" && (!state.last || state.last.done)) { location.replace("#top"); return; }
  const known = history.state?.i, back = known !== undefined && known < at;
  if (known === undefined) { if (!first) at++; history.replaceState({ i: at }, ""); } else at = known;
  const place = known !== undefined ? places[at] : undefined;
  if (next.page !== "bag") state.sizeTip = false;
  $("menu").close();
  const show = () => {
    route = next;
    render();
    const target = next.anchor && $(next.anchor), same = !first && before.page === "home" && next.page === "home";
    if (place !== undefined) scrollTo({ top: place, behavior: "instant" });
    else if (target) target.scrollIntoView({ behavior: same && !calm() ? "smooth" : "instant" });
    else scrollTo({ top: 0, behavior: same && !calm() ? "smooth" : "instant" });
    markScroll();
    if (next.page === "order") loadFullDays();
    if (first) return;
    const title = target ? target.querySelector("h2") : document.querySelector("main > :not([hidden]) h1");
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  };
  if (first || !document.startViewTransition || calm() || (before.page === next.page && before.id === next.id)) { show(); return; }
  document.documentElement.dataset.dir = back ? "back" : "on";
  const change = document.startViewTransition(show);
  change.ready.catch(() => {});
  change.finished.catch(() => {});
}
addEventListener("hashchange", () => navigate());

let mixed = 0;   // «Misch mer eini» wird zu «I de Chorb»: en Doppeltipp söll d'Mischig nöd grad iipacke
/* --- Was bim Tippe passiert -------------------------------------------------------------------------- */
const ACT = {
  lang: () => setLang(t("en", "gsw")),
  back: () => { if (at > 0) history.back(); else go("top"); },
  menu: () => {
    draw($("menu"), `<div class="head"><b class="t-3">${t("Menü", "Menu")}</b><button type="button" class="round plain" data-act="close" aria-label="${t("Zuemache", "Close")}">${icon("x", 22)}</button></div>` +
      [["sortiment", "Cookies"], ["bestellen", t("So gaht’s", "How it works")], ["ueber-mich", t("Über mich", "About")], ["froege", t("Fröge", "FAQ")]].map(([h, name]) => `<a class="t-2" href="#${h}">${name}</a>`).join("") + `<a class="btn main wide" href="#${shop.paused ? "sortiment" : "tuete"}">${shop.paused ? t("Cookies aaluege", "See the cookies") : t("Tüte fülle", "Fill a bag")}</a>`);
    $("menu").showModal();
  },
  close: () => $("menu").close(),
  put: (d) => { if (d.by > 0) addCookie(d.id); else removeCookie(state.bag.items.findLastIndex((i) => i.id === d.id)); },
  out: (d) => removeCookie(state.bag.items.findIndex((i) => i.u === Number(d.id))),
  mix: () => { fillUp(state.bag); state.sizeTip = false; mixed = Date.now(); },
  big: () => { if (state.bag.size > AUTO_SIZE) { state.big = false; setBagSize(AUTO_SIZE); } else state.big = !state.big; },
  bagSize: (d) => { setBagSize(Number(d.id)); if (Number(d.id) <= AUTO_SIZE) state.big = false; },
  cookieSize: (d) => setCookieSize(d.id),
  melt: () => { state.bag.melt = !state.bag.melt; state.sizeTip = false; },
  more: () => toast(t(`Gärn! Kei Mail ufgange? ${EMAIL}`, `Gladly! No email window? ${EMAIL}`)),
  done: () => { if (Date.now() - mixed < 700) return; if (state.edit !== null) leaveEdit(); else if (!bagToCart()) return; if (route.page !== "cart") go("chorb"); },
  qty: (d) => {
    const i = Number(d.id), b = state.cart[i];
    b.q += Number(d.by);
    if (b.q) return;
    state.cart.splice(i, 1);
    toast(t("Tüte isch dusse", "Bag removed"), t("Zrugg", "Undo"), () => { b.q = 1; state.cart.splice(i, 0, b); });
  },
  edit: (d) => {
    const b = state.cart[Number(d.id)];
    state.held = state.bag.items.length ? state.bag : null;
    state.edit = b.u;
    state.bag = { size: b.size, cookieSize: b.cookieSize, melt: b.melt, items: b.items.filter((i) => !soldOut(i.id)), auto: false };
    parked = []; bonus = null;
    go("tuete");
  },
  pack: (d) => { state.pack = d.id; },
  wrap: () => { state.wrap = !state.wrap; },
  day: (d) => { state.day = d.id; state.later = false; if (!isCoffeeDay()) dropCoffee(); delete state.errors.day; delete state.errors.note; },
  later: () => { state.later = !state.later; if (state.later) { state.day = null; dropCoffee(); } delete state.errors.day; delete state.errors.note; },
  coffee: (d) => { state.coffees[d.id] = Math.max(0, (state.coffees[d.id] || 0) + Number(d.by)); },
  noteOpen: () => { state.noteOpen = true; render(); document.querySelector('[data-in="note"]').focus(); },
  sumOpen: () => { state.sumOpen = !state.sumOpen; },
  again: () => {
    const free = MAX_BAGS - bagsInCart(), bags = mine.cart.map((b) => ({ ...b, items: b.items.map((i) => ({ ...i })), u: ++uid }));
    if (bags.reduce((n, b) => n + b.q, 0) > free) { toast(t("So vill Tüte hend kei Platz meh im Chorb.", "That many bags no longer fit in the basket.")); return; }
    if (!state.cart.length) { state.pack = mine.pack; state.wrap = mine.wrap; }
    state.cart.push(...bags);
    go("chorb");
  },
  forget: () => { const m = mine; saveMine(null); toast(t("Usblendet", "Hidden"), t("Zrugg", "Undo"), () => saveMine(m)); },
  cup: () => { state.ownCup = !state.ownCup; },
  copy: async () => {
    try { await navigator.clipboard.writeText(state.last.mail); toast(t("Kopiert", "Copied")); }
    catch { toast(t("Het nöd klappt", "That didn’t work")); }
  },
  mail: async () => {
    const o = state.last;
    if (!o.id && !state.sending) {   // no nöd gspeicheret: nomal probiere
      state.sending = true; render();
      o.id = (await placeOrder(o.request)).id;
      state.sending = false;
      if (o.id && state.last === o) { rememberOrder(); clearOrder(); }
      render();
    }
    location.href = lastMail();
  },
  finish: () => { if (!state.last.id) rememberOrder(); clearOrder(); state.last.done = true; go("top"); },
};
/* Isch de Chnopf nach em Neuzeichne wäg oder gsperrt, gaht de Fokus uf s'Nächschtbeschte statt a de Aafang vo de Siite. */
function holdFocus(d) {
  const now = document.activeElement;
  if (now && now !== document.body && !now.disabled) return;
  const spots = [d.act === "qty" && ".toast button", d.act === "put" && `main > :not([hidden]) [data-act="put"][data-id="${CSS.escape(d.id)}"][data-by="1"]:not(:disabled)`, d.id && `main > :not([hidden]) [data-act="${d.act}"][data-id="${CSS.escape(d.id)}"]:not(:disabled)`, d.act === "out" && ".bag button.c"].filter(Boolean);
  const next = spots.map((q) => document.querySelector(q)).find(Boolean) || document.querySelector("main > :not([hidden]) h1");
  if (next.matches("h1")) next.tabIndex = -1;
  next.focus({ preventScroll: next.matches("h1") });
}
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (el && !el.disabled) {
    const d = { ...el.dataset }, keys = e.detail === 0;   // detail 0: mit de Taschtatur oder em Vorläsegrät
    ACT[d.act](d); render();
    if (keys) holdFocus(d);
    return;
  }
  if (e.target === $("menu")) $("menu").close();
  // De gliich Link nomal: d'Adrässe änderet nöd, also sälber häre gah
  const link = e.target.closest('a[href^="#"]');
  if (link && link.hash === (location.hash || "#top")) { e.preventDefault(); $("menu").close(); (route.anchor && link.hash !== "#top" ? $(route.anchor) : document.body).scrollIntoView({ behavior: calm() ? "auto" : "smooth" }); }
});
document.addEventListener("input", (e) => {
  const k = e.target.dataset?.in;
  if (!k) return;
  state[k] = e.target.value;
  if (state.errors[k]) { delete state.errors[k]; render(); }
});
document.addEventListener("submit", (e) => { if (e.target.matches("[data-form]")) { e.preventDefault(); sendOrder(); } });

/* --- De Buhu flügt bim Scrolle mit ------------------------------------------------------------------
   Sin Platz hanget direkt am Scroll-Stand: Er schrumpft us em grosse Bild use und gleitet uf emene weiche Wäg dur
   freii Plätzli (`beeSpots`) d'Siite durab, immer im Bild, nie mit emene Gump. Text und Chnöpf liged über ihm.
   Bi «Bewegung reduziere» und ohni JavaScript bliibt er stah. */
const bee = { el: document.querySelector(".hero .bee"), spots: [], path: null, at: null, edge: 0, rest: 0, full: 0, frame: 0, last: 0,
  off: { x: 0, y: 0 }, seen: null, magic: null, sharp: 0, spark: 0, honey: new WeakSet(), buttons: [], seal: null };
function beeSpots() {
  const phone = innerWidth <= 760, S = phone ? 78 : 150, spots = [], home = $("home");
  const box = (el) => { const r = el.getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, t: r.top + scrollY, b: r.bottom + scrollY, h: r.height }; };
  const text = (el) => { const range = document.createRange(); range.selectNodeContents(el); return box(range); };
  const put = (x, y, w = S) => { spots.push({ x, y, w }); return true; };
  const edge = box(home.querySelector("#sortiment .w")).r;
  /* Rechts näbed öppisem, aber nur wenn's dete Platz het */
  const beside = (el, right = edge, w = S, up = 0) => { const r = el.matches(".btn") ? box(el) : text(el), room = right - r.r - 12; return room >= w * .55 && put(r.r + 12 + Math.min(room / 2, w), (r.t + r.b) / 2 - up, Math.min(w, room)); };
  const lead = box(home.querySelector("#sortiment .lead")), pick = box($("h-pick"));
  if (lead.t < pick.b) beside($("h-pick"), lead.l - 12);
  /* Ufem Handy a de Chnöpf verbii, i de Pause vo Cookie zu Cookie */
  const cards = [...home.querySelectorAll("#sorten li:not(.soon)")];
  for (const card of phone ? cards : cards.slice(-1)) {
    const btn = card.querySelector(".btn"), pic = box(card.querySelector(".pic"));
    if (!btn || !beside(btn, edge, phone ? 74 : 104)) put(pic.r - pic.w * .14, pic.t + pic.h * .1, phone ? 68 : 110);
  }
  const soon = home.querySelector("#sorten .soon");
  if (phone && soon) beside(soon.firstElementChild, edge + 60); else if (!beside(home.querySelector(".allergy")) && soon) beside(soon.querySelector("p:last-child"), edge, 100);
  beside($("h-how"), edge, phone ? S : 124, phone ? 0 : 18);
  /* Am rechte Rand vom Bild durab: dete zauberet er's scharf */
  const shot = box(home.querySelector(".shot")), side = shot.r + (phone ? -S * .28 : S * .1);
  put(side, shot.t + shot.h * .02); spots.at(-1).magic = 0;
  put(side, shot.t + shot.h * .55); spots.at(-1).magic = 1;
  beside(home.querySelector(".about .btn"), edge, phone ? S : 100, phone ? 0 : -16);
  const faq = box($("h-faq")), card = box(home.querySelector(".faq .card"));
  if (card.l > faq.r) put(faq.l + Math.min(faq.w / 2, 170), Math.min(faq.b + 150, card.b - 100), Math.min(210, faq.w * .8)); else beside($("h-faq"));
  if (phone && !shop.paused) put(card.r - S * .5, card.b + S * .42);
  const last = home.querySelector(".last .btn");
  if (last.offsetWidth) beside(last, edge, phone ? 90 : 120, phone ? 0 : -14);
  return spots.sort((a, b) => a.y - b.y);
}
function beeMeasure() {
  const on = route.page === "home" && !calm(), body = document.body.classList;
  bee.el.style.cssText = "";
  body.remove("bee-on");  /* zum Mässe: wo staht er im grosse Bild? */
  document.querySelector(".seal").style.cssText = "";
  if (!on) { bee.path = bee.seen = null; bee.el.classList.remove("away"); beeSharp(1); return; }
  const hero = document.querySelector(".hero"), top = hero.getBoundingClientRect().top + scrollY, w = bee.el.offsetWidth, tall = hero.offsetHeight;
  const view = document.documentElement.clientHeight, end = document.documentElement.scrollHeight - view;
  const small = innerWidth <= 760 ? 150 : 250, right = hero.querySelector(".w").getBoundingClientRect().right;
  bee.edge = top + tall;
  bee.full = w;
  bee.rest = top + tall * .42;
  /* De Wäg: bi welem Scroll-Stand (s) isch er wo (x, y uf de Siite) und wie gross (w) */
  const path = [{ s: top, x: bee.el.offsetLeft + w / 2, y: top + bee.el.offsetTop + w / 2, w }, { s: bee.rest, x: right - small * .55, y: bee.edge - small * .6, w: small }];
  const look = (s) => s + view * (.42 + .44 * Math.min(1, s / end) ** 3);
  bee.spots = beeSpots();
  for (const spot of bee.spots) {
    let a = 0, b = end;
    for (let i = 0; i < 20; i++) { const m = (a + b) / 2; if (look(m) < spot.y) a = m; else b = m; }
    const last = path.at(-1);
    /* Z'nöch binenand gäb en Gump: denn laht er das Plätzli us. S'Bild zum Zaubere laht er nie us. */
    const near = (p) => a - p.s < Math.max(110, Math.abs(spot.x - p.x) * .6);
    if (spot.magic === 0) while (path.length > 2 && near(path.at(-1))) path.pop();
    if (spot.magic !== undefined || !near(last)) path.push({ ...spot, s: a });
  }
  const magic = path.filter((p) => p.magic !== undefined);
  bee.magic = { from: magic[0].s, to: magic[1].s };
  /* Z'underscht flügt er is Logo und wird sälber zum Logo. Chli vor em Endi, will s'iPhone d'Adrässziile ii- und usblendet. */
  const seal = document.querySelector(".seal").getBoundingClientRect(), home = { s: end - (matchMedia("(pointer: coarse)").matches || innerWidth <= 760 ? 110 : 6), x: seal.left + seal.width * .54, y: seal.top + scrollY + seal.height * .49, w: seal.width * .66 };
  while (path.length > 2 && path.at(-1).magic === undefined && home.s - path.at(-1).s < Math.max(200, Math.abs(home.x - path.at(-1).x) * .6)) path.pop();
  path.push(home, { ...home, s: end });
  bee.seal = home.s;
  bee.buttons = [...document.querySelectorAll("#sorten li:nth-child(odd) .btn, .about .btn, .last .btn")].filter((b) => b.offsetWidth).map((el) => { const r = el.getBoundingClientRect(); return { el, l: r.left, r: r.right, t: r.top + scrollY, b: r.bottom + scrollY }; });
  bee.buttons.forEach((b) => b.el.classList.toggle("honey", bee.honey.has(b.el)));
  /* Weichi Kurve dur alli Pünkt, ohni drüber use z'schüüsse */
  for (const k of ["x", "y", "w"]) {
    const d = path.slice(1).map((p, i) => (p[k] - path[i][k]) / (p.s - path[i].s));
    path.forEach((p, i) => { const a = d[i - 1] ?? d[i], b = d[i] ?? d[i - 1]; p["d" + k] = a * b <= 0 ? 0 : 2 * a * b / (a + b); });
  }
  bee.path = path;
  body.add("bee-on");
  bee.at ??= scrollY;
  /* Het sich d'Siite verschobe (Frag ufgange, Sprach gwächslet), gleitet er a sin neue Platz */
  if (bee.seen) { const p = beeAt(bee.at); bee.off = { x: bee.seen.x - p.x, y: bee.seen.y - p.y + bee.at }; }
  beeDraw(bee.at, 0);
  beeWake();
}
function beeAt(s) {
  const path = bee.path, i = Math.max(1, path.findIndex((p) => p.s >= s)), a = path[i - 1], b = path[i], long = b.s - a.s, t = Math.min(1, Math.max(0, (s - a.s) / long)), u = 1 - t;
  const on = (k) => u * u * (1 + 2 * t) * a[k] + t * u * u * long * a["d" + k] + t * t * (3 - 2 * t) * b[k] - t * t * u * long * b["d" + k];
  return { x: on("x"), y: on("y"), w: on("w") };
}
function beeDraw(s, speed) {
  const p = beeAt(s), end = Math.min(1, Math.max(0, (bee.seal - s) / 200)), away = Math.min(1, Math.max(0, (s - bee.rest) / 200)) * end, k = p.w / bee.full;
  bee.seen = { x: p.x + bee.off.x, y: p.y - s + bee.off.y };
  const x = bee.seen.x, y = bee.seen.y + Math.sin((s - bee.rest) / 70) * 7 * away;
  const over = Math.max(0, y + p.w / 2 - (bee.edge - scrollY)) * (s < bee.rest);  /* im grosse Bild luegt er hinder em Rand füre */
  const q = (s - bee.magic.from) / (bee.magic.to - bee.magic.from), wave = q > 0 && q < 1 ? Math.sin(q * Math.PI * 4) * 13 : 0;
  const lean = Math.max(-12, Math.min(12, (beeAt(s + 1).x - p.x) * speed * .02)) * away + wave;
  bee.el.classList.toggle("away", s >= bee.rest);
  bee.el.style.transform = `translate(${x - bee.full / 2}px, ${y - bee.full / 2}px) rotate(${lean}deg) scale(${k})`;
  bee.el.style.clipPath = over ? `inset(0 0 ${over / k}px)` : "";
  const wand = { x: x - p.w * .38, y: y - p.w * .14 };
  beeSharp(q, wand);
  if (speed && s > bee.rest) beeHoney(x, y, p.w, wand);
  /* Is Logo ine: d'Biene blendet us, s'Logo blendet ii */
  const logo = Math.min(1, Math.max(0, (s - bee.seal + 50) / 50)), seal = document.querySelector(".seal"), was = Number(seal.style.getPropertyValue("--logo") || 1);
  bee.el.style.opacity = 1 - logo;
  seal.style.setProperty("--logo", logo);
  if (speed > 0 && logo === 1 && was < 1) for (let i = 0; i < 10; i++) beeSpark(p.x + Math.cos(i * .63) * p.w * .72, y + Math.sin(i * .63) * p.w * .72, 16);
}
/* S'Bild vo de Laura isch zerscht verschwumme. De Honiglöffel macht's scharf, vom Zauberstab us immer wiiter. */
function beeSharp(q, wand) {
  const shot = document.querySelector(".shot");
  let blur = shot.querySelector(".blur");
  if (bee.sharp >= 1 || q >= 1) { bee.sharp = Math.max(bee.sharp, bee.path ? 1 : 0); blur?.remove(); return; }
  if (!blur) { blur = shot.querySelector("img").cloneNode(); blur.className = "blur"; blur.alt = ""; blur.removeAttribute("data-en-alt"); shot.append(blur); }
  bee.sharp = Math.max(bee.sharp, q);
  if (bee.sharp <= 0) { blur.style.maskImage = ""; return; }
  const r = shot.getBoundingClientRect(), size = bee.sharp ** 1.4 * Math.hypot(r.width, r.height) * 1.25;
  blur.style.maskImage = `radial-gradient(circle at ${wand.x - r.left + 24}px ${wand.y - r.top + 24}px, transparent ${size}px, #000 ${size + 70}px)`;
  if (q > 0 && Date.now() - bee.spark > 45) { bee.spark = Date.now(); const a = Math.random() * 6.3; beeSpark(wand.x + Math.cos(a) * 26, wand.y + Math.sin(a) * 26, 14 + Math.random() * 12); }
}
function beeSpark(x, y, size) {
  const el = document.createElement("i");
  el.className = "spark"; el.style.cssText = `left:${x}px; top:${y}px; width:${size}px; height:${size}px`;
  document.body.append(el);
  el.animate([{ transform: "translate(-50%, -50%) scale(.2)", opacity: 1 }, { transform: "translate(-50%, -50%) scale(1) rotate(40deg)", opacity: 1, offset: .35 }, { transform: "translate(-50%, 10px) scale(.3) rotate(90deg)", opacity: 0 }], { duration: 700, easing: "ease-out" }).onfinish = () => el.remove();
}
/* Flügt er nöch anere Chnopf verbii, tropft Honig druf und bliibt chläbe */
function beeHoney(x, y, w, wand) {
  for (const b of bee.buttons) {
    const t = b.t - scrollY, dx = Math.max(b.l - x, 0, x - b.r), dy = Math.max(t - y, 0, y - (b.b - scrollY));
    if (bee.honey.has(b.el) || Math.hypot(dx, dy) > w / 2 + 62) continue;
    bee.honey.add(b.el);
    const drop = document.createElement("i"), to = [b.r - 22, t];
    drop.className = "honey-drop";
    document.body.append(drop);
    drop.animate([{ transform: `translate(${wand.x}px, ${wand.y}px) scale(.5)` }, { transform: `translate(${to[0]}px, ${to[1]}px) scale(1)` }], { duration: 260, easing: "ease-in" }).onfinish = () => {
      drop.remove();
      b.el.classList.add("honey", "fresh");
      setTimeout(() => b.el.classList.remove("fresh"), 1200);
    };
  }
}
function beeStep(time) {
  bee.frame = 0;
  if (!bee.path) return;
  const dt = Math.min(.05, (time - bee.last) / 1000 || .016), before = bee.at;
  bee.last = time;
  bee.at += (scrollY - bee.at) * (1 - Math.exp(-dt / .08));  /* ganz churz hinedrii, das macht's weich */
  for (const k of ["x", "y"]) bee.off[k] *= Math.exp(-dt / .15);
  const still = Math.abs(scrollY - bee.at) < .3 && Math.hypot(bee.off.x, bee.off.y) < .5;
  if (still) { bee.at = scrollY; bee.off = { x: 0, y: 0 }; }
  beeDraw(bee.at, still ? 0 : (bee.at - before) / dt);
  if (!still) bee.frame = requestAnimationFrame(beeStep);
}
function beeWake() { if (!bee.frame && bee.path) { bee.last = 0; bee.frame = requestAnimationFrame(beeStep); } }
addEventListener("scroll", beeWake, { passive: true });
addEventListener("resize", beeMeasure);
new ResizeObserver(beeMeasure).observe($("home"));
matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", beeMeasure);

document.querySelector(".menu-btn").innerHTML = icon("menu", 23);
setLang(lang);
navigate(true);
loadSettings();
/* Chunt öpper nach ere Wiili zrugg uf d'Siite, chönd Sorte, Täg oder Pause gänderet ha */
document.addEventListener("visibilitychange", () => { if (!document.hidden && !state.sending && Date.now() - loaded > 60000) loadSettings(); });
