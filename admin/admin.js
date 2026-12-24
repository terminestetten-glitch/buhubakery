/* BuhuBakery Admin. Texte vo Chunde chömed immer als reine Text uf d'Siite (nie als HTML). */
const $ = (id) => document.getElementById(id);
const COOKIES = [["oreo", "Neo Cookies", "neo-cookies"], ["lotus", "Lotus (Biscoff)", "lotus-biscoff-cookie"], ["ovoclassic", "Ovomaltine Classic", "ovomaltine-classic-cookie"], ["ovonoir", "Ovomaltine Noir", "ovomaltine-noir-cookie"], ["cinnamon", "Cinnamon Dream", "cinnamon-dream-cookie"]];
const DAYS = ["Sunntig", "Mäntig", "Ziischtig", "Mittwuch", "Dunschtig", "Friitig", "Samschtig"];
const MONTHS = ["Januar", "Februar", "März", "April", "Mai", "Juni", "Juli", "Auguscht", "Septämber", "Oktober", "Novämber", "Dezämber"];
const STATES = [["open", "Abhole"], ["coffee", "Mit Kafi"], ["closed", "Zue"]];
const STATUS = { new: "Neu", confirmed: "Bstätigt", done: "Abgholt", cancelled: "Abgseit" };
const DEFAULTS = { week: ["coffee", "open", "open", "open", "open", "open", "open"], days: {}, leadDays: 2, paused: false, pausedText: "", soldOut: [], comingSoon: ["Toblerone Brownie"] };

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
const ICONS = {
  coffee: ["M10 2v2M14 2v2M6 2v2", "M16 8a1 1 0 0 1 1 1v8a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V9a1 1 0 0 1 1-1h14a4 4 0 1 1 0 8h-1"],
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

const toggle = (text, checked, set, pic) => el("label", { className: "tog" }, pic ? el("img", { src: `../assets/cookies/${pic}.webp`, alt: "", width: 396, height: 396 }) : null, el("b", { className: "grow" }, text),
  el("input", { type: "checkbox", role: "switch", checked, onchange: (e) => set(e.target.checked) }), el("span", { className: "sw", "aria-hidden": "true" }));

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
  if (o.contact.includes("@")) return el("a", { className: "link", href: `mailto:${encodeURIComponent(o.contact)}?subject=${encodeURIComponent(`Dini Bstellig ${o.id} – BuhuBakery`)}&body=${encodeURIComponent(text)}` }, icon("mail"), el("span", {}, o.contact));
  const digits = o.contact.replace(/[^\d+]/g, "");
  if (digits.length < 9) return el("span", { className: "link" }, o.contact);
  return el("a", { className: "link", href: "tel:" + digits }, icon("phone"), el("span", {}, o.contact));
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
  return el("button", { type: "button", className: "btn", onclick: (e) => {
    if (armed) { job(); return; }
    armed = true; e.currentTarget.textContent = ask; e.currentTarget.classList.add("hot");
  } }, text);
}
function card(o) {
  const it = o.items, isOpen = o.status === "new" || o.status === "confirmed";
  const lines = [];
  list(it.bags).forEach((b) => {
    lines.push(el("li", { className: "line" }, el("b", {}, `Tüte mit ${count(b)} Cookies, ${b.size}`), el("span", { className: "tnum" }, Number(b.price || 0).toFixed(2))));
    list(b.lines).forEach((l) => lines.push(el("li", { className: "sub" }, `${l.n}× ${l.name}${l.melt ? ", Soft Melt" : ""}`)));
  });
  list(it.extras).forEach((x) => lines.push(el("li", { className: "line" }, el("span", {}, String(x.text)), x.price ? el("span", { className: "tnum" }, Number(x.price).toFixed(2)) : null)));
  const main = o.status === "new" ? el("button", { type: "button", className: "btn main", onclick: () => change(o, { status: "confirmed" }, "Bstätigt") }, "Bstätige")
    : o.status === "confirmed" ? el("button", { type: "button", className: "btn main", onclick: () => change(o, { status: "done" }, "Abgholt") }, "Isch abgholt") : null;
  return el("article", { className: "card order " + o.status },
    el("div", { className: "head" }, el("h3", { className: "t-3" }, o.name), el("span", { className: "tag" }, STATUS[o.status])),
    el("div", {}, contactLink(o), el("p", { className: "small" }, `Nr. ${o.id}, bstellt am ${new Date(o.created_at).toLocaleString("de-CH", { day: "numeric", month: "numeric", hour: "2-digit", minute: "2-digit" })}${it.lang === "en" ? ", uf Änglisch" : ""}`)),
    el("ul", {}, ...lines),
    o.note ? el("p", { className: "note" }, o.note) : null,
    el("p", { className: "line sum t-4" }, "Total", el("span", { className: "tnum" }, chf(o.total))),
    toggle("Zahlt", o.paid, (paid) => change(o, { paid }, "Gspeicheret").then(renderOrders)),
    el("div", { className: "acts" },
      isOpen ? sure("Absäge", "Sicher absäge?", () => change(o, { status: "cancelled" }, "Abgseit")) : null, main,
      isOpen ? null : sure("Lösche", "Für immer?", async () => {
        if (await run(() => daten.deleteOrder(o.id), "Glöscht")) { past = past.filter((x) => x !== o); renderOrders(); }
      }),
      isOpen ? null : el("button", { type: "button", className: "btn", onclick: () => change(o, { status: "confirmed" }, "Wieder offe") }, "Wieder ufmache")));
}
function renderOrders() {
  const fresh = open.filter((o) => o.status === "new").length;
  $("new-count").textContent = fresh || "";
  document.title = (fresh ? `(${fresh}) ` : "") + "Admin – BuhuBakery";
  document.querySelectorAll("[data-view]").forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === view)));
  const box = $("orders");
  if (view === "past") {
    box.replaceChildren(past === null ? el("p", {}, "Lade …") : past.length ? el("div", { className: "cards" }, ...past.map(card)) : el("p", { className: "card empty" }, "No nüt erledigt."));
    return;
  }
  if (!open.length) { box.replaceChildren(el("p", { className: "card empty" }, "Kei offni Bstellige. Neui erschiined da vo sälber.")); return; }
  const groups = new Map();
  [...open].sort((a, b) => (a.pickup_date || "9").localeCompare(b.pickup_date || "9") || a.id - b.id)
    .forEach((o) => { const k = o.pickup_date || ""; groups.set(k, [...(groups.get(k) || []), o]); });
  box.replaceChildren(...[...groups].map(([k, orders]) => {
    const bake = bakeList(orders), late = k && k < today();
    return el("div", { className: "day" },
      el("div", { className: "day-head" }, el("h2", { className: "t-2" }, k ? nice(k) : "Datum no offe"),
        el("span", { className: late ? "msg bad" : "meta" }, late ? "Scho verbii" : k === today() ? "Hüt" : `${orders.length} ${orders.length === 1 ? "Bstellig" : "Bstellige"}`)),
      bake.length ? el("div", { className: "bake" }, el("h3", { className: "t-4" }, `Zum Bache: ${bake.reduce((n, b) => n + b[1], 0)} Cookies`), el("ul", {}, ...bake.map(([t, n]) => el("li", {}, el("b", { className: "tnum" }, `${n}×`), ` ${t}`)))) : null,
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
  const cells = [1, 2, 3, 4, 5, 6, 0].map((d) => el("span", { className: "small" }, ["So", "Mo", "Di", "Mi", "Do", "Fr", "Sa"][d]));
  for (let i = 0; i < (first.getDay() + 6) % 7; i++) cells.push(el("span"));
  for (let d = 1; d <= days; d++) {
    const k = key(new Date(month.getFullYear(), month.getMonth(), d)), st = dayState(k), n = open.filter((o) => o.pickup_date === k).length;
    cells.push(el("button", { type: "button", className: "cal-day " + st, disabled: k < now, "data-day": k, "aria-pressed": String(k === picked),
      "aria-label": `${nice(k)}: ${STATES.find((s) => s[0] === st)[1]}${n ? `, ${n} ${n === 1 ? "Bstellig" : "Bstellige"}` : ""}`,
      onclick: () => { picked = k; renderCalendar(); document.querySelector(`[data-day="${k}"]`).focus(); } }, el("b", { className: "tnum" }, String(d)), st === "coffee" ? icon("coffee", 15) : st === "closed" ? icon("x", 15) : null, n ? el("span", { className: "badge" }, String(n)) : null));
  }
  $("month").replaceChildren(...cells);

  const n = open.filter((o) => o.pickup_date === picked).length, st = dayState(picked);
  $("day").replaceChildren(el("h2", { className: "t-3" }, nice(picked)),
    seg("Was gilt a dem Tag?", STATES, st, async (id) => {
      const days = Object.fromEntries(Object.entries(settings.days).filter(([k]) => k >= today()));   // alti Täg ufruume
      if (id === settings.week[toDate(picked).getDay()]) delete days[picked]; else days[picked] = id;
      await save({ days }); renderCalendar();
    }),
    el("p", { className: "meta" }, st === "closed" ? "A dem Tag chan niemer abhole." : st === "coffee" ? "Chunde chönd Cookies abhole und Kafi bstelle." : "Chunde chönd Cookies abhole, ohni Kafi."),
    n ? el("p", { className: st === "closed" ? "msg bad" : "meta" }, st === "closed" && icon("alert"), st === "closed" ? `Achtung: ${n} ${n === 1 ? "Bstellig isch" : "Bstellige sind"} scho für dä Tag. Mäld dich bi dene Chunde.` : `${n} ${n === 1 ? "Bstellig" : "Bstellige"} für dä Tag.`) : "");

  $("week").replaceChildren(...[1, 2, 3, 4, 5, 6, 0].map((d) => el("div", { className: "row" }, el("b", { className: "grow" }, DAYS[d]),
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
  const store = (key) => async (value) => { await save({ [key]: value }); renderSettings(); };
  const pausedText = el("textarea", { className: "field", rows: 2, id: "paused-text", value: settings.pausedText, onchange: (e) => save({ pausedText: e.target.value.trim() }), placeholder: "z. B. Ich bin i de Ferie. Ab em 10. Januar bach ich wieder." });
  const soon = el("textarea", { className: "field", rows: 3, id: "soon", value: settings.comingSoon.join("\n"), onchange: (e) => save({ comingSoon: e.target.value.split("\n").map((s) => s.trim()).filter(Boolean) }) });
  const lead = settings.leadDays, setLead = store("leadDays"), setOut = store("soldOut");
  const box = (title, ...kids) => el("div", { className: "card" }, el("h2", { className: "t-3" }, title), ...kids);
  $("settings").replaceChildren(
    box("Bstellige aanäh",
      toggle(settings.paused ? "De Shop macht Pause" : "De Shop isch offe", !settings.paused, (on) => store("paused")(!on)),
      settings.paused ? el("label", {}, el("b", {}, "Was sölled d’Chunde läse?"), pausedText) : null,
      el("div", { className: "row" }, el("div", { className: "grow" }, el("b", {}, "Vorlaufziit"), el("p", { className: "small" }, "So vill Täg im Vorus mues mer mindeschtens bstelle.")),
        el("div", { className: "stepper" }, el("button", { type: "button", "aria-label": "En Tag weniger", disabled: lead <= 1, onclick: () => setLead(lead - 1) }, icon("minus", 20)),
          el("b", { "aria-live": "polite" }, String(lead)), el("button", { type: "button", "aria-label": "En Tag meh", disabled: lead >= 14, onclick: () => setLead(lead + 1) }, icon("plus", 20))))),
    box("Sorte", el("p", { className: "meta" }, "Schalt us, was grad uusverchauft isch."),
      ...COOKIES.map(([id, name, pic]) => toggle(name, !settings.soldOut.includes(id), (on) => setOut(on ? settings.soldOut.filter((x) => x !== id) : [...settings.soldOut, id]), pic))),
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
let recipes = null, recipe = null, wanted = null, wantedText = "";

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
  const text = line.replace(/^[\s•*–-]+/, "").trim();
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
  recipe = recipes?.[0] || null; wanted = null;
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
  const r = recipe, amounts = [], quick = [1, 2, 3, 4].map((n) => el("button", { type: "button", onclick: () => set(r.makes * n) }, String(r.makes * n)));
  const field = el("input", { className: "field", id: "wanted", type: "text", inputMode: "numeric", autocomplete: "off", maxLength: 4, oninput: () => { wantedText = field.value; show(); }, onfocus: () => field.select() });
  const step = (by) => el("button", { type: "button", className: "round", "aria-label": by > 0 ? "Eine meh" : "Eine weniger", onclick: () => set(Math.min(9999, Math.max(1, (wanted || 0) + by))) }, icon(by > 0 ? "plus" : "minus", 20));
  const set = (n) => { field.value = wantedText = String(n); show(); };
  const show = () => {
    wanted = /^\d+$/.test(wantedText.trim()) && Number(wantedText) > 0 ? Number(wantedText) : null;
    if (wanted === null && wantedText.trim()) field.setAttribute("aria-invalid", "true"); else field.removeAttribute("aria-invalid");
    quick.forEach((b, i) => b.setAttribute("aria-pressed", String(wanted === r.makes * (i + 1))));
    amounts.forEach(([node, z]) => { node.textContent = z.amount === null ? "" : wanted ? niceAmount(z.amount * wanted / r.makes, z.unit) : "–"; });
  };
  const rows = list(r.ingredients).map((z) => { const node = el("b", { className: "tnum" }); amounts.push([node, z]); return el("li", {}, el("span", {}, z.name), node); });
  box.replaceChildren(
    recipes.length > 1 ? el("div", { className: "picks", role: "group", "aria-label": "Weles Rezept?" }, ...recipes.map((x) => el("button", { type: "button", className: "btn small-btn", "aria-pressed": String(x === r), onclick: () => { recipe = x; renderRecipes(); } }, x.name))) : "",
    el("div", { className: "recipe" },
      el("div", { className: "card" },
        el("div", { className: "head" }, el("h2", { className: "t-2" }, r.name), el("button", { type: "button", className: "link", onclick: () => editRecipe(r) }, "Ändere")),
        el("ul", { className: "amounts", "aria-live": "polite" }, ...rows)),
      el("div", { className: "side" },
        el("div", { className: "card" }, el("label", { className: "t-3", htmlFor: "wanted" }, "Wie vill Cookies?"),
          el("div", { className: "count" }, step(-1), field, step(1)),
          el("div", { className: "seg", role: "group", "aria-label": "Schnäll wähle" }, ...quick),
          el("p", { className: "small" }, `S’Rezept isch für ${r.makes} Cookies iiträge.`)),
        r.note ? el("div", { className: "card" }, el("h3", { className: "t-3" }, "Zuebereitig"), el("p", { className: "how" }, r.note)) : null)));
  set(wanted || r.makes);
}
function editRecipe(r) {
  const name = el("input", { className: "field", id: "r-name", maxLength: 80, autocomplete: "off", value: r?.name || "" });
  const makes = el("input", { className: "field", id: "r-makes", type: "text", inputMode: "numeric", maxLength: 4, autocomplete: "off", value: r ? String(r.makes) : "" });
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
      const saved = await daten.saveRecipe(r?.id, { name: name.value.trim(), makes: m, ingredients, note: note.value.trim() });
      recipes = r ? recipes.map((x) => (x === r ? saved : x)) : [...recipes, saved];
      recipe = saved; wanted = null;
    }, "Gspeicheret");
    saveButton.disabled = false;
    if (ok) close();
  };
  const saveButton = el("button", { className: "btn main" }, "Spichere");
  const form = el("form", { className: "card recipe-form", noValidate: true, onsubmit: submit },
    el("h2", { className: "t-2" }, r ? "Rezept ändere" : "Neus Rezept"),
    el("div", { className: "two" }, el("label", {}, el("b", {}, "Name"), name), el("label", {}, el("b", {}, "Für wie vill Cookies?"), makes)),
    el("div", {}, el("b", {}, "Zuetate"), el("p", { className: "meta" }, "Du chasch au e ganzi Lischte is Fäld «Zuetat» iifüege, pro Ziile eini."), rows),
    el("label", {}, el("b", {}, "Zuebereitig"), note), msg,
    el("div", { className: "acts" }, el("button", { type: "button", className: "btn", onclick: close }, "Abbräche"), saveButton),
    r ? sure("Rezept lösche", "Für immer lösche?", async () => {
      if (await run(() => daten.deleteRecipe(r.id), "Glöscht")) { recipes = recipes.filter((x) => x !== r); recipe = recipes[0] || null; wanted = null; close(); }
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
    open = await daten.openOrders();
  } catch (e) { console.error(e); showLogin("Kei Verbindig. Lueg, ob s’Internet gaht, und lad d’Siite neu."); return; }
  month = toDate(today()); picked = today();
  $("login").hidden = true; $("app").hidden = false;
  tab("orders"); renderOrders(); renderCalendar(); renderSettings();
  loadKeys(); loadRecipes();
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
