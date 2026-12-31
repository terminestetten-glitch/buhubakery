/* BuhuBakery Admin. Texte vo Chunde chömed immer als reine Text uf d'Siite (nie als HTML). */
const $ = (id) => document.getElementById(id);
const COOKIES = [["oreo", "Neo Cookies", "neo-cookies"], ["lotus", "Lotus (Biscoff)", "lotus-biscoff-cookie"], ["ovoclassic", "Ovomaltine Classic", "ovomaltine-classic-cookie"], ["ovonoir", "Ovomaltine Noir", "ovomaltine-noir-cookie"], ["cinnamon", "Cinnamon Dream", "cinnamon-dream-cookie"]];
const DAYS = ["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunschtig", "Friitig", "Samschtig"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "Auguscht", "Septämber", "Oktober", "Novämber", "Dezämber"];
const STATES = [["open", "Abhole"], ["coffee", "Mit Kafi"], ["closed", "Zue"]];
const STATUS = { new: "Neu", confirmed: "Bstätigt", done: "Abgholt", cancelled: "Abgseit" };
const DEFAULTS = { week: ["coffee", "open", "open", "open", "open", "open", "open"], days: {}, leadDays: 2, paused: false, pausedText: "", pausedTextEn: "", soldOut: [], comingSoon: ["Toblerone Brownie"], limitOn: false, dayLimit: 40 };
const SIZES = [[64, "Mocke"], [25, "Zwei Biss"], [15, "Ein Biss"]];   // gliich wie COOKIE_SIZES in shop.js
const BIG = 18;         // ab so vill Cookies mues d'Laura d'Bstellig zerscht aanäh. Gliich wie in shop.js und shop.sql
/* Priis zum Nahrächne, gliich wie zoberscht i shop.js: bi neue Priis au da ändere. */
const PRICES = { size: { Mocke: 5, "Zwei Biss": 2, "Ein Biss": 1.5 }, discount: { 4: 0, 6: .08, 12: .12, 18: .12, 24: .12, 36: .12 }, melt: .5, wrap: .5,
  extra: { Cappuccino: 4.8, Espresso: 3.5, "Kaffee Crème": 4 }, pack: { "Papiertüte": () => 0, "Schöni Verpackig": (n) => (n >= 30 ? 2.5 : n > 9 ? 1 : .5), "Gschänk-Box": () => 2.5 } };
const LIMIT_MIN = 18;   // gliich wie shop_day_limit() in shop.sql

let settings = DEFAULTS, secret = {}, open = [], past = null, view = "open", month = null, picked = null;

/* --- Chliini Hälfer --- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else if (k in n && k !== "list") n[k] = v;
    else n.setAttribute(k, v);
  }
  n.append(...kids.filter((k) => k !== null && k !== undefined && k !== false));
  return n;
}
const ICONS = {
  coffee: ["M10 2v2M14 2v2M6 2v2", "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"],
  check: ["M20 6 9 17l-5-5"], down: ["m6 9 6 6 6-6"], copy: ["M10 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2", "M4 16a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2"],
  x: ["M18 6 6 18M6 6l12 12"], plus: ["M5 12h14M12 5v14"], minus: ["M5 12h14"], alert: ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20M12 8v4M12 16h.01"],
  mail: ["M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2", "m22 7-10 6L2 7"],
  phone: ["M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2"],
};
function icon(name, size = 18) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  for (const [k, v] of Object.entries({ class: "i", width: size, height: size, viewBox: "0 0 24 24", "aria-hidden": "true" })) svg.setAttribute(k, v);
  for (const d of ICONS[name]) { const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", d); svg.append(p); }
  return svg;
}
const chf = (n) => "CHF\u00a0" + Number(n).toFixed(2);
const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const toDate = (k) => new Date(k + "T00:00:00");
const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Zurich", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const nice = (k) => { const d = toDate(k); return `${DAYS[d.getDay()]}, ${d.getDate()}. ${MONTHS[d.getMonth()]}`; };
const list = (v) => (Array.isArray(v) ? v : []);
const dayState = (k) => settings.days[k] ?? settings.week[toDate(k).getDay()];

let toastTimer;
function toast(text, bad = false) {
  clearTimeout(toastTimer);
  $("toast").textContent = text;
  $("toast").classList.toggle("bad", bad);
  toastTimer = setTimeout(() => { $("toast").textContent = ""; }, bad ? 6000 : 2500);
}
/* Macht öppis i de Datebank. Gaht's schief, seit's d'Siite und nüt wird als gspeicheret aazeigt. */
async function run(job, done) {
  try { await job(); if (done) toast(done); return true; }
  catch (e) { console.error(e); toast("Das het nöd klappt. Probier’s nomal.", true); return false; }
}
/* Zeichnet öppis neu und git de Fokus em gliiche Fäld oder Chnopf zrugg */
function keepFocus(box, draw) {
  const all = () => [...box.querySelectorAll("button, input, textarea, select, a")], was = document.activeElement, i = all().indexOf(was);
  const name = (n) => n.dataset.key || n.id || n.getAttribute("aria-label") || n.textContent;
  draw();
  if (i < 0 || document.activeElement === was) return;
  (all().find((n) => name(n) === name(was) && !n.disabled) || all().slice(0, i + 1).reverse().find((n) => !n.disabled))?.focus({ preventScroll: true });
}
/* Eis nach em andere, und immer uf em neuschte Stand us de Datebank: susch überschriibt en schnälle Tipp oder es zweits Grät öppis.
   `patch` isch es Objekt oder e Funktion, wo us em aktuelle Stand d'Änderig macht. */
let saving = Promise.resolve();
function save(patch) {
  return (saving = saving.then(() => run(async () => {
    const now = { ...DEFAULTS, ...await daten.settings() }, next = { ...now, ...(typeof patch === "function" ? patch(now) : patch) };
    await daten.saveSettings(next);
    settings = next;
  }, "Gspeicheret")));
}
const seg = (label, options, value, pick) => el("div", { className: "seg", role: "group", "aria-label": label },
  ...options.map(([id, text]) => el("button", { type: "button", "aria-pressed": String(id === value), onclick: () => pick(id) }, text)));

const toggle = (text, checked, set, pic, key = text) => el("label", { className: "tog" }, pic ? el("img", { src: `../assets/cookies/${pic}.webp`, alt: "", width: 396, height: 396 }) : null, el("b", { className: "grow" }, text),
  el("input", { type: "checkbox", role: "switch", checked, "data-key": `sw-${key}`, onchange: (e) => set(e.target.checked) }), el("span", { className: "sw", "aria-hidden": "true" }));

/* --- Nur für de Admin: Adrässe, TWINT-Nummere, Haken vom Back-Tisch --- */
let telling = Promise.resolve();
function tell(change) {   // `change` macht us em alte Stand de neu. Vor em Spichere wird frisch gläse, falls no es anders Grät offe isch.
  return (telling = telling.then(async () => {
    const ok = await run(async () => { const next = change(await daten.private()); await daten.savePrivate(next); secret = next; });
    renderOrders();
    return ok;
  }));
}

/* --- Bstellige --- */
/* E kaputti Bstellig dörf nie de ganz Admin blockiere */
const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
const objects = (v) => list(v).filter((x) => x && typeof x === "object" && !Array.isArray(x));
const clean = (orders) => orders.map((o) => { const it = obj(o.items); return { ...o, name: String(o.name || "?"), contact: String(o.contact || ""), note: String(o.note || ""), items: { ...it, bags: objects(it.bags).map((b) => ({ ...b, size: String(b.size ?? ""), lines: objects(b.lines) })), extras: objects(it.extras) } }; });
/* Was söll d'Bstellig choschte? NaN, wenn öppis Unbekannts drin isch. De Priis i de Bstellig chunt vom Grät vo de Chundin. */
function rightPrice(o) {
  const n = cookies(o), round = (v) => Math.round(v * 20 + 1e-6) / 20;
  const bags = o.items.bags.reduce((sum, b) => {
    const c = count(b), size = PRICES.size[b.size], melt = b.lines.reduce((m, l) => m + (l.melt ? Number(l.n) || 0 : 0), 0);
    return sum + round(c * size * (1 - (PRICES.discount[c - (b.size === "Ein Biss" ? 1 : 0)] ?? NaN))) + melt * PRICES.melt;
  }, 0);
  return o.items.extras.reduce((sum, x) => {
    const text = String(x.text), cup = text.match(/^(\d+)× (.+)$/);
    if (cup) return sum + cup[1] * PRICES.extra[cup[2]];
    if (text in PRICES.pack) return sum + PRICES.pack[text](n);
    if (text === "Jede Cookie einzeln schön verpackt") return sum + n * PRICES.wrap;
    return /Becher$/.test(text) ? sum : NaN;
  }, bags);
}
function priceNote(o) {
  if (o.paid || (o.status !== "new" && o.status !== "confirmed")) return null;
  const should = rightPrice(o);
  if (Math.abs(should - o.total) < .011) return null;
  return el("p", { className: "msg bad" }, icon("alert"), Number.isNaN(should) ? "Bitte lueg de Priis nah, bevor d’bstätigsch." : `De Priis stimmt nöd: Es sött ${chf(should)} sii.`);
}
const count = (b) => list(b.lines).reduce((n, l) => n + (Number(l.n) || 0), 0);
const cookies = (o) => list(o.items.bags).reduce((n, b) => n + count(b), 0);
const isAsk = (o) => o.status === "new" && cookies(o) >= BIG;
const many = (n) => `${n} ${n === 1 ? "Bstellig" : "Bstellige"}`;
const onDay = (k) => open.filter((o) => o.pickup_date === k);
const load = (k) => onDay(k).reduce((n, o) => n + cookies(o), 0);

/* Was mues a dem Tag bache si? Ei Ziile pro Sorte, ei Spalte pro Grössi. */
function bakeRows(orders) {
  const rows = new Map(), used = new Set();
  orders.forEach((o) => list(o.items.bags).forEach((b) => list(b.lines).forEach((l) => {
    const n = Number(l.n) || 0, size = String(b.size), name = String(l.name);
    if (!n) return;
    if (!rows.has(name)) rows.set(name, { name, all: new Map(), melt: new Map() });
    const row = rows.get(name), add = (m) => m.set(size, (m.get(size) || 0) + n);
    used.add(size); add(row.all);
    if (l.melt) add(row.melt);
  })));
  const known = SIZES.map((g) => g[1]), order = COOKIES.map((c) => c[1]), at = (all, x) => (all.includes(x) ? all.indexOf(x) : 99);
  return { sizes: [...used].sort((x, y) => at(known, x) - at(known, y)), rows: [...rows.values()].sort((x, y) => at(order, x.name) - at(order, y.name)) };
}
function bakeTable(k, orders) {
  const asked = orders.filter(isAsk), { sizes, rows } = bakeRows(orders.filter((o) => !isAsk(o)));
  const fresh = orders.filter((o) => o.status === "new" && !isAsk(o)).reduce((n, o) => n + cookies(o), 0);
  const total = rows.reduce((n, row) => n + [...row.all.values()].reduce((x, y) => x + y, 0), 0);
  const hint = (text) => el("p", { className: "msg" }, icon("alert"), text);
  if (!total && !asked.length) return null;
  return el("section", { className: "card bake" },
    el("div", { className: "head" }, el("h3", { className: "t-3" }, "Zum Bache"), el("b", { className: "t-3 tnum" }, `${total} Cookies`)),
    total ? el("table", {},
      el("thead", {}, el("tr", {}, el("th", { scope: "col" }, el("span", { className: "sr" }, "Sorte")), ...sizes.map((z) => el("th", { scope: "col" }, z)), el("th", { scope: "col" }, el("span", { className: "sr" }, "Bache")))),
      el("tbody", {}, ...rows.map((row) => {
        // De Haken merkt sich, wie vill bache sind. Chunt no e Bstellig drzue, gaht er wäg und me gseht, wie vill scho da sind.
        const done = secret.baked?.[k]?.[row.name], ready = done && [...row.all].every(([z, n]) => (done[z] || 0) >= n);
        const there = done && !ready ? Object.values(done).reduce((x, y) => x + y, 0) : 0, pic = COOKIES.find((c) => c[1] === row.name)?.[2];
        return el("tr", { className: ready ? "ready" : "" },
          el("th", { scope: "row" }, el("div", {}, pic ? el("img", { src: `../assets/cookies/${pic}.webp`, alt: "", width: 396, height: 396 }) : null,
            el("span", {}, row.name, row.melt.size ? el("span", { className: "small" }, `Soft Melt: ${sizes.filter((z) => row.melt.has(z)).map((z) => (sizes.length > 1 ? `${row.melt.get(z)} ${z}` : row.melt.get(z))).join(", ")}`) : null, there ? el("span", { className: "small" }, `${there} scho bache`) : null))),
          ...sizes.map((z) => el("td", { className: "num tnum" + (row.all.has(z) ? "" : " none") }, String(row.all.get(z) || "–"))),
          el("td", {}, el("label", { className: "tick" }, el("input", { type: "checkbox", checked: Boolean(ready), "aria-label": `${row.name} isch bache`, "data-key": `bake-${k}-${row.name}`,
            onchange: (e) => { const on = e.target.checked; tell((d) => {
              const baked = Object.fromEntries(Object.entries(d.baked || {}).filter(([day]) => !day || day >= today() || day === k)), day = { ...baked[k] };
              if (on) day[row.name] = Object.fromEntries(row.all); else delete day[row.name];
              return { ...d, baked: { ...baked, [k]: day } };
            }); } }), el("span", { "aria-hidden": "true" }, icon("check", 26)))));
      }))) : null,
    fresh ? hint(fresh === total ? `${total === 1 ? "De Cookie isch" : `Alli ${total} Cookies sind`} no nöd bstätigt.` : `${fresh} drvo ${fresh === 1 ? "isch" : "sind"} no nöd bstätigt.`) : null,
    ...asked.map((o) => hint(`Ohni d’Aafrag vo ${o.name} (${cookies(o)} Cookies).`)));
}

const isMail = (o) => o.contact.includes("@");
const phoneOf = (o) => { const n = o.contact.replace(/[^\d+]/g, ""); return n.length < 9 ? "" : n; };
const mailLink = (o, text) => `mailto:${encodeURIComponent(o.contact)}?subject=${encodeURIComponent(`${o.items.lang === "en" ? "Your order" : "Dini Bstellig"} ${o.id} – BuhuBakery`)}&body=${encodeURIComponent(text)}`;
function contactLink(o) {
  if (isMail(o)) return el("a", { className: "link", href: mailLink(o, "") }, icon("mail"), el("span", {}, o.contact));
  return phoneOf(o) ? el("a", { className: "link", href: "tel:" + phoneOf(o) }, icon("phone"), el("span", {}, o.contact)) : el("span", { className: "link" }, o.contact);
}

/* D'Nachricht a d'Chundin, i irere Sprach */
const GAPS = ["[TWINT-Nummere]", "[Adrässe]"];
function message(o, kind) {
  const en = o.items.lang === "en", name = o.name.trim().split(/\s+/)[0], n = cookies(o), sum = chf(o.total), twint = secret.twint || GAPS[0], place = secret.address || GAPS[1];
  const day = o.pickup_date && (en ? toDate(o.pickup_date).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }) : nice(o.pickup_date));
  if (kind === "no") return en ? `Hi ${name}, thank you for your order ${o.id}. I’m sorry, I can’t manage it${day ? ` for ${day}` : ""}. Would another day work for you? Best wishes, Laura`
    : `Hoi ${name}, merci für dini Bstellig ${o.id}. Leider schaff ich si${day ? ` am ${day}` : ""} nöd. Gieng’s der au amene andere Tag? Liebi Grüess, Laura`;
  return en ? [`Hi ${name}, thank you for your order ${o.id}!`, day ? `Your ${n} cookies will be ready on ${day}.` : `Your ${n} cookies will be ready on the date you asked for.`, o.paid ? "" : `Please pay ${sum} by TWINT to ${twint} beforehand.`, `The pickup address is ${place}.`, "What time suits you?", "Best wishes, Laura"].filter(Boolean).join(" ")
    : [`Hoi ${name}, merci für dini Bstellig ${o.id}!`, day ? `Dini ${n} Cookies sind am ${day} parat.` : `Dini ${n} Cookies sind a dem Datum parat, wo du gschribe hesch.`, o.paid ? "" : `Bitte zahl ${sum} im Vorus per TWINT a ${twint}.`, `Abhole chasch si da: ${place}.`, "Wänn chunsch öppe verbii?", "Liebi Grüess, Laura"].filter(Boolean).join(" ");
}
function openMessage(o, kind) {
  const box = $("sheet"), text = el("textarea", { className: "field", id: "message", rows: 7, value: message(o, kind), "aria-label": "Nachricht" });
  const send = el("a", { className: "btn main wide" }, icon(isMail(o) ? "mail" : "phone", 22), isMail(o) ? "Mail ufmache" : "SMS ufmache");
  const missing = el("div", { className: "missing" }, el("p", { className: "msg bad" }, "Es fählt no d’Adrässe oder d’TWINT-Nummere."),
    el("button", { type: "button", className: "link", onclick: () => { box.close(); tab("settings"); $(secret.twint ? "address" : "twint").focus(); } }, "Eimal iiträge, denn isch si immer drin"));
  const show = () => {
    const gap = GAPS.some((g) => text.value.includes(g));
    missing.hidden = !gap;
    send.hidden = gap || !(isMail(o) || phoneOf(o));
    send.href = isMail(o) ? mailLink(o, text.value) : `sms:${phoneOf(o)}?&body=${encodeURIComponent(text.value)}`;
  };
  text.addEventListener("input", show); show();
  box.replaceChildren(
    el("div", { className: "head" }, el("h2", { className: "t-2", id: "sheet-title", tabIndex: -1 }, kind === "no" ? "Abgseit" : "Bstätigt"), el("button", { type: "button", className: "round plain", "aria-label": "Zuemache", onclick: () => box.close() }, icon("x", 24))),
    el("p", { className: "meta" }, `Nachricht für ${o.name}, ${o.contact}`), text, missing, send,
    el("button", { type: "button", className: "btn wide", onclick: async (e) => {
      const b = e.currentTarget;
      try { await navigator.clipboard.writeText(text.value); b.lastChild.textContent = "Kopiert"; } catch { text.focus(); text.select(); }
    } }, icon("copy", 22), el("span", {}, "Kopiere")));
  box.showModal();
  $("sheet-title").focus();
}
$("sheet").addEventListener("click", (e) => { if (e.target === $("sheet")) $("sheet").close(); });

async function change(o, patch, text) {
  try { await daten.updateOrder(o.id, patch, o); }
  catch (e) {
    console.error(e);
    if (e.message !== "nothing_changed") { toast("Das het nöd klappt. Probier’s nomal.", true); return false; }
    await refresh();
    if (past) past = clean(await daten.pastOrders().catch(() => []));
    renderOrders();
    toast("Die Bstellig isch uf eme andere Grät gänderet worde. Jetzt gsehsch de neu Stand.", true);
    return false;
  }
  if (text) toast(text);
  Object.assign(o, patch);
  const all = [...open.filter((x) => x.id !== o.id), o, ...(past || []).filter((x) => x.id !== o.id)];
  open = all.filter((x) => x.status === "new" || x.status === "confirmed");
  if (past) past = all.filter((x) => x.status === "done" || x.status === "cancelled").sort((a, b) => b.id - a.id);
  renderOrders(); renderCalendar();
  return true;
}
const confirmOrder = async (o) => { if (await change(o, { status: "confirmed" })) openMessage(o, "yes"); };
const cancelOrder = async (o) => { if (await change(o, { status: "cancelled" })) { shown.delete(o.id); openMessage(o, "no"); } };
/* Zweimal tippe statt es Fänschter: z'erscht fragt de Chnopf nah. */
function sure(text, ask, job) {
  let armed = 0;
  return el("button", { type: "button", className: "btn", onclick: (e) => {
    if (armed) { if (Date.now() - armed > 700) job(); return; }   // en Doppeltipp isch kei Bestätigung
    const b = e.currentTarget;
    armed = Date.now(); b.textContent = ask; b.classList.add("hot");
    setTimeout(() => { armed = 0; b.textContent = text; b.classList.remove("hot"); }, 8000);
  } }, text);
}
const step = (o, text, job) => el("button", { type: "button", className: "btn main", "data-key": `step-${o.id}`, "aria-label": `${text}: ${o.name}`, onclick: job }, text);
/* De eint nächscht Schritt vo re Bstellig */
function nextStep(o) {
  if (isAsk(o)) return step(o, "Aanäh", () => confirmOrder(o));
  if (o.status === "new") return step(o, "Bstätige", () => confirmOrder(o));
  if (o.status !== "confirmed") return null;
  if (!o.paid) return step(o, "Isch zahlt", () => change(o, { paid: true }, "Zahlt"));
  return !o.pickup_date || o.pickup_date <= today() ? step(o, "Isch abgholt", () => change(o, { status: "done" }, "Abgholt")) : null;
}
function tagOf(o) {
  const [text, look] = isAsk(o) ? ["Aafrag", "hot"] : o.status === "new" ? ["Neu", "hot"] : o.status !== "confirmed" ? [STATUS[o.status], ""] : o.paid ? ["Zahlt", "good"] : ["No nöd zahlt", "owe"];
  return el("span", { className: "tag " + look }, text);
}
const shown = new Set();   // ufklappti Bstellige
function row(o) {
  const it = o.items, isOpen = o.status === "new" || o.status === "confirmed", more = shown.has(o.id);
  const extras = list(it.extras).filter((x) => x.price).map((x) => String(x.text));
  const lines = [];
  if (more) {
    list(it.bags).forEach((b) => {
      lines.push(el("li", { className: "line" }, el("b", {}, `Tüte mit ${count(b)} Cookies, ${b.size}`), el("span", { className: "tnum" }, Number(b.price || 0).toFixed(2))));
      list(b.lines).forEach((l) => lines.push(el("li", { className: "sub" }, `${l.n}× ${l.name}${l.melt ? ", Soft Melt" : ""}`)));
    });
    list(it.extras).forEach((x) => lines.push(el("li", { className: "line" }, el("span", {}, String(x.text)), x.price ? el("span", { className: "tnum" }, Number(x.price).toFixed(2)) : null)));
  }
  const flip = () => { if (more) shown.delete(o.id); else shown.add(o.id); renderOrders(); };
  const next = nextStep(o);
  return el("li", { className: "order" },
    el("div", { className: "top" },
      el("button", { type: "button", className: "who", "aria-expanded": String(more), "data-key": `order-${o.id}`, onclick: flip },
        el("span", { className: "name" }, el("b", {}, o.name), el("span", { className: "state" }, tagOf(o), icon("down", 20))),
        el("span", { className: "meta" }, [`${cookies(o)} Cookies`, ...extras].join(", ")),
        el("span", { className: "meta tnum" }, chf(o.total), view === "past" && o.pickup_date ? `, ${nice(o.pickup_date)}` : ""),
        o.note && !more ? el("b", { className: "wish" }, o.note) : null),
      next ? el("div", { className: "do" }, isAsk(o) ? sure("Absäge", "Sicher?", () => cancelOrder(o)) : null, next) : null),
    priceNote(o),
    more ? el("div", { className: "details" },
      contactLink(o), el("p", { className: "small" }, `Nr. ${o.id}, bstellt am ${new Date(o.created_at).toLocaleString("de-CH", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}${it.lang === "en" ? ", uf Änglisch" : ""}`),
      el("ul", {}, ...lines),
      o.note ? el("p", { className: "note" }, o.note) : null,
      el("p", { className: "line sum t-4" }, "Total", el("span", { className: "tnum" }, chf(o.total))),
      toggle("Zahlt", o.paid, (paid) => change(o, { paid }, "Gspeicheret").then((ok) => ok || renderOrders())),
      o.status === "cancelled" && o.paid ? el("p", { className: "note" }, "Scho zahlt, aber abgseit. Wenn s Gäld zrugg isch, nimm da de Haken wäg, dänn stimmt au d Buechhaltig.") : null,
      el("div", { className: "acts" },
        isOpen && !isAsk(o) ? sure("Absäge", "Sicher absäge?", () => cancelOrder(o)) : null,
        o.status === "confirmed" ? el("button", { type: "button", className: "btn", onclick: () => openMessage(o, "yes") }, "Nachricht") : null,
        o.status === "confirmed" && !(next && o.paid) ? sure("Isch abgholt", o.paid ? "Scho abgholt?" : "Ohni Zahlig?", () => change(o, { status: "done" }, "Abgholt")) : null,
        isOpen ? null : sure("Lösche", "Für immer?", async () => {
          if (await run(() => daten.deleteOrder(o.id), "Glöscht")) { past = past.filter((x) => x.id !== o.id); renderOrders(); }
        }),
        isOpen ? null : el("button", { type: "button", className: "btn", onclick: () => change(o, { status: "confirmed" }, "Wieder offe") }, "Wieder ufmache"))) : null);
}
const rows = (orders) => el("ul", { className: "card orders" }, ...orders.map(row));
function renderOrders() {
  const focus = document.activeElement?.dataset?.key;
  const fresh = open.filter((o) => o.status === "new").length;
  $("new-count").textContent = fresh || "";
  document.title = (fresh ? `(${fresh}) ` : "") + "Admin – BuhuBakery";
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  drawOrders($("orders"));
  // S'Neuzeichne nimmt de Fokus wäg: zrugg uf de gliich Chnopf, susch uf d'Bstellig
  if (focus) (document.querySelector(`[data-key="${CSS.escape(focus)}"]`) || document.querySelector(`[data-key="${CSS.escape(focus.replace("step", "order"))}"]`))?.focus({ preventScroll: true });
}
function drawOrders(box) {
  if (view === "past") {
    box.replaceChildren(pastFailed ? el("div", { className: "card empty" }, el("p", {}, "Die erledigte Bstellige chönd grad nöd glade werde."), el("button", { type: "button", className: "link", onclick: loadPast }, "Nomal probiere")) : past === null ? el("p", {}, "Lade …") : past.length ? rows(past) : el("p", { className: "card empty" }, "No nüt erledigt."));
    return;
  }
  if (!open.length) { box.replaceChildren(el("p", { className: "card empty" }, "Kei offni Bstellige. Neui erschiined da vo sälber.")); return; }
  const groups = new Map();
  [...open].sort((a, b) => (a.pickup_date || "9").localeCompare(b.pickup_date || "9") || a.id - b.id)
    .forEach((o) => { const k = o.pickup_date || ""; groups.set(k, [...(groups.get(k) || []), o]); });
  box.replaceChildren(...[...groups].map(([k, orders]) => {
    const late = k && k < today(), info = settings.limitOn && k ? `${load(k)} vo ${settings.dayLimit} Cookies` : many(orders.length);
    return el("div", { className: "day" },
      el("div", { className: "day-head" }, el("h2", { className: "t-2" }, k ? nice(k) : "Datum no offe"),
        el("span", { className: late ? "msg bad" : "meta" }, late ? "Scho verbii" : k === today() ? `Hüt, ${info}` : info)),
      el("div", { className: "desk" }, bakeTable(k, orders), rows(orders)));
  }));
}
let pastFailed = false;
async function loadPast() {
  pastFailed = false; renderOrders();
  const ok = await run(async () => { past = clean(await daten.pastOrders()); });
  pastFailed = !ok && !past; renderOrders();
}
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", () => {
  view = b.dataset.view;
  if (view === "past") loadPast(); else renderOrders();
}));

/* --- Kaländer --- */
let weekday = 1;
function renderCalendar() { keepFocus(document.querySelector('[data-panel="calendar"]'), drawCalendar); }
function drawCalendar() {
  const now = today(), first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  $("month-title").textContent = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
  $("month-back").disabled = key(first) <= now;
  const cells = [1, 2, 3, 4, 5, 6, 0].map((d) => el("span", { className: "small" }, ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d]));
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(el("span"));
  for (let d = 1; d <= days; d++) {
    const k = key(new Date(month.getFullYear(), month.getMonth(), d)), st = dayState(k), n = onDay(k).length, full = settings.limitOn && st !== "closed" && load(k) >= settings.dayLimit;
    cells.push(el("button", { type: "button", className: "cal-day " + st, disabled: k < now, "data-day": k, "aria-pressed": String(k === picked),
      "aria-label": `${nice(k)}: ${STATES.find((s) => s[0] === st)[1]}${n ? `, ${many(n)}` : ""}${full ? ", voll" : ""}`,
      onclick: () => { picked = k; renderCalendar(); document.querySelector(`[data-day="${k}"]`).focus(); } }, el("b", { className: "tnum" }, String(d)), full ? el("span", { className: "small" }, "Voll") : st === "coffee" ? icon("coffee", 15) : st === "closed" ? icon("x", 15) : null, n ? el("span", { className: "badge" }, String(n)) : null));
  }
  $("month").replaceChildren(...cells);

  const n = onDay(picked).length, st = dayState(picked);
  $("day").replaceChildren(el("h2", { className: "t-3" }, nice(picked)),
    seg("Was gilt a dem Tag?", STATES, st, async (id) => {
      const k = picked;
      await save((s) => {
        const days = Object.fromEntries(Object.entries(s.days).filter(([d]) => d >= today()));   // alti Täg ufruume
        if (id === s.week[toDate(k).getDay()]) delete days[k]; else days[k] = id;
        return { days };
      });
      renderCalendar();
    }),
    el("p", { className: "meta" }, st === "closed" ? "A dem Tag chan niemer abhole." : st === "coffee" ? "Chunde chönd Cookies abhole und Kafi bstelle." : "Chunde chönd Cookies abhole, ohni Kafi."),
    n ? el("p", { className: st === "closed" ? "msg bad" : "meta" }, st === "closed" && icon("alert"), st === "closed" ? `Achtung: ${n} ${n === 1 ? "Bstellig isch" : "Bstellige sind"} scho für dä Tag. Mäld dich bi dene Chunde.` : `${many(n)} für dä Tag${settings.limitOn ? `: ${load(picked)} vo ${settings.dayLimit} Cookies` : ""}.`) : "");

  const hit = open.filter((o) => o.pickup_date >= now && toDate(o.pickup_date).getDay() === weekday && dayState(o.pickup_date) === "closed");
  $("week").replaceChildren(
    el("div", { className: "tiles", role: "group", "aria-label": "Wuchetag" }, ...[1, 2, 3, 4, 5, 6, 0].map((d) => {
      const state = settings.week[d];
      return el("button", { type: "button", className: "cal-day " + state, "aria-pressed": String(d === weekday), "aria-label": `${DAYS[d]}: ${STATES.find((s) => s[0] === state)[1]}`, "data-weekday": d,
        onclick: () => { weekday = d; renderCalendar(); document.querySelector(`[data-weekday="${d}"]`).focus(); } }, el("b", {}, ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d]), state === "coffee" ? icon("coffee", 15) : state === "closed" ? icon("x", 15) : null);
    })),
    el("p", { className: "t-4" }, `Jede ${DAYS[weekday]}`),
    seg(`Jede ${DAYS[weekday]}`, STATES, settings.week[weekday], async (id) => {
      const d = weekday;
      await save((s) => ({ week: s.week.map((x, i) => (i === d ? id : x)) })); renderCalendar();
    }), hit.length ? el("p", { className: "msg bad" }, icon("alert"), `Achtung: ${many(hit.length)} für en ${DAYS[weekday]}, wo jetzt zue isch (${[...new Set(hit.map((o) => nice(o.pickup_date).split(", ")[1]))].join(", ")}). Mäld dich bi dene Chunde.`) : "");
}
$("month-back").addEventListener("click", () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); renderCalendar(); });
$("month-next").addEventListener("click", () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); renderCalendar(); });

/* --- Iistellige --- */
let keys = [];
function renderSettings() { keepFocus($("settings"), drawSettings); }
function drawSettings() {
  const store = (key) => async (value) => { await save(typeof value === "function" ? (s) => ({ [key]: value(s[key]) }) : { [key]: value }); renderSettings(); renderOrders(); renderCalendar(); };
  const pausedText = el("textarea", { className: "field", rows: 2, id: "paused-text", maxLength: 200, value: settings.pausedText, onchange: (e) => save({ pausedText: e.target.value.trim() }), placeholder: "z. B. Ich bin i de Ferie. Ab em 10. Januar bach ich wieder." });
  const pausedEn = el("textarea", { className: "field", rows: 2, id: "paused-text-en", maxLength: 200, value: settings.pausedTextEn, onchange: (e) => save({ pausedTextEn: e.target.value.trim() }), placeholder: "z. B. Back on 10 January." });
  const soon = el("textarea", { className: "field", rows: 3, id: "soon", value: settings.comingSoon.join("\n"), onchange: (e) => save({ comingSoon: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) }) });
  const lead = settings.leadDays, setLead = store("leadDays"), setOut = store("soldOut");
  const box = (title, ...kids) => el("div", { className: "card" }, el("h2", { className: "t-3" }, title), ...kids);
  const limit = settings.dayLimit, setLimit = store("dayLimit");
  const own = (id, label, placeholder, more = {}) => el("label", {}, el("b", {}, label), el("input", { className: "field", id, maxLength: 200, autocomplete: "off", value: secret[id] || "", placeholder, ...more,
    onchange: async (e) => { const value = e.target.value.trim(); if (await tell((d) => ({ ...d, [id]: value }))) toast("Gspeicheret"); } }));
  $("settings").replaceChildren(
    box("Bstellige aanäh",
      toggle(settings.paused ? "De Shop macht Pause" : "De Shop isch offe", !settings.paused, (on) => store("paused")(!on), null, "paused"),
      settings.paused ? el("label", {}, el("b", {}, "Was sölled d’Chunde läse?"), pausedText) : null,
      settings.paused ? el("label", {}, el("b", {}, "S’Gliich uf Änglisch"), el("span", { className: "small" }, " Freiwillig. Susch gsehnd alli dä Text obe."), pausedEn) : null,
      el("div", { className: "row" }, el("div", { className: "grow" }, el("b", {}, "Vorlaufziit"), el("p", { className: "small" }, "So vill Täg im Vorus mues mer mindeschtens bstelle.")),
        el("div", { className: "stepper" }, el("button", { type: "button", "aria-label": "En Tag weniger", disabled: lead <= 1, onclick: () => setLead((n) => Math.max(1, n - 1)) }, icon("minus", 20)),
          el("b", { "aria-live": "polite" }, String(lead)), el("button", { type: "button", "aria-label": "En Tag meh", disabled: lead >= 14, onclick: () => setLead((n) => Math.min(14, n + 1)) }, icon("plus", 20)))),
      toggle("Limit pro Tag", settings.limitOn, store("limitOn")),
      settings.limitOn ? el("div", { className: "row" }, el("div", { className: "grow" }, el("b", {}, "Höchschtens"), el("p", { className: "small" }, "Isch de Tag voll, staht im Shop «Voll».")),
        el("div", { className: "stepper" }, el("button", { type: "button", "aria-label": "Zwei Cookies weniger", disabled: limit <= LIMIT_MIN, onclick: () => setLimit((n) => Math.max(LIMIT_MIN, n - 2)) }, icon("minus", 20)),
          el("b", { "aria-live": "polite" }, `${limit} Cookies`), el("button", { type: "button", "aria-label": "Zwei Cookies meh", disabled: limit >= 300, onclick: () => setLimit((n) => Math.min(300, n + 2)) }, icon("plus", 20)))) : null),
    box("Für d’Bstätigung", el("p", { className: "meta" }, "Staht i de Nachricht, wo du nach em Bstätige schicksch. Im Shop gseht’s niemer."),
      own("twint", "TWINT-Nummere", "079 …", { type: "tel" }), own("address", "Adrässe zum Abhole", "Strass, Nummere, Ort")),
    box("Sorte", el("p", { className: "meta" }, "Schalt us, was grad uusverchauft isch."),
      ...COOKIES.map(([id, name, pic]) => toggle(name, !settings.soldOut.includes(id), (on) => setOut((out) => [...out.filter((x) => x !== id), ...(on ? [] : [id])]), pic))),
    box("Bald neu", el("label", {}, el("span", { className: "meta" }, "Pro Ziile ei Sorte. Läär heisst: Im Shop staht nüt."), soon)),
    box("Aamäldig",
      ...(keys.length ? keys.map((k) => el("div", { className: "row" }, el("span", { className: "grow" }, `${k.friendly_name || "Passkey"}, sit ${new Date(k.created_at).toLocaleDateString("de-CH")}`),
        keys.length > 1 ? sure("Entferne", "Sicher?", async () => { await run(() => daten.removePasskey(k.id), "Entfernt"); await loadKeys(); }) : null)) : [el("p", { className: "meta" }, "No kei Passkey iigrichtet.")]),
      el("div", { className: "acts" }, el("button", { type: "button", className: "btn", onclick: async () => { await daten.logout(); location.reload(); } }, "Abmälde"),
        el("button", { type: "button", className: "btn", onclick: addPasskey }, keys.length ? "No es Grät" : "Passkey iirichte"))));
}
async function loadKeys() {
  const ok = await run(async () => { keys = (await daten.passkeys()) || []; });
  $("passkey-tip").hidden = !ok || keys.length > 0;
  renderSettings();
}
async function addPasskey() {
  if (await run(() => daten.addPasskey(), "Passkey isch parat")) await loadKeys();
}
document.querySelector("[data-add-passkey]").addEventListener("click", addPasskey);

/* --- Rezept --- */
/* D'Rezept stönd nur i de Datebank, nie da im Code: s'Repo und d'Siite sind öffentlich. */
const UNITS = ["g", "kg", "ml", "dl", "TL", "EL", "Stk", "Prise"];
const UNIT_WORDS = { gramm: "g", gr: "g", kilo: "kg", milliliter: "ml", deziliter: "dl", kl: "TL", teelöffel: "TL", kaffeelöffel: "TL", esslöffel: "EL", stück: "Stk", stk: "Stk", prisen: "Prise", prise: "Prise", tl: "TL", el: "EL", g: "g", kg: "kg", ml: "ml", dl: "dl" };
const PARTS = { "¼": 0.25, "⅓": 1 / 3, "½": 0.5, "⅔": 2 / 3, "¾": 0.75 };
const NUM = "\\d[\\d.,'’]*(?:\\s*/\\s*\\d+|\\s+\\d+\\s*/\\s*\\d+)?\\s*[¼⅓½⅔¾]?|[¼⅓½⅔¾]";
let recipes = null, recipe = null, wanted = {};   // wanted: Aazahl pro Cookie-Grössi, NaN = unläsbar

/* "250", "1'000", "1,5", "1/2", "1 1/2" oder "1½". Läär git null, Unläsbars git NaN. */
function readNumber(text) {
  let t = text.trim().replace(/['’]/g, "").replace(/,/g, "."), sum = 0;
  if (!t) return null;
  const part = t.slice(-1);
  if (part in PARTS) { sum = PARTS[part]; t = t.slice(0, -1).trim(); if (!t) return sum; }
  const m = t.match(/^(?:(\d+(?:\.\d+)?|\.\d+)|(?:(\d+)\s+)?(\d+)\s*\/\s*(\d+))$/);
  return m ? sum + (m[1] ? Number(m[1]) : Number(m[2] || 0) + Number(m[3]) / Number(m[4])) : NaN;
}
/* "250 g Mehl", "2 Eier" oder "Mehl 250 g" */
function readLine(line) {
  // "3 x 50 g" isch 150 g, "1.000 g" sind tuusig Gramm (bi kg und dl isch de Punkt es Komma)
  const text = line.replace(/^[\s•*–-]+/, "").trim()
    .replace(/^(\d+)\s*[x×*]\s*(\d+(?:[.,]\d+)?)(?=\s*[a-zäöü])/i, (_, a, b) => String(Number((a * b.replace(",", ".")).toFixed(3))))
    .replace(/\b([1-9]\d{0,2})\.(\d{3})(?=\s*(?:g|gr|gramm|ml|milliliter)\b)/i, "$1$2");
  const front = text.match(new RegExp(`^(${NUM})\\s*(.+)$`)), back = text.match(new RegExp(`^(.*?\\D)\\s*(${NUM})\\s*([a-zäöü]*)\\.?$`, "i"));
  if (front && !/^[-–/.,\d]/.test(front[2])) {
    const amount = readNumber(front[1]), [, word, rest] = front[2].match(/^([a-zäöü]+)\.?\s+(.+)$/i) || [];
    const unit = word && UNIT_WORDS[word.toLowerCase()];
    if (amount > 0) return unit ? { name: rest, amount, unit } : { name: front[2], amount, unit: "Stk" };
  }
  if (back && !/\d/.test(back[1]) && (back[3] ? UNIT_WORDS[back[3].toLowerCase()] : !/\s\S/.test(back[1].trim()))) {
    const amount = readNumber(back[2]);
    if (amount > 0) return { name: back[1].replace(/[\s:]+$/, ""), amount, unit: back[3] ? UNIT_WORDS[back[3].toLowerCase()] : "Stk" };
  }
  return { name: text, amount: null, unit: "g" };
}
const digits = (v, options) => v.toLocaleString("de-CH", options);
/* Mängi so aazeige, wie mer si abwägt: Gramm ganz, Löffel und Eier als Bruch. */
function niceAmount(v, unit) {
  if (unit === "kg" && v < 1) return niceAmount(v * 1000, "g");
  if (unit === "kg" || unit === "dl") return `${digits(v, { maximumFractionDigits: unit === "kg" ? 3 : 2 })} ${unit}`;
  if (unit === "g" || unit === "ml") return `${digits(v, v < 1 ? { maximumSignificantDigits: 2 } : { maximumFractionDigits: v < 10 ? 1 : 0 })} ${unit}`;
  if (v < 0.2) return `${digits(v, { maximumSignificantDigits: 1 })} ${unit}`;
  const whole = Math.floor(v), [part, size] = [["", 0], ...Object.entries(PARTS), ["", 1]].reduce((a, b) => (Math.abs(b[1] - (v - whole)) < Math.abs(a[1] - (v - whole)) ? b : a));
  const n = size === 1 ? whole + 1 : whole;
  return `${Math.abs(n + (size === 1 ? 0 : size) - v) > 0.02 ? "ca. " : ""}${n || !part ? n : ""}${part} ${unit}`;
}
const plain = (v) => (v === null ? "" : Object.entries(PARTS).reduce((t, [sign, size]) => (Math.abs(v % 1 - size) < 0.001 ? `${Math.floor(v) || ""}${sign}` : t), String(Number(v.toFixed(3)))));

async function loadRecipes() {
  try { recipes = await daten.recipes(); } catch (e) { console.error(e); recipes = null; }
  recipe = recipes?.[0] || null; wanted = {};
  renderRecipes();
}
function renderRecipes() {
  const box = $("recipes");
  $("recipe-new").hidden = !recipes;
  if (!recipes) {
    box.replaceChildren(el("div", { className: "card empty" }, el("p", {}, "D’Rezept chönd grad nöd glade werde."), el("button", { type: "button", className: "link", onclick: loadRecipes }, "Nomal probiere")));
    return;
  }
  if (!recipe) { box.replaceChildren(el("p", { className: "card empty" }, "No kei Rezept. Gib dis erschte ii, denn rächnet d’Siite d’Mängene für jedi Aazahl us.")); return; }
  const r = recipe, amounts = [], base = r.gram || 0, sizes = base ? SIZES : [[0, "Cookies"]], fields = new Map();
  if (!sizes.some(([g]) => wanted[g])) wanted = { [base]: r.makes };
  const quick = [1, 2, 3, 4].map((n) => el("button", { type: "button", onclick: () => { wanted = { [base]: r.makes * n }; fill(); } }, String(r.makes * n)));
  const show = () => {
    const all = sizes.map(([g]) => wanted[g] || 0), bad = sizes.some(([g]) => Number.isNaN(wanted[g]));
    // De Teig wird nach Gwicht grächnet: en Zwei Biss (25 g) bruucht 25/64 vo mene Mocke.
    const part = base ? sizes.reduce((n, [g], i) => n + all[i] * g, 0) / (r.makes * base) : all[0] / r.makes;
    sizes.forEach(([g]) => { if (Number.isNaN(wanted[g])) fields.get(g).setAttribute("aria-invalid", "true"); else fields.get(g).removeAttribute("aria-invalid"); });
    quick.forEach((b, i) => b.setAttribute("aria-pressed", String(!bad && all.every((n, j) => n === (sizes[j][0] === base ? r.makes * (i + 1) : 0)))));
    amounts.forEach(([node, z]) => { node.textContent = z.amount === null ? "" : part && !bad ? niceAmount(z.amount * part, z.unit) : "–"; });
  };
  const fill = () => { fields.forEach((f, g) => { f.value = wanted[g] || (sizes.length > 1 ? "0" : ""); }); show(); };
  const counts = sizes.map(([g, name]) => {
    const f = el("input", { className: "field", id: `wanted-${g}`, type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 4, "aria-label": g ? `Aazahl ${name}` : "Aazahl Cookies", onfocus: () => f.select(),
      oninput: () => { const v = f.value.trim(); wanted[g] = !v ? 0 : /^\d+$/.test(v) ? Number(v) : NaN; show(); } });
    const by = (d) => el("button", { type: "button", className: "round", "aria-label": `${name}: ${d > 0 ? "eine meh" : "eine weniger"}`, onclick: () => { wanted[g] = Math.min(9999, Math.max(0, (wanted[g] || 0) + d)); fill(); } }, icon(d > 0 ? "plus" : "minus", 20));
    fields.set(g, f);
    return el("div", { className: g ? "count of" : "count" }, g ? el("div", { className: "grow" }, el("b", {}, name), el("span", { className: "small" }, `${g} g`)) : null, by(-1), f, by(1));
  });
  const baseName = SIZES.find(([g]) => g === base)?.[1];
  const ingredients = list(r.ingredients).map((z) => { const node = el("b", { className: "tnum" }); amounts.push([node, z]); return el("li", {}, el("span", {}, z.name), node); });
  box.replaceChildren(
    recipes.length > 1 ? el("div", { className: "picks", role: "group", "aria-label": "Weles Rezept?" }, ...recipes.map((x) => el("button", { type: "button", className: "btn small-btn", "aria-pressed": String(x === r), onclick: () => { recipe = x; renderRecipes(); } }, x.name))) : "",
    el("div", { className: "recipe" },
      el("div", { className: "card" },
        el("div", { className: "head" }, el("h2", { className: "t-2" }, r.name), el("button", { type: "button", className: "link", onclick: () => editRecipe(r) }, "Ändere")),
        el("ul", { className: "amounts", "aria-live": "polite" }, ...ingredients)),
      el("div", { className: "side" },
        el("div", { className: "card" }, el("h3", { className: "t-3" }, "Wie vill Cookies?"),
          ...counts,
          el("div", { className: "seg", role: "group", "aria-label": base ? `Schnäll wähle, ${baseName}` : "Schnäll wähle" }, ...quick),
          el("p", { className: "small" }, base ? `S’Rezept isch für ${r.makes} ${baseName} (${base} g) iiträge. Anderi Grössine sind nach Gwicht umgrächnet.` : `S’Rezept isch für ${r.makes} Cookies iiträge.`),
          base ? null : el("div", { className: "which" }, el("b", {}, "Für weli Grössi isch das Rezept?"), seg("Für weli Grössi?", SIZES, null, async (gram) => {
            const ok = await run(async () => { const saved = await daten.saveRecipe(r.id, { gram }); recipes = recipes.map((x) => (x === r ? saved : x)); recipe = saved; }, "Gspeicheret");
            if (ok) { wanted = {}; renderRecipes(); }
          }), el("p", { className: "small" }, "Denn chasch au d’Mängi für die andere Grössine usrächne."))),
        r.note ? el("div", { className: "card" }, el("h3", { className: "t-3" }, "Zuebereitig"), el("p", { className: "how" }, r.note)) : null)));
  fill();
}
function editRecipe(r) {
  const name = el("input", { className: "field", id: "r-name", maxLength: 80, autocomplete: "off", value: r?.name || "" });
  const makes = el("input", { className: "field", id: "r-makes", type: "text", inputMode: "numeric", maxLength: 4, autocomplete: "off", value: r ? String(r.makes) : "" });
  const gram = el("select", { className: "field", id: "r-gram" }, el("option", { value: "" }, "No offe"), ...SIZES.map(([g, n]) => el("option", { value: String(g) }, `${n} (${g} g)`)));
  gram.value = r?.gram ? String(r.gram) : "";
  const note = el("textarea", { className: "field", id: "r-note", rows: 5, maxLength: 5000, value: r?.note || "" });
  const rows = el("div", { className: "zuetate" }), msg = el("p", { className: "msg bad", role: "alert" });
  const isEmpty = (row) => !row.name.value.trim() && !row.amount.value.trim();
  let all = [];
  const add = (z = { name: "", amount: null, unit: "g" }, before = null) => {
    const row = { name: el("input", { className: "field", "aria-label": "Zuetat", placeholder: "Zuetat", maxLength: 120, autocomplete: "off", value: z.name }),
      amount: el("input", { className: "field", "aria-label": "Mängi", placeholder: "Mängi", inputMode: "decimal", maxLength: 12, autocomplete: "off", value: plain(z.amount) }),
      unit: el("select", { className: "field", "aria-label": "Eiheit" }, ...UNITS.map((u) => el("option", { value: u }, u))) };
    row.unit.value = z.unit;
    row.node = el("div", { className: "zuetat" }, row.name, row.amount, row.unit, el("button", { type: "button", className: "round plain", "aria-label": "Zuetat entferne", onclick: () => { all = all.filter((x) => x !== row); row.node.remove(); more(); } }, icon("x", 20)));
    row.node.addEventListener("input", more);
    row.name.addEventListener("paste", (e) => {
      const lines = e.clipboardData.getData("text").split(/\r?\n/).filter((l) => l.trim());
      if (lines.length < 2) return;
      e.preventDefault();
      lines.forEach((l) => add(readLine(l), row));
      if (isEmpty(row)) { all = all.filter((x) => x !== row); row.node.remove(); }
      more();
    });
    if (before) { all.splice(all.indexOf(before), 0, row); before.node.before(row.node); } else { all.push(row); rows.append(row.node); }
  };
  const more = () => { if (!all.length || !isEmpty(all[all.length - 1])) add(); };   // z'underscht isch immer e lääri Ziile
  list(r?.ingredients).forEach((z) => add(z)); more();
  const close = () => { $("recipe-new").hidden = false; renderRecipes(); window.scrollTo(0, 0); };
  const submit = async (e) => {
    e.preventDefault();
    const used = all.filter((row) => !isEmpty(row)), bad = [], m = Number(makes.value.trim());
    if (!name.value.trim()) bad.push(name);
    if (!/^\d+$/.test(makes.value.trim()) || m < 1 || m > 1000) bad.push(makes);
    const ingredients = used.map((row) => {
      const z = { name: row.name.value.trim(), amount: readNumber(row.amount.value), unit: row.unit.value };
      if (!z.name || (z.amount === null && /^\d/.test(z.name))) bad.push(z.name ? row.amount : row.name);   // "250 g Mehl" als Name würd nie umgrächnet
      if (z.amount !== null && !(z.amount > 0 && Number.isFinite(z.amount))) bad.push(row.amount);
      return z;
    });
    if (!used.length) bad.push(all[0].name);
    form.querySelectorAll("[aria-invalid]").forEach((n) => n.removeAttribute("aria-invalid"));
    bad.forEach((n) => n.setAttribute("aria-invalid", "true"));
    msg.textContent = bad.length ? "Lueg d’rote Fälder nomal aa." : "";
    if (bad.length) { bad[0].focus(); return; }
    saveButton.disabled = true;
    const ok = await run(async () => {
      const saved = await daten.saveRecipe(r?.id, { name: name.value.trim(), makes: m, gram: Number(gram.value) || null, ingredients, note: note.value.trim() });
      recipes = r ? recipes.map((x) => (x === r ? saved : x)) : [...recipes, saved];
      recipe = saved; wanted = {};
    }, "Gspeicheret");
    saveButton.disabled = false;
    if (ok) close();
  };
  const saveButton = el("button", { className: "btn main" }, "Spichere");
  const form = el("form", { className: "card recipe-form", noValidate: true, onsubmit: submit },
    el("h2", { className: "t-2" }, r ? "Rezept ändere" : "Neus Rezept"),
    el("div", { className: "two" }, el("label", {}, el("b", {}, "Name"), name), el("label", {}, el("b", {}, "Für wie vill Cookies?"), makes), el("label", {}, el("b", {}, "Weli Grössi?"), gram)),
    el("div", {}, el("b", {}, "Zuetate"), el("p", { className: "meta" }, "Du chasch au e ganzi Lischte is Fäld «Zuetat» iifüege, pro Ziile eini."), rows),
    el("label", {}, el("b", {}, "Zuebereitig"), note), msg,
    el("div", { className: "acts" }, el("button", { type: "button", className: "btn", onclick: close }, "Abbräche"), saveButton),
    r ? sure("Rezept lösche", "Für immer lösche?", async () => {
      if (await run(() => daten.deleteRecipe(r.id), "Glöscht")) { recipes = recipes.filter((x) => x !== r); recipe = recipes[0] || null; wanted = {}; close(); }
    }) : null);
  form.addEventListener("input", (e) => { e.target.removeAttribute("aria-invalid"); msg.textContent = ""; });
  form.addEventListener("keydown", (e) => {   // Enter springt is nächschte Fäld statt halbfertig z'spichere
    if (e.key !== "Enter" || e.isComposing || !e.target.matches("input")) return;
    e.preventDefault();
    const fields = [...form.querySelectorAll(".field")];
    fields[fields.indexOf(e.target) + 1]?.focus();
  });
  $("recipe-new").hidden = true;
  $("recipes").replaceChildren(form);
  window.scrollTo(0, 0);
  if (!r) name.focus();
}
$("recipe-new").addEventListener("click", () => editRecipe(null));

/* --- Rahme --- */
function tab(name) {
  document.querySelectorAll("[data-tab]").forEach((b) => { if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== name; });
  window.scrollTo(0, 0);
}
window.addEventListener("scroll", () => document.body.classList.toggle("scrolled", window.scrollY > 24), { passive: true });
document.querySelectorAll("[data-tab]").forEach((b) => b.addEventListener("click", () => tab(b.dataset.tab)));

function showLogin(text = "") {
  $("app").hidden = true; $("login").hidden = false;
  $("login-msg").textContent = text;
}
async function start() {
  try {
    if (!await daten.session()) { showLogin(); return; }
    if (!await daten.isAdmin()) { await daten.logout(); showLogin("Das Konto het kei Zuegriff uf de Admin."); return; }
    settings = { ...DEFAULTS, ...await daten.settings() };
    open = clean(await daten.openOrders());
    await daten.private().then((d) => { secret = d; }, (e) => console.error(e));   // ohni das gaht de Räscht trotzdem
  } catch (e) { console.error(e); showLogin("Kei Verbindig. Lueg, ob s’Internet gaht, und lad d’Siite neu."); return; }
  month = toDate(today()); picked = today();
  $("login").hidden = true; $("app").hidden = false;
  tab("orders"); renderOrders(); renderCalendar(); renderSettings();
  loadKeys(); loadRecipes();
  setInterval(() => { if (!document.hidden) refresh(); }, 60000);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) refresh(true); });
}
/* Neui Bstellige vo sälber hole, und bim Zruggcho au d'Iistellige. Nöd grad denn, wenn e «Sicher?»-Frag offe isch oder öpper schriibt. */
async function refresh(all) {
  try {
    const next = clean(await daten.openOrders());
    if (all && !$("settings").contains(document.activeElement)) {
      const fresh = { ...DEFAULTS, ...await daten.settings() };
      if (JSON.stringify(fresh) !== JSON.stringify(settings)) { settings = fresh; renderSettings(); renderCalendar(); }
    }
    $("stale").hidden = true;
    if (document.querySelector("#orders .btn.hot") || JSON.stringify(next) === JSON.stringify(open)) return;
    open = next; renderOrders(); renderCalendar();
  } catch (e) { console.error(e); $("stale").hidden = false; }
}
/* Kei Netz isch nöd s'Gliich wie es falsches Passwort */
const offline = (e) => !navigator.onLine || e.name === "AuthRetryableFetchError" || e instanceof TypeError;
async function login(job, wrong) {
  const buttons = document.querySelectorAll("#login button");
  buttons.forEach((b) => { b.disabled = true; });
  $("login-msg").textContent = "";
  try { await job(); await start(); }
  catch (e) { console.error(e); $("login-msg").textContent = offline(e) ? "Kei Verbindig. Lueg, ob s’Internet gaht, und probier’s nomal." : wrong; }
  buttons.forEach((b) => { b.disabled = false; });
}
$("passkey-login").addEventListener("click", () => login(() => daten.passkeyLogin(), "Mit em Passkey het’s nöd klappt. Probier’s nomal oder nimm s’Passwort."));
$("pw-form").addEventListener("submit", (e) => {
  e.preventDefault();
  login(() => daten.passwordLogin($("email").value.trim(), $("password").value), "E-Mail oder Passwort stimmt nöd.");
  $("password").value = "";
});

if (daten) start();
else { showLogin("De Admin isch no nöd mit de Datebank verbunde."); document.querySelectorAll("#login button").forEach((b) => { b.disabled = true; }); }
