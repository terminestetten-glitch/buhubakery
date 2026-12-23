/* BuhuBakery Admin. Texte vo Chunde chömed immer als reine Text uf d'Siite (nie als HTML). */
const $ = (id) => document.getElementById(id);
const COOKIES = [["oreo", "Neo Cookies"], ["lotus", "Lotus (Biscoff)"], ["ovoclassic", "Ovomaltine Classic"], ["ovonoir", "Ovomaltine Noir"], ["cinnamon", "Cinnamon Dream"]];
const DAYS = ["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunnschtig", "Friitig", "Samschtig"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "Auguscht", "Septämber", "Oktober", "Novämber", "Dezämber"];
const STATES = [["open", "Abhole"], ["coffee", "Mit Kafi"], ["closed", "Zue"]];
const STATUS = { new: "Neu", confirmed: "Bstätigt", done: "Abgholt", cancelled: "Abgseit" };
const DEFAULTS = { week: ["coffee", "open", "open", "open", "open", "open", "open"], days: {}, leadDays: 2, paused: false, pausedText: "", soldOut: [], comingSoon: ["Cinnamon Cookie Dreams", "Toblerone Brownie"] };

let settings = DEFAULTS, open = [], past = null, view = "open", month = null, picked = null;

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
// Eis nach em andere, susch überschriibt e langsami Änderig die nächscht.
let saving = Promise.resolve();
function save(patch) {
  return (saving = saving.then(async () => {
    const next = { ...settings, ...patch };
    const ok = await run(() => daten.saveSettings(next), "Gspeicheret");
    if (ok) settings = next;
    return ok;
  }));
}
const seg = (label, options, value, pick) => el("div", { className: "seg", role: "group", "aria-label": label },
  ...options.map(([id, text]) => el("button", { type: "button", "aria-pressed": String(id === value), onclick: () => pick(id) }, text)));

/* --- Bstellige --- */
const count = (b) => list(b.lines).reduce((n, l) => n + (Number(l.n) || 0), 0);
function bakeList(orders) {
  const sum = new Map();
  orders.forEach((o) => list(o.items.bags).forEach((b) => list(b.lines).forEach((l) => {
    const k = `${l.name}, ${b.size}${l.melt ? ", Soft Melt" : ""}`;
    sum.set(k, (sum.get(k) || 0) + (Number(l.n) || 0));
  })));
  return [...sum].sort((a, b) => a[0].localeCompare(b[0]));
}
function contactLink(o) {
  const text = `Hoi ${o.name}, merci für dini Bstellig ${o.id} bi de BuhuBakery!`;
  if (o.contact.includes("@")) return el("a", { className: "contact", href: `mailto:${encodeURIComponent(o.contact)}?subject=${encodeURIComponent(`Dini Bstellig ${o.id} – BuhuBakery`)}&body=${encodeURIComponent(text)}` }, o.contact);
  const digits = o.contact.replace(/[^\d+]/g, "");
  if (digits.length < 9) return el("span", { className: "contact" }, o.contact);
  return el("a", { className: "contact", href: "tel:" + digits }, o.contact);
}
async function change(o, patch, text) {
  if (!await run(() => daten.updateOrder(o.id, patch), text)) return;
  Object.assign(o, patch);
  const all = [...open, ...(past || [])];
  open = all.filter((x) => x.status === "new" || x.status === "confirmed");
  if (past) past = all.filter((x) => x.status === "done" || x.status === "cancelled").sort((a, b) => b.id - a.id);
  renderOrders(); renderCalendar();
}
/* Zweimal tippe statt es Fänschter: z'erscht fragt de Chnopf nah. */
function sure(text, ask, job) {
  let armed = false;
  return el("button", { type: "button", className: "quiet danger", onclick: (e) => {
    if (armed) { job(); return; }
    armed = true; e.currentTarget.textContent = ask;
  } }, text);
}
function card(o) {
  const it = o.items, isOpen = o.status === "new" || o.status === "confirmed";
  const lines = [];
  list(it.bags).forEach((b) => {
    lines.push(el("li", { className: "row" }, el("strong", {}, `Tüte mit ${count(b)} Cookies, ${b.size}`), el("span", {}, chf(b.price || 0))));
    list(b.lines).forEach((l) => lines.push(el("li", { className: "sub" }, `${l.n}× ${l.name}${l.melt ? ", Soft Melt" : ""}`)));
  });
  list(it.extras).forEach((x) => lines.push(el("li", { className: "row" }, el("span", {}, String(x.text)), x.price ? el("span", {}, chf(x.price)) : null)));
  const main = o.status === "new" ? el("button", { type: "button", className: "btn", onclick: () => change(o, { status: "confirmed" }, "Bstätigt") }, "Bstätige")
    : o.status === "confirmed" ? el("button", { type: "button", className: "btn line", onclick: () => change(o, { status: "done" }, "Abgholt") }, "Isch abgholt") : null;
  return el("article", { className: "card " + o.status },
    el("div", { className: "row" }, el("h3", {}, o.name), el("span", { className: "tag" }, STATUS[o.status])),
    el("div", {}, contactLink(o), el("p", { className: "small" }, `Nr. ${o.id}, bstellt am ${new Date(o.created_at).toLocaleString("de-CH", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}${it.lang === "en" ? ", uf Änglisch" : ""}`)),
    el("ul", {}, ...lines),
    o.note ? el("p", { className: "note" }, o.note) : null,
    el("p", { className: "row sum" }, "Total", el("span", {}, chf(o.total))),
    el("label", { className: "switch" }, "Zahlt", el("input", { type: "checkbox", role: "switch", checked: o.paid, onchange: (e) => change(o, { paid: e.target.checked }, "Gspeicheret").then(renderOrders) })),
    el("div", { className: "acts" }, main,
      isOpen ? sure("Absäge", "Sicher absäge?", () => change(o, { status: "cancelled" }, "Abgseit"))
        : el("button", { type: "button", className: "quiet", onclick: () => change(o, { status: "confirmed" }, "Wieder offe") }, "Wieder ufmache"),
      isOpen ? null : sure("Lösche", "Für immer lösche?", async () => {
        if (await run(() => daten.deleteOrder(o.id), "Glöscht")) { past = past.filter((x) => x !== o); renderOrders(); }
      })));
}
function renderOrders() {
  const fresh = open.filter((o) => o.status === "new").length;
  $("new-count").textContent = fresh || "";
  document.title = (fresh ? `(${fresh}) ` : "") + "Admin – BuhuBakery";
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  const box = $("orders");
  if (view === "past") {
    box.replaceChildren(past === null ? el("p", {}, "Lade …") : past.length ? el("div", { className: "cards" }, ...past.map(card)) : el("p", { className: "empty" }, "No nüt erledigt."));
    return;
  }
  if (!open.length) { box.replaceChildren(el("p", { className: "empty" }, "Kei offni Bstellige. Neui erschiined da vo sälber.")); return; }
  const groups = new Map();
  [...open].sort((a, b) => (a.pickup_date || "9").localeCompare(b.pickup_date || "9") || a.id - b.id)
    .forEach((o) => { const k = o.pickup_date || ""; groups.set(k, [...(groups.get(k) || []), o]); });
  box.replaceChildren(...[...groups].map(([k, orders]) => {
    const bake = bakeList(orders), late = k && k < today();
    return el("div", { className: "day" },
      el("div", { className: "day-head" }, el("h2", {}, k ? nice(k) : "Datum no offe"),
        el("span", { className: late ? "danger" : "small" }, late ? "Scho verbii" : k === today() ? "Hüt" : `${orders.length} ${orders.length === 1 ? "Bstellig" : "Bstellige"}`)),
      bake.length ? el("div", { className: "bake" }, el("strong", {}, `Zum Bache: ${bake.reduce((n, b) => n + b[1], 0)} Cookies`), el("ul", {}, ...bake.map(([t, n]) => el("li", {}, `${n}× ${t}`)))) : null,
      el("div", { className: "cards" }, ...orders.map(card)));
  }));
}
document.querySelectorAll("[data-view]").forEach((b) => b.addEventListener("click", async () => {
  view = b.dataset.view; renderOrders();
  if (view === "past") { await run(async () => { past = await daten.pastOrders(); }); renderOrders(); }
}));

/* --- Kaländer --- */
function renderCalendar() {
  const now = today(), first = new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  $("month-title").textContent = `${MONTHS[month.getMonth()]} ${month.getFullYear()}`;
  $("month-back").disabled = key(first) <= now;
  const cells = [1, 2, 3, 4, 5, 6, 0].map((d) => el("span", { className: "dow" }, ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d]));
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(el("span"));
  for (let d = 1; d <= days; d++) {
    const k = key(new Date(month.getFullYear(), month.getMonth(), d)), st = dayState(k), n = open.filter((o) => o.pickup_date === k).length;
    cells.push(el("button", { type: "button", className: "cal-day " + st, disabled: k < now, "data-day": k, "aria-pressed": String(k === picked),
      "aria-label": `${nice(k)}: ${STATES.find((s) => s[0] === st)[1]}${n ? `, ${n} Bstellige` : ""}`,
      onclick: () => { picked = k; renderCalendar(); document.querySelector(`[data-day="${k}"]`).focus(); } }, String(d), n ? el("b", {}, String(n)) : null));
  }
  $("month").replaceChildren(...cells);

  const n = open.filter((o) => o.pickup_date === picked).length, st = dayState(picked);
  $("day").replaceChildren(el("h2", {}, nice(picked)),
    seg("Was gilt a dem Tag?", STATES, st, async (id) => {
      const days = Object.fromEntries(Object.entries(settings.days).filter(([k]) => k >= today()));   // alti Täg ufruume
      if (id === settings.week[toDate(picked).getDay()]) delete days[picked]; else days[picked] = id;
      await save({ days }); renderCalendar();
    }),
    el("p", { className: "small" }, st === "closed" ? "A dem Tag chan niemer abhole." : st === "coffee" ? "Chunde chönd Cookies abhole und Kafi bstelle." : "Chunde chönd Cookies abhole, ohni Kafi."),
    n ? el("p", { className: st === "closed" ? "danger" : "" }, st === "closed" ? `Achtung: ${n} ${n === 1 ? "Bstellig isch" : "Bstellige sind"} scho für dä Tag. Mäld dich bi dene Chunde.` : `${n} ${n === 1 ? "Bstellig" : "Bstellige"} für dä Tag.`) : "");

  $("week").replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map((d) => el("div", { className: "week-row" }, el("strong", {}, DAYS[d]),
    seg(DAYS[d], STATES, settings.week[d], async (id) => {
      const week = [...settings.week]; week[d] = id;
      await save({ week }); renderCalendar();
    }))));
}
$("month-back").addEventListener("click", () => { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); renderCalendar(); });
$("month-next").addEventListener("click", () => { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); renderCalendar(); });

/* --- Iistellige --- */
let keys = [];
function renderSettings() {
  const toggle = (text, checked, set) => el("label", { className: "switch" }, text, el("input", { type: "checkbox", role: "switch", checked, onchange: async (e) => { await set(e.target.checked); renderSettings(); } }));
  const pausedText = el("textarea", { rows: 2, id: "paused-text", value: settings.pausedText, onchange: (e) => save({ pausedText: e.target.value.trim() }), placeholder: "z. B. Ich bin i de Ferie. Ab em 10. Januar bach ich wieder." });
  const soon = el("textarea", { rows: 3, id: "soon", value: settings.comingSoon.join("\n"), onchange: (e) => save({ comingSoon: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) }) });
  const lead = (by) => async () => { await save({ leadDays: settings.leadDays + by }); renderSettings(); };
  $("settings").replaceChildren(
    el("p", { className: "lead" }, "Alles wird sofort gspeicheret."),
    el("div", { className: "set" }, el("h2", {}, "Bstellige aanäh"),
      toggle(settings.paused ? "De Shop macht Pause" : "De Shop isch offe", !settings.paused, (on) => save({ paused: !on })),
      settings.paused ? el("label", {}, "Was sölled d’Chunde läse?", pausedText) : null),
    el("div", { className: "set" }, el("h2", {}, "Vorlaufziit"), el("p", { className: "lead" }, "So vill Täg im Vorus mues mer mindeschtens bstelle."),
      el("div", { className: "step" }, el("button", { type: "button", "aria-label": "En Tag weniger", disabled: settings.leadDays <= 1, onclick: lead(-1) }, "−"),
        el("span", {}, `${settings.leadDays} ${settings.leadDays === 1 ? "Tag" : "Täg"}`), el("button", { type: "button", "aria-label": "En Tag meh", disabled: settings.leadDays >= 14, onclick: lead(1) }, "+"))),
    el("div", { className: "set" }, el("h2", {}, "Sorte"), el("p", { className: "lead" }, "Schalt us, was grad uusverchauft isch."),
      el("div", {}, ...COOKIES.map(([id, name]) => toggle(name, !settings.soldOut.includes(id), (on) => save({ soldOut: on ? settings.soldOut.filter((x) => x !== id) : [...settings.soldOut, id] }))))),
    el("div", { className: "set" }, el("h2", {}, "Bald neu"), el("label", {}, "Pro Ziile ei Sorte. Läär heisst: d’Ziile verschwindet im Shop.", soon)),
    el("div", { className: "set" }, el("h2", {}, "Aamäldig"),
      keys.length ? el("div", {}, ...keys.map((k) => el("div", { className: "row" }, el("span", {}, `${k.friendly_name || "Passkey"}, sit ${new Date(k.created_at).toLocaleDateString("de-CH")}`),
        keys.length > 1 ? sure("Entferne", "Sicher entferne?", async () => { await run(() => daten.removePasskey(k.id), "Entfernt"); await loadKeys(); }) : ""))) : el("p", { className: "lead" }, "No kei Passkey iigrichtet."),
      el("button", { type: "button", className: "btn line", onclick: addPasskey }, keys.length ? "No es Grät drzue" : "Passkey iirichte"),
      el("button", { type: "button", className: "quiet", onclick: async () => { await daten.logout(); location.reload(); } }, "Abmälde")));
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

/* --- Rahme --- */
function tab(name) {
  document.querySelectorAll("[data-tab]").forEach((b) => { if (b.dataset.tab === name) b.setAttribute("aria-current", "page"); else b.removeAttribute("aria-current"); });
  document.querySelectorAll("[data-panel]").forEach((p) => { p.hidden = p.dataset.panel !== name; });
  window.scrollTo(0, 0);
}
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
    open = await daten.openOrders();
  } catch (e) { console.error(e); showLogin("Kei Verbindig. Lueg, ob s’Internet gaht, und lad d’Siite neu."); return; }
  month = toDate(today()); picked = today();
  $("login").hidden = true; $("app").hidden = false;
  tab("orders"); renderOrders(); renderCalendar(); renderSettings();
  loadKeys();
  // Neui Bstellige vo sälber hole. Nöd grad denn, wenn öppis aatippt isch.
  setInterval(async () => {
    if (document.hidden || $("orders").contains(document.activeElement)) return;
    try {
      const next = await daten.openOrders();
      if (JSON.stringify(next) !== JSON.stringify(open)) { open = next; renderOrders(); renderCalendar(); }
    } catch (e) { console.error(e); }
  }, 60000);
}
async function login(job, wrong) {
  const buttons = document.querySelectorAll("#login button");
  buttons.forEach((b) => { b.disabled = true; });
  $("login-msg").textContent = "";
  try { await job(); await start(); }
  catch (e) { console.error(e); $("login-msg").textContent = wrong; }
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
