// STEAL A NIGHTMARE - Keeper admin site. Picture-first screens, hash routes, one file on GitHub (see github.js).
"use strict";

// ============================================================ catalogue
const ZONES = ["BASEMENT", "SEWERS", "DOLLHOUSE", "DEAD CARNIVAL", "FROST CRYPT", "INFERNO", "THE VOID"];
const STORMS = [
  { name: "LIGHTNING STORM", emoji: "⚡" }, { name: "SOLAR FLARE", emoji: "🔥" }, { name: "GHOST HOUR", emoji: "👻" },
  { name: "TOXIC RAIN", emoji: "☢️" }, { name: "VOID ECLIPSE", emoji: "🌑" },
];
const EV = {
  fear: { icon: "fear", name: m => `${m}x FEAR`, title: m => `${m}x FEAR!`, sub: m => `Every creature earns ${m}x Fear`, pill: m => `${m}x FEAR` },
  train: { icon: "train", name: m => `${m}x SPEED`, title: m => `${m}x SPEED TRAINING!`, sub: m => `Treadmills give ${m}x Speed`, pill: m => `${m}x SPEED` },
  grow: { icon: "grow", name: m => `FAST EGGS ${m}x`, title: m => `${m}x EGG GROWTH!`, sub: m => `Eggs hatch ${m}x faster`, pill: m => `${m}x GROW` },
  lucky: { icon: "lucky", name: (m, e) => e.luck >= 4 ? "SUPER LUCKY" : "LUCKY HOUR", title: (m, e) => e.luck >= 4 ? "SUPER LUCKY HOUR!" : "LUCKY HOUR!", sub: () => "Better mutations when eggs hatch", pill: () => "LUCKY" },
  egg: { icon: "egg", name: () => "SPECIAL EGG", title: () => "SPECIAL EGG!", sub: (m, e) => e.where < 0 ? "A rare egg is hiding in the plaza. Find it!" : `A rare egg waits in ${ZONES[e.where]}. Grab it!`, pill: () => "EGG HUNT" },
  storm: { icon: "storm", name: (m, e) => STORMS[e.kind || 0].name, title: (m, e) => STORMS[e.kind || 0].name, sub: () => "Strikes can give your monsters a new power!", pill: (m, e) => STORMS[e.kind || 0].name },
  nightmare: { icon: "nightmare", name: () => "THE FIRST NIGHTMARE", title: () => "THE FIRST NIGHTMARE AWAKENS!", sub: () => "Lucky eggs while it flies!", pill: () => "LUCKY" },
  banner: { icon: "banner", name: (m, e) => { const t = textOf(e && e.title); return t ? (t.length > 34 ? t.slice(0, 32) + "…" : t) : "BANNER"; }, title: (m, e) => textOf(e.title) || "ANNOUNCEMENT", sub: (m, e) => textOf(e.sub) || "- the Nightmare Keeper", pill: () => "NEWS" },
};
const EV_ORDER = ["fear", "train", "grow", "lucky", "egg", "storm", "banner"];
const EV_CARD = { fear: "2x FEAR", train: "2x SPEED", grow: "FAST EGGS", lucky: "LUCKY HOUR", egg: "SPECIAL EGG", storm: "STORM", banner: "BANNER", nightmare: "THE FIRST NIGHTMARE" };
// site11: THE FIRST NIGHTMARE flies over every server (max 6 h). Starts 5 min after saving, so all servers start together.
const NM_DURS = [[300, "5 MIN"], [600, "10 MIN"], [1800, "30 MIN"], [3600, "1 H"], [7200, "2 H"], [21600, "6 H"]];
const NM_LEAD = 300;
// site11: ANNOUNCE = a banner event. Everyone online sees it once; players who join in the next N minutes too.
// +5 min so every server has read the file before the window closes.
const SAY_DURS = [[300, "5 MIN"], [600, "10 MIN"], [1800, "30 MIN"], [3600, "1 H"]];
const SAY_LEAD = 300, SAY_MAX = 120;

const GIFTS = {
  fear: { icon: "fear3", name: "FEAR BAG", amounts: [
    { icon: "fear1", big: "15 MIN", label: "FEAR 15 MIN", items: [{ kind: "fear_min", n: 15 }] },
    { icon: "fear3", big: "1 HOUR", label: "FEAR 1 HOUR", items: [{ kind: "fear_min", n: 60 }] },
    { icon: "fear6", big: "3 HOURS", label: "FEAR 3 HOURS", items: [{ kind: "fear_min", n: 180 }] }] },
  speed: { icon: "speed3", name: "SPEED SHOE", amounts: [
    { icon: "speed1", big: "15 MIN", label: "SPEED 15 MIN", items: [{ kind: "speed_min", n: 15 }] },
    { icon: "speed3", big: "1 HOUR", label: "SPEED 1 HOUR", items: [{ kind: "speed_min", n: 60 }] },
    { icon: "speed6", big: "3 HOURS", label: "SPEED 3 HOURS", items: [{ kind: "speed_min", n: 180 }] }] },
  skip: { icon: "skipM", name: "EGG SKIP", amounts: [
    { icon: "skipS", big: "1 HOUR", label: "SKIP 1 H", items: [{ kind: "item", key: "I_SKIP1H", n: 1 }] },
    { icon: "skipM", big: "4 HOURS", label: "SKIP 4 H", items: [{ kind: "item", key: "I_SKIP4H", n: 1 }] },
    { icon: "skipL", big: "12 HOURS", label: "SKIP 12 H", items: [{ kind: "item", key: "I_SKIP12H", n: 1 }] }] },
  boost: { icon: "boost", name: "2x BOOST", amounts: [
    { icon: "boost", big: "30 MIN", label: "2x FEAR 30 MIN", items: [{ kind: "item", key: "I_FEAR30", n: 1 }] },
    { icon: "boost", big: "2 HOURS", label: "2x FEAR 2 H", items: [{ kind: "item", key: "I_FEAR2H", n: 1 }] },
    { icon: "train", big: "BOTH 2 H", label: "2x FEAR + TRAIN 2 H", items: [{ kind: "item", key: "I_FEAR2H", n: 1 }, { kind: "item", key: "I_TRAIN2H", n: 1 }] }] },
  party: { icon: "party", name: "HATCH PARTY", amounts: [
    { icon: "party", big: "30 MIN", label: "PARTY 30 MIN", items: [{ kind: "item", key: "I_PARTY30", n: 1 }] },
    { icon: "party", big: "1 HOUR", label: "PARTY 1 H", items: [{ kind: "item", key: "I_PARTY30", n: 2 }] },
    { icon: "party", big: "2 HOURS", label: "PARTY 2 H", items: [{ kind: "item", key: "I_PARTY30", n: 4 }] }] },
  grow: { icon: "growall", name: "GROW ALL EGGS", amounts: [
    { icon: "growall", big: "x1", label: "GROW ALL x1", items: [{ kind: "item", key: "I_GROW", n: 1 }] },
    { icon: "growall", big: "x2", label: "GROW ALL x2", items: [{ kind: "item", key: "I_GROW", n: 2 }] },
    { icon: "growall", big: "x3", label: "GROW ALL x3", items: [{ kind: "item", key: "I_GROW", n: 3 }] }] },
};
const GIFT_ORDER = ["fear", "speed", "skip", "boost", "party", "grow"];

// ============================================================ helpers
const $ = s => document.querySelector(s);
const now = () => Math.floor(Date.now() / 1000);
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const clean = (s, n) => String(s || "").replace(/[<>]/g, "").replace(/[\r\n\t]+/g, " ").trim().slice(0, n);
const img = (n, cls) => `<img src="img/${n}.png" alt=""${cls ? ` class="${cls}"` : ""}>`;
const DAYS = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
function textOf(t) { if (!t) return ""; if (typeof t === "string") return t; return t.en || Object.values(t)[0] || ""; }
function pad2(n) { return String(n).padStart(2, "0"); }
function fmtTime(u) { const d = new Date(u * 1000); return `${DAYS[d.getDay()]} ${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function fmtClock(u) { const d = new Date(u * 1000); return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`; }
function fmtLeft(s) {
  s = Math.max(0, Math.floor(s));
  if (s >= 2 * 86400) return `${Math.floor(s / 86400)} DAYS`;
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60;
  return h > 0 ? `${h}:${pad2(m)}:${pad2(x)}` : `${m}:${pad2(x)}`;
}
function fmtMin(n) { return n >= 60 ? (n % 60 ? `${(n / 60).toFixed(1)} H` : `${n / 60} H`) : `${n} MIN`; }
function newId(p) { return p + "_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function clockSvg(frac, col) {
  // a clock face with a filled wedge = "how long"
  const a = Math.min(0.999, frac) * Math.PI * 2, x = 50 + 40 * Math.sin(a), y = 50 - 40 * Math.cos(a), big = frac > 0.5 ? 1 : 0;
  return `<svg class="clock" viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff4e0" stroke="#12081f" stroke-width="6"/>` +
    (frac >= 0.999 ? `<circle cx="50" cy="50" r="40" fill="${col || "#e9781c"}"/>` : frac > 0 ? `<path d="M50 50 L50 10 A40 40 0 ${big} 1 ${x.toFixed(1)} ${y.toFixed(1)} Z" fill="${col || "#e9781c"}"/>` : "") +
    `<circle cx="50" cy="50" r="6" fill="#12081f"/></svg>`;
}
function bigClock(frac, col) { return clockSvg(frac, col).replace('class="clock"', 'class="clock" style="width:150px;height:150px"'); }
function itemInfo(it) {
  if (it.kind === "fear_min") return { icon: "cur_fear", label: `FEAR ${fmtMin(it.n)}` };
  if (it.kind === "speed_min") return { icon: "cur_speed", label: `SPEED ${fmtMin(it.n)}` };
  if (it.kind === "fear") return { icon: "cur_fear", label: `${it.n} FEAR` };
  if (it.kind === "speed") return { icon: "cur_speed", label: `${it.n} SPEED` };
  const k = it.key || "", n = it.n > 1 ? ` x${it.n}` : "";
  if (k.startsWith("I_SKIP")) return { icon: "skipM", label: `SKIP ${k.slice(6).replace("M", " MIN").replace("H", " H")}${n}` };
  if (k.startsWith("I_FEAR")) return { icon: "boost", label: `2x FEAR${n}` };
  if (k.startsWith("I_TRAIN")) return { icon: "train", label: `2x TRAIN${n}` };
  if (k.startsWith("I_SPEED")) return { icon: "storm", label: `SPEED BOOST${n}` };
  if (k.startsWith("I_L")) return { icon: "fear", label: `LOBBY 2x${n}` };
  if (k === "I_PARTY30") return { icon: "party", label: `HATCH PARTY${n}` };
  if (k === "I_GROW") return { icon: "growall", label: `GROW ALL${n}` };
  return { icon: "gift", label: k + n };
}
function evName(e) { const d = EV[e.type]; return d ? d.name(e.mult || 2, e) : e.type; }
function evIcon(e) { return e.type === "egg" && e.where >= 0 ? "egg" : (EV[e.type] || { icon: "banner" }).icon; }
function giftName(g) { return (g.items || []).map(i => itemInfo(i).label).join(" + ") || "GIFT"; }
function giftTo(g) { return g.to === "all" || !Array.isArray(g.to) ? "EVERYONE" : g.to.join(", "); }
function isLive(x, t) { return !x.stopped && x.start <= t && x.end > t; }

// ============================================================ state
let FILE = null;            // last loaded events.json
let W = {};                 // wizard answers
let UNDO = null;            // {before, timer}
function resetWizard(kind) { W = { kind, type: null, mult: 2, luck: 2, where: -1, size: 2, storm: 0, text: "", langs: {}, repeat: 0, start: null, startLabel: "", dur: 3600, giftTo: "all", basket: [], days: 3, msg: "" }; }
resetWizard("event");

async function refresh() {
  try { FILE = (await Store.load()).data; } catch (e) { FILE = FILE || emptyFile(); toastErr(e.message); }
  render();
}

// ============================================================ saving with busy / toast / undo
async function save(mutate, message, okText) {
  busy(true);
  try {
    const r = await Store.change(mutate, message);
    FILE = r.after;
    busy(false);
    toastOk(okText || "DONE!", r.before);
    return true;
  } catch (e) { busy(false); toastErr(e.message); return false; }
}
function busy(on) {
  let b = $("#busy");
  if (on && !b) { b = document.createElement("div"); b.id = "busy"; b.className = "busy"; b.innerHTML = `${img("thinking")}<div>SAVING…</div>`; document.body.appendChild(b); }
  if (!on && b) b.remove();
}
function toastOk(text, before) {
  closeToast();
  const t = document.createElement("div"); t.className = "toast"; t.id = "toast";
  t.innerHTML = `${img("cheer")}<div class="msg">${esc(text)}<div style="font-size:20px;color:#b6ffc4;display:flex;align-items:center;gap:8px;margin-top:4px">${clockSvg(0.17, "#4dc85c").replace('class="clock"', 'class="clock" style="width:34px;height:34px"')} players see it in about 10 min</div></div>` +
    (before ? `<div class="btn grey small" onclick="undo()">↩ UNDO</div>` : "") + `<div class="btn grey small" onclick="closeToast()">✕</div><div class="bar" id="toastbar"></div>`;
  document.body.appendChild(t);
  UNDO = before ? { before } : null;
  const t0 = Date.now(), bar = $("#toastbar");
  const tick = () => { const k = 1 - (Date.now() - t0) / 30000; if (!$("#toast") || $("#toast") !== t) return; if (k <= 0) { closeToast(); return; } bar.style.width = (k * 100) + "%"; requestAnimationFrame(tick); };
  tick();
}
function toastErr(msg) {
  closeToast();
  const t = document.createElement("div"); t.className = "toast err"; t.id = "toast";
  t.innerHTML = `${img("sad")}<div class="msg">${esc(msg)}</div><div class="btn grey small" onclick="closeToast()">✕</div>`;
  document.body.appendChild(t);
  setTimeout(() => { if ($("#toast") === t) closeToast(); }, 9000);
}
function closeToast() { const t = $("#toast"); if (t) t.remove(); }
async function undo() {
  if (!UNDO) return;
  const b = UNDO.before; UNDO = null; closeToast();
  busy(true);
  try { const r = await Store.restore(b, "Keeper: undo"); FILE = r.after; busy(false); toastOk("UNDONE!", null); render(); }
  catch (e) { busy(false); toastErr(e.message); }
}

// ============================================================ hold to confirm (1.5 s)
const HOLD = {};
document.addEventListener("pointerdown", e => {
  const b = e.target.closest("[data-hold]"); if (!b) return;
  e.preventDefault();
  const fill = b.querySelector(".fill"), t0 = performance.now(); let raf = 0, done = false;
  const end = () => { cancelAnimationFrame(raf); if (fill) fill.style.width = "0%"; window.removeEventListener("pointerup", end); b.removeEventListener("pointerleave", end); };
  const step = () => {
    const k = (performance.now() - t0) / 1500;
    if (fill) fill.style.width = Math.min(100, k * 100) + "%";
    if (k >= 1 && !done) { done = true; end(); const f = HOLD[b.dataset.hold]; if (f) f(b.dataset.arg); }
    else if (!done) raf = requestAnimationFrame(step);
  };
  window.addEventListener("pointerup", end); b.addEventListener("pointerleave", end);
  raf = requestAnimationFrame(step);
});
function holdBtn(fn, arg, label, icon, color, small) {
  return `<div class="btn hold ${color || "red"}${small ? " small" : ""}" data-hold="${fn}" data-arg="${esc(arg || "")}"><div class="fill"></div><div class="lbl">${icon ? img(icon) : ""}<div>${label}<div class="hint">HOLD ✋</div></div></div></div>`;
}

// ============================================================ router
const STEPS = { event: 1, "event-opt": 2, "event-when": 3, "event-long": 4, "event-preview": 5, gift: 1, "gift-amount": 2, "gift-window": 3, "gift-preview": 4 };
function go(r) { if (location.hash === "#" + r) render(); else location.hash = r; window.scrollTo(0, 0); }
window.addEventListener("hashchange", () => { render(); window.scrollTo(0, 0); });

function render() {
  if (!FILE) return;
  const r = (location.hash || "#home").slice(1);
  topBar(r);
  const m = $("#app");
  const f = SCREENS[r] || SCREENS.home;
  m.innerHTML = f();
  tickTimers();
}
function steps(n, of) { let s = ""; for (let i = 1; i <= of; i++) s += `<span class="${i <= n ? "done" : ""}"></span>`; return `<div class="steps">${s}</div>`; }
function back(r) { return `<div class="btn grey" onclick="go('${r}')">⬅ BACK</div>`; }

function topBar(r) {
  const mock = Cfg.isMock();
  const nav = [["home", "home", "HOME"], ["timeline", "timeline", "TIMELINE"], ["session", "session", "SESSION"], ["setup", "setup", "SETUP"]];
  $("#top").innerHTML = `<img class="logo" src="img/logo.png" alt="" onclick="go('home')"><div class="title">KEEPER</div>` +
    (mock ? `<div class="badge mock" onclick="go('setup')" style="cursor:pointer">${img("thinking")}PRACTICE MODE</div>` : `<div class="badge real">${img("cheer")}ONLINE</div>`) +
    `<div class="sp"></div>` + nav.map(n => `<div class="navbtn ${r.split("-")[0] === n[0] ? "on" : ""}" onclick="go('${n[0]}')">${img(n[1])}${n[2]}</div>`).join("");
}

// live countdowns
function tickTimers() { const t = now(); document.querySelectorAll("[data-end]").forEach(el => { el.textContent = fmtLeft(+el.dataset.end - t); }); }
setInterval(tickTimers, 1000);

// ============================================================ screens
const SCREENS = {};

SCREENS.home = () => {
  const t = now(), d = FILE;
  const liveEv = d.events.filter(e => isLive(e, t)), liveG = d.gifts.filter(g => isLive(g, t));
  const soonEv = d.events.filter(e => !e.stopped && e.start > t && e.start - t <= 900);   // site11: starting in the next 15 min
  const open = d.admin_open_until > t;
  let rows = "";
  if (open) rows += `<div class="row session">${img("session")}<div class="what">ADMIN SESSION OPEN<div class="when">until ${fmtClock(d.admin_open_until)}</div></div><div class="left" data-end="${d.admin_open_until}"></div>${holdBtn("closeSession", "", "CLOSE", "stop", "red", true)}</div>`;
  for (const e of liveEv) rows += `<div class="row">${img(evIcon(e))}<div class="what">${esc(evName(e))}<div class="when">until ${fmtTime(e.end)}</div></div><div class="left" data-end="${e.end}"></div>${holdBtn("stopEvent", e.id, "STOP", "stop", "red", true)}</div>`;
  for (const e of soonEv) rows += `<div class="row soon">${img(evIcon(e))}<div class="what">${esc(evName(e))}<div class="when">⏳ STARTS IN</div></div><div class="left" data-end="${e.start}"></div>${holdBtn("stopEvent", e.id, "STOP", "stop", "red", true)}</div>`;
  for (const g of liveG) rows += `<div class="row gift">${img("gift")}<div class="what">${esc(giftName(g))}<div class="when">${img("player").replace("<img", '<img style="width:30px;height:30px"')} ${esc(giftTo(g))}</div></div><div class="left" data-end="${g.end}"></div>${holdBtn("stopGift", g.id, "STOP", "stop", "red", true)}</div>`;
  const live = `<div class="live"><div class="head"><div class="dot"></div>LIVE NOW</div>` +
    (rows ? `<div class="rows">${rows}</div>` : `<div class="none">${img("mascot")}Nothing running.</div>`) + `</div>`;
  const next = d.events.filter(e => !e.stopped && e.start - t > 900).sort((a, b) => a.start - b.start).slice(0, 4);
  const nextHtml = next.length ? `<h2>${img("timeline")}NEXT</h2><div class="grid">${next.map(e => `<div class="card" onclick="openItem('e','${e.id}')">${img(evIcon(e))}${esc(evName(e))}<div class="small">${fmtTime(e.start)}</div></div>`).join("")}</div>` : "";
  return live +
    `<div class="grid big">
      <div class="card orange" onclick="startEvent()"><div class="multi">${img("fear")}${img("lucky")}${img("egg")}</div>START EVENT</div>
      <div class="card nm" onclick="startEvent()">${img("nightmare")}THE FIRST NIGHTMARE</div>
      <div class="card blue" onclick="startSay()">${img("banner")}ANNOUNCE</div>
      <div class="card green" onclick="startGift('all')"><div class="multi">${img("gift")}${img("fear3")}</div>GIFT EVERYONE</div>
      <div class="card green" onclick="go('player')"><div class="multi">${img("gift")}${img("player")}</div>GIFT ONE PLAYER</div>
      <div class="card purple" onclick="go('session')">${img("session")}ADMIN SESSION${open ? `<span class="tag">OPEN</span>` : ""}</div>
      <div class="card blue" onclick="go('timeline')">${img("timeline")}TIMELINE</div>
      <div class="card grey" onclick="go('setup')">${img("setup")}SETUP</div>
      <div class="card red" onclick="go('wipe')"><div class="emoji">💀</div>WIPE A PLAYER</div>
    </div>` + nextHtml;
};

// ---------------------------------------------------------------- start event
function startEvent() { resetWizard("event"); go("event"); }
function ensureEvent() { if (W.kind !== "event") resetWizard("event"); if (!W.type) W.type = "fear"; if (!W.start) { W.start = now(); W.startLabel = "NOW"; } }
function pickType(t) { W.type = t; go("event-opt"); }
function pickNightmare(secs) { resetWizard("event"); W.type = "nightmare"; W.start = now() + NM_LEAD; W.startLabel = "IN 5 MIN"; W.dur = Math.min(21600, secs); go("event-preview"); }

SCREENS.event = () => {
  if (W.kind !== "event") resetWizard("event");
  return `<h1>${img("fear")}START EVENT</h1>` + steps(1, 5) +
    `<div class="nmcard"><img src="img/nightmare.png" alt=""><div class="nmbody"><div class="nmtitle">THE FIRST NIGHTMARE</div>` +
    `<div class="nmbtns">${NM_DURS.map(o => `<div class="btn purple" onclick="pickNightmare(${o[0]})">${o[1]}</div>`).join("")}</div>` +
    `<div class="nmnote">${clockSvg(0.17, "#4dc85c")}Starts in all servers within 5 min · 🍀 lucky eggs</div></div></div>` +
    `<div class="grid four">${EV_ORDER.map(k => `<div class="card orange ${W.type === k ? "sel" : ""}" onclick="pickType('${k}')">${img(EV[k].icon)}${EV_CARD[k]}</div>`).join("")}</div>` +
    `<div class="navrow">${back("home")}</div>`;
};

SCREENS["event-opt"] = () => {
  ensureEvent();
  const t = W.type, head = `<h1>${img(EV[t].icon)}${EV_CARD[t]}</h1>` + steps(2, 5);
  let body = "";
  if (t === "fear" || t === "train" || t === "grow") {
    body = `<div class="grid three">${[2, 3].map(m => `<div class="card orange ${W.mult === m ? "sel" : ""}" onclick="W.mult=${m};go('event-when')">${img(EV[t].icon)}<div class="big">${m}x</div></div>`).join("")}</div>`;
  } else if (t === "lucky") {
    body = `<div class="grid three">
      <div class="card orange ${W.luck === 2 ? "sel" : ""}" onclick="W.luck=2;go('event-when')">${img("lucky")}LUCKY<div class="small">🍀</div></div>
      <div class="card orange ${W.luck === 4 ? "sel" : ""}" onclick="W.luck=4;go('event-when')"><div class="multi">${img("lucky")}${img("lucky")}</div>SUPER LUCKY<div class="small">🍀🍀</div></div></div>`;
  } else if (t === "egg") {
    body = `<h2>📍 WHERE?</h2><div class="grid four">` +
      [-1, 0, 1, 2, 3, 4, 5, 6].map(z => `<div class="card ${z < 0 ? "green" : "orange"} ${W.where === z ? "sel" : ""}" onclick="W.where=${z};render()">${img("zone_" + z)}${z < 0 ? "PLAZA" : ZONES[z]}${z < 0 ? `<div class="small">safe</div>` : `<div class="small">zone ${z + 1}</div>`}</div>`).join("") +
      `</div><h2>🥚 HOW BIG?</h2><div class="grid three">` +
      [[2, "BIG", 90], [3, "HUGE", 125], [4, "GIANT", 160]].map(s => `<div class="card orange ${W.size === s[0] ? "sel" : ""}" onclick="W.size=${s[0]};go('event-when')"><img src="img/egg.png" alt="" style="width:${s[2]}px;height:${s[2]}px">${s[1]}</div>`).join("") + `</div>`;
  } else if (t === "storm") {
    body = `<div class="grid three">${STORMS.map((s, i) => `<div class="card orange ${W.storm === i ? "sel" : ""}" onclick="W.storm=${i};go('event-when')"><div class="emoji">${s.emoji}</div>${s.name}</div>`).join("")}</div>`;
  } else if (t === "banner") {
    const langs = [["ja", "日本語"], ["zh-CN", "中文"], ["ko", "한국어"], ["de", "Deutsch"], ["fr", "Français"], ["es", "Español"], ["pt", "Português"], ["ru", "Русский"]];
    body = `<label class="lbl">${img("banner")}WORDS</label><input type="text" id="btext" maxlength="80" placeholder="FRIDAY PARTY AT 8!" value="${esc(W.text)}" oninput="W.text=this.value">
      <details><summary>🌍 other languages (optional)</summary><div class="langs">${langs.map(l => `<label>${l[1]}<input type="text" maxlength="80" value="${esc(W.langs[l[0]] || "")}" oninput="W.langs['${l[0]}']=this.value"></label>`).join("")}</div></details>
      <h2>🔁 SHOW</h2><div class="grid three">
        ${[[0, "ONCE"], [15, "EVERY 15 MIN"], [30, "EVERY 30 MIN"]].map(r => `<div class="card orange ${W.repeat === r[0] ? "sel" : ""}" onclick="W.repeat=${r[0]};if(!W.text.trim()){toastErr('Type the words first');return;}go('event-when')">${img("banner")}${r[1]}</div>`).join("")}
      </div>`;
  }
  return head + body + `<div class="navrow">${back("event")}</div>`;
};

function nextAt(dow, hour) {
  const d = new Date(); d.setSeconds(0, 0); d.setMinutes(0); d.setHours(hour);
  if (dow >= 0) { let add = (dow - d.getDay() + 7) % 7; if (add === 0 && d.getTime() <= Date.now()) add = 7; d.setDate(d.getDate() + add); }
  else if (d.getTime() <= Date.now()) d.setDate(d.getDate() + 1);
  return Math.floor(d.getTime() / 1000);
}
function pickStart(u, label) { W.start = u; W.startLabel = label; go("event-long"); }
function pickCalendar() {
  const v = $("#cal").value; if (!v) { toastErr("Pick a day and time first"); return; }
  const u = Math.floor(new Date(v).getTime() / 1000);
  if (u < now() - 60) { toastErr("That time is in the past"); return; }
  pickStart(u, fmtTime(u));
}
SCREENS["event-when"] = () => {
  ensureEvent();
  const today = nextAt(-1, 20), fri = nextAt(5, 20), sat = nextAt(6, 20);
  const todayLabel = new Date(today * 1000).getDate() === new Date().getDate() ? "TODAY 20:00" : "TOMORROW 20:00";
  const d = new Date(Date.now() + 3600e3); d.setMinutes(0, 0, 0);
  const calDefault = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:00`;
  return `<h1>${img(EV[W.type].icon)}WHEN?</h1>` + steps(3, 5) +
    `<div class="grid three">
      <div class="card orange" onclick="pickStart(now(),'NOW')"><div class="emoji">▶️</div>NOW</div>
      <div class="card orange" onclick="pickStart(${today},'${todayLabel}')"><div class="emoji">🌙</div>${todayLabel}</div>
      <div class="card orange" onclick="pickStart(${fri},'${fmtTime(fri)}')"><div class="emoji">🎉</div>FRIDAY 20:00<div class="small">${new Date(fri * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div></div>
      <div class="card orange" onclick="pickStart(${sat},'${fmtTime(sat)}')"><div class="emoji">🎃</div>SATURDAY 20:00<div class="small">${new Date(sat * 1000).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div></div>
      <div class="card grey" style="cursor:default;grid-column:span 2"><div class="emoji">📅</div><input type="datetime-local" id="cal" value="${calDefault}" style="font-size:28px;padding:12px;max-width:420px"><div class="btn orange small" onclick="pickCalendar()">✔ THIS</div></div>
    </div><div class="navrow">${back("event-opt")}</div>`;
};

SCREENS["event-long"] = () => {
  ensureEvent();
  const opts = [[1800, "30 MIN", 0.5], [3600, "1 HOUR", 1], [7200, "2 HOURS", 1], [14400, "4 HOURS", 1]];
  const clocks = o => o[0] <= 3600 ? bigClock(o[2]) : `<div style="display:flex;flex-wrap:wrap;justify-content:center;gap:6px;width:160px">${Array(o[0] / 3600).fill(0).map(() => clockSvg(1).replace('class="clock"', `class="clock" style="width:${o[0] > 7200 ? 66 : 76}px;height:${o[0] > 7200 ? 66 : 76}px"`)).join("")}</div>`;
  return `<h1>${img(EV[W.type].icon)}HOW LONG?</h1>` + steps(4, 5) +
    `<div class="grid four">${opts.map(o => `<div class="card orange ${W.dur === o[0] ? "sel" : ""}" onclick="W.dur=${o[0]};go('event-preview')">${clocks(o)}<div class="big" style="font-size:44px">${o[1]}</div></div>`).join("")}</div>` +
    `<div class="navrow">${back("event-when")}</div>`;
};

function buildEvent() {
  const e = { id: newId("e"), type: W.type, start: Math.floor(W.start), end: Math.floor(W.start + W.dur), title: "", sub: "", stopped: false };
  if (["fear", "train", "grow"].includes(W.type)) e.mult = W.mult;
  if (W.type === "lucky") e.luck = W.luck;
  if (W.type === "egg") { e.where = W.where; e.size = W.size; }
  if (W.type === "storm") e.kind = W.storm;
  if (W.type === "banner") {
    const en = clean(W.text, 80), extra = {};
    for (const k in W.langs) { const v = clean(W.langs[k], 80); if (v) extra[k] = v; }
    e.title = Object.keys(extra).length ? Object.assign({ en }, extra) : en;
    e.repeat = W.repeat;
  }
  return e;
}
function gameView(e, mode) {
  // a picture of what players see in VRChat
  const d = EV[e.type], m = e.mult || 2;
  let html = `<div class="preview">`;
  if (e.type === "storm") html += `<div class="storm k${e.kind || 0}"></div>`;
  if (e.type === "egg") html += `<div class="g-beam"></div><img class="g-egg" src="img/egg.png" alt="">`;
  if (e.type === "nightmare") html += `<img class="g-fn" src="img/nightmare.png" alt="">`;
  html += `<div class="eye"><span>👀</span>players see</div>`;
  const gi = e.type === "nightmare" ? "lucky" : evIcon(e);   // the world shows the lucky icon for the flyover
  html += `<div class="g-pill">${img(gi)}${esc(d.pill(m, e))} <span class="t">${fmtLeft(e.end - e.start)}</span></div>`;
  const title = d.title(m, e), sub = d.sub(m, e);
  html += `<div class="g-banner">${img(gi)}<div class="tx"><div class="g-title">${esc(title)}</div>${sub ? `<div class="g-sub">${esc(sub)}</div>` : ""}</div></div>`;
  return html + `</div>`;
}
SCREENS["event-preview"] = () => {
  ensureEvent();
  const e = buildEvent();
  return `<h1>${img(EV[W.type].icon)}LOOK!</h1>` + steps(5, 5) + gameView(e) +
    `<div class="summary"><div class="chip orange">${img(evIcon(e))}${esc(evName(e))}</div><div class="chip">${clockSvg(0.25)}${W.startLabel === "NOW" || W.type === "nightmare" ? W.startLabel : fmtTime(e.start)}</div><div class="chip">⏱ ${fmtLeft(e.end - e.start).replace(":00:00", " H").replace("30:00", "30 MIN")}</div>${e.type === "egg" ? `<div class="chip">${img("zone_" + e.where)}${e.where < 0 ? "PLAZA" : ZONES[e.where]}</div>` : ""}</div>` +
    `<div class="note">${clockSvg(0.17, "#4dc85c")}${W.type === "nightmare" ? "Starts in all servers within 5 min" : "players see this in about 10 minutes"}</div>` +
    `<div class="yesno"><div class="btn green" onclick="confirmEvent()">${img("cheer")}YES, DO IT</div><div class="btn red" onclick="go('home')">${img("stop")}NO</div></div>`;
};
async function confirmEvent() {
  const e = buildEvent(), t = now();
  const ok = await save(d => {
    d.events = d.events.filter(x => x.end > t - 3 * 86400);   // tidy: forget events that ended 3+ days ago
    if (d.events.length >= 32) throw new Error("TOO MANY EVENTS. Delete old ones in TIMELINE.");
    d.events.push(e);
  }, `Keeper: event ${e.type} ${fmtTime(e.start)}`, e.type === "nightmare" ? "THE FIRST NIGHTMARE IS COMING!" : `${evName(e)} ${W.startLabel === "NOW" ? "STARTED" : "PLANNED"}!`);
  if (ok) { resetWizard("event"); go("home"); }
}

// ---------------------------------------------------------------- announce (site11)
function startSay() { resetWizard("say"); W.sayDur = 600; go("announce"); }
SCREENS.announce = () => {
  if (W.kind !== "say") { resetWizard("say"); W.sayDur = 600; }
  const e = { type: "banner", title: clean(W.text, SAY_MAX) || "…", sub: "", start: 0, end: 0 };
  return `<h1>${img("banner")}ANNOUNCE</h1>` +
    `<textarea id="saytext" class="saybox" maxlength="${SAY_MAX}" placeholder="FRIDAY PARTY AT 8!" oninput="sayInput(this)" onkeydown="if(event.key==='Enter'){event.preventDefault();}">${esc(W.text)}</textarea>` +
    `<div class="counter" id="saycount">${clean(W.text, SAY_MAX).length} / ${SAY_MAX}</div>` +
    `<h2>${img("player")}NEW PLAYERS SEE IT FOR</h2><div class="grid four">${SAY_DURS.map(o => `<div class="card blue ${W.sayDur === o[0] ? "sel" : ""}" onclick="W.sayDur=${o[0]};render()">${clockSvg(Math.min(1, o[0] / 3600)).replace('class="clock"', 'class="clock" style="width:90px;height:90px"')}<div class="big" style="font-size:44px">${o[1]}</div></div>`).join("")}</div>` +
    `<div id="saypv" style="margin-top:26px">${gameView(e).replace(/<div class="g-pill">[\s\S]*?<\/div>/, "")}</div>` +
    `<div class="note">${clockSvg(0.17, "#4dc85c")}everyone online sees it once · in about 5 min</div>` +
    `<div class="yesno"><div class="btn green" onclick="confirmSay()">${img("banner")}SEND</div><div class="btn red" onclick="go('home')">${img("stop")}NO</div></div>`;
};
function sayInput(el) {
  const v = el.value.replace(/[\r\n]+/g, " ").replace(/[<>]/g, "");   // the world strips these too
  if (v !== el.value) el.value = v;
  W.text = v;
  const c = $("#saycount"); if (c) c.textContent = `${clean(v, SAY_MAX).length} / ${SAY_MAX}`;
  const t = document.querySelector("#saypv .g-title"); if (t) t.textContent = clean(v, SAY_MAX) || "…";
}
async function confirmSay() {
  const text = clean(W.text, SAY_MAX);
  if (!text) { toastErr("Type the words first"); return; }
  const t = now(), e = { id: newId("a"), type: "banner", start: t, end: t + SAY_LEAD + (W.sayDur || 600), title: text, sub: "", repeat: 0, stopped: false };
  const ok = await save(d => {
    d.events = d.events.filter(x => x.end > t - 3 * 86400);
    if (d.events.length >= 32) throw new Error("TOO MANY EVENTS. Delete old ones in TIMELINE.");
    d.events.push(e);
  }, "Keeper: announce", "SENT!");
  if (ok) { resetWizard("event"); go("home"); }
}

// ---------------------------------------------------------------- gifts
function startGift(to) { resetWizard("gift"); W.giftTo = to; go("gift"); }
function ensureGift() { if (W.kind !== "gift") resetWizard("gift"); if (!W.gtype) W.gtype = "fear"; }
function toChip() { return `<div class="chips"><div class="chip green">${img("player")}TO: ${esc(W.giftTo === "all" ? "EVERYONE" : W.giftTo.join(", "))}</div></div>`; }
SCREENS.gift = () => {
  if (W.kind !== "gift") resetWizard("gift");
  return `<h1>${img("gift")}GIFT</h1>` + steps(1, 4) + toChip() + `<br>` +
    `<div class="grid three">${GIFT_ORDER.map(k => `<div class="card green" onclick="W.gtype='${k}';go('gift-amount')">${img(GIFTS[k].icon)}${GIFTS[k].name}</div>`).join("")}</div>` +
    `<div class="navrow">${back(W.giftTo === "all" ? "home" : "player")}${W.basket.length ? `<div class="btn green" onclick="go('gift-window')">NEXT ➡</div>` : ""}</div>`;
};
SCREENS["gift-amount"] = () => {
  ensureGift();
  const g = GIFTS[W.gtype];
  return `<h1>${img(g.icon)}${g.name}</h1>` + steps(2, 4) + toChip() + `<br>` +
    `<div class="grid three">${g.amounts.map((a, i) => `<div class="card green" onclick="addToBasket(${i})"><img src="img/${a.icon}.png" alt="" style="width:${110 + i * 25}px;height:${110 + i * 25}px"><div class="big" style="font-size:44px">${a.big}</div></div>`).join("")}</div>` +
    `<div class="navrow">${back("gift")}</div>`;
};
function addToBasket(i) {
  if (W.basket.length >= 6) { toastErr("6 things max in one gift"); return; }
  const a = GIFTS[W.gtype].amounts[i];
  W.basket.push({ icon: a.icon, label: a.label, items: JSON.parse(JSON.stringify(a.items)) });
  go("gift-window");
}
function basketChips(removable) {
  return `<div class="chips">${W.basket.map((b, i) => `<div class="chip green">${img(b.icon)}${esc(b.label)}${removable ? ` <span style="cursor:pointer;color:#ff8a8a" onclick="W.basket.splice(${i},1);render()">✕</span>` : ""}</div>`).join("")}</div>`;
}
SCREENS["gift-window"] = () => {
  ensureGift();
  if (!W.basket.length) addDefaultBasket();
  return `<h1>${img("gift")}HOW LONG TO CLAIM?</h1>` + steps(3, 4) + toChip() +
    `<label class="lbl">${img("gift")}IN THE GIFT</label>` + basketChips(true) +
    `<div style="margin-top:14px"><div class="btn green small" onclick="go('gift')">＋ ADD MORE</div></div>` +
    `<details><summary>✏️ message (optional)</summary><input type="text" maxlength="120" placeholder="Thanks for playing!" value="${esc(W.msg)}" oninput="W.msg=this.value"></details>` +
    `<h2>📅 PLAYERS CAN CLAIM FOR</h2><div class="grid three">${[[1, "1 DAY"], [3, "3 DAYS"], [7, "7 DAYS"]].map(o => `<div class="card green ${W.days === o[0] ? "sel" : ""}" onclick="W.days=${o[0]};go('gift-preview')"><div class="emoji">📅</div><div class="big" style="font-size:48px">${o[1]}</div></div>`).join("")}</div>` +
    `<div class="navrow">${back("gift")}</div>`;
};
function addDefaultBasket() { const a = GIFTS.fear.amounts[1]; W.basket.push({ icon: a.icon, label: a.label, items: JSON.parse(JSON.stringify(a.items)) }); }
function buildGift() {
  const items = [];
  for (const b of W.basket) for (const it of b.items) {
    const same = items.find(x => x.kind === it.kind && x.key === it.key);
    if (same) same.n = Math.min(it.kind.endsWith("_min") ? 1440 : 20, same.n + it.n); else items.push(Object.assign({}, it));
  }
  const t = now();
  return { id: newId("g"), to: W.giftTo === "all" ? "all" : W.giftTo.slice(0, 20), start: t, end: t + W.days * 86400, items: items.slice(0, 6), msg: clean(W.msg, 120) };
}
function giftView(g) {
  return `<div class="preview"><div class="eye"><span>👀</span>players see</div><div class="g-gift"><div class="hd">GIFT FROM THE NIGHTMARE KEEPER</div>${img("mascot", "masc")}
    <div class="items">${g.items.map(i => { const f = itemInfo(i); return `<div class="it">${img(f.icon)}${esc(f.label)}</div>`; }).join("")}</div>
    ${g.msg ? `<div class="msg">${esc(g.msg)}</div>` : ""}<div class="claim">CLAIM</div></div></div>`;
}
SCREENS["gift-preview"] = () => {
  ensureGift();
  if (!W.basket.length) addDefaultBasket();
  const g = buildGift();
  return `<h1>${img("gift")}LOOK!</h1>` + steps(4, 4) + giftView(g) +
    `<div class="summary"><div class="chip green">${img("player")}${esc(giftTo(g))}</div><div class="chip">📅 ${W.days} DAY${W.days > 1 ? "S" : ""}</div></div>` +
    `<div class="note">${clockSvg(0.17, "#4dc85c")}players see this in about 10 minutes · each player can claim it once</div>` +
    `<div class="yesno"><div class="btn green" onclick="confirmGift()">${img("cheer")}YES, GIVE IT</div><div class="btn red" onclick="go('home')">${img("stop")}NO</div></div>`;
};
async function confirmGift() {
  const g = buildGift(), t = now();
  const ok = await save(d => {
    d.gifts = d.gifts.filter(x => x.end > t - 86400);
    if (d.gifts.length >= 16) throw new Error("TOO MANY GIFTS. Stop old ones first.");
    d.gifts.push(g);
  }, `Keeper: gift ${g.id} to ${giftTo(g)}`, `GIFT SENT TO ${giftTo(g)}!`);
  if (ok) { resetWizard("gift"); go("home"); }
}

// ---------------------------------------------------------------- one player
function parseNames(s) { return String(s || "").split(/[,\n]/).map(x => x.trim()).filter(x => x.length > 0 && x.length <= 40).slice(0, 20); }
SCREENS.player = () => {
  const names = Array.isArray(W.giftTo) ? W.giftTo.join(", ") : "";
  return `<h1>${img("player")}GIFT ONE PLAYER</h1>` +
    `<label class="lbl">${img("player")}NAME (VRChat name)</label><textarea id="names" placeholder="SpookyFriend" oninput="namesChanged()">${esc(names)}</textarea>` +
    `<div class="small" style="color:var(--dim);margin-top:8px;font-size:20px">more names: put a comma between them</div><div id="namechips"></div>` +
    `<div class="navrow">${back("home")}<div class="btn green" onclick="namesNext()">NEXT ➡</div></div>`;
};
function namesChanged() { const n = parseNames($("#names").value); $("#namechips").innerHTML = `<div class="chips">${n.map(x => `<div class="chip green">${img("player")}${esc(x)}</div>`).join("")}</div>`; }
function namesNext() {
  const n = parseNames($("#names").value);
  if (!n.length) { toastErr("Type a name first"); return; }
  resetWizard("gift"); W.giftTo = n; go("gift");
}

// ---------------------------------------------------------------- wipe12: wipe one player's save (cheaters)
// The game reads d.wipes: a player with that VRChat name gets a fresh start ONCE per id (Fear, pets, eggs, rebirths,
// lab, quests back to zero). Paid things stay: store items, looks, decor, VIP. Works in any instance, you don't need to be there.
SCREENS.wipe = () => {
  const list = (FILE.wipes || []).slice().sort((a, b) => (b.id || 0) - (a.id || 0)).slice(0, 12);
  const nm = clean(W.wipeName || "", 40);
  return `<h1><span style="font-size:84px">💀</span>WIPE A PLAYER</h1>` +
    `<label class="lbl">${img("player")}NAME (VRChat name, exact)</label><input type="text" id="wipename" maxlength="40" placeholder="CheaterName" value="${esc(nm)}">` +
    `<div class="summary"><div class="chip">${img("fear")}${img("egg")}→ 0</div><div class="chip green">${img("gift")}PAID STAYS</div><div class="chip">1×</div></div>` +
    `<div class="yesno">${holdBtn("doWipe", "", "WIPE", "stop", "red")}</div>` +
    (list.length ? `<h2>${img("timeline")}WIPED</h2><div class="rows">${list.map(w => `<div class="row"><div class="emoji" style="font-size:60px">💀</div><div class="what">${esc(w.wipe)}<div class="when">${w.at ? fmtTime(w.at) : ""} · #${w.id}</div></div>${holdBtn("undoWipe", String(w.id), "UNDO", "stop", "grey", true)}</div>`).join("")}</div>` : "") +
    `<div class="navrow">${back("home")}</div>`;
};
document.addEventListener("input", e => { if (e.target && e.target.id === "wipename") W.wipeName = e.target.value; });
HOLD.doWipe = async () => {
  const nm = clean(W.wipeName || "", 40);
  if (!nm || /^(all|everyone)$/i.test(nm)) { toastErr("Type one VRChat name first"); return; }
  const ok = await save(d => {
    if (!Array.isArray(d.wipes)) d.wipes = [];
    const id = Math.max(d.wipe_seq || 0, ...d.wipes.map(w => w.id || 0)) + 1;   // ids never repeat
    d.wipe_seq = id;
    d.wipes.push({ wipe: nm, id, at: now() });
    if (d.wipes.length > 200) d.wipes = d.wipes.slice(-200);
  }, `Keeper: wipe ${nm}`, `${nm} WIPED`);
  if (ok) { W.wipeName = ""; render(); }
};
HOLD.undoWipe = async id => { if (await save(d => { d.wipes = (d.wipes || []).filter(w => String(w.id) !== String(id)); }, `Keeper: undo wipe ${id}`, "UNDONE")) render(); };

// ---------------------------------------------------------------- admin session
SCREENS.session = () => {
  const t = now(), open = FILE.admin_open_until > t;
  return `<h1>${img("session")}ADMIN SESSION</h1>` +
    `<div class="lock ${open ? "open" : ""}">${img(open ? "session" : "stop")}<div style="flex:1"><div class="st">${open ? "🔓 OPEN" : "🔒 CLOSED"}</div><div class="sub">${open ? `until ${fmtClock(FILE.admin_open_until)} · <span data-end="${FILE.admin_open_until}"></span> left` : "the in-world panel does nothing now"}</div></div></div>` +
    `<div class="yesno">` + (open
      ? `<div class="btn green" onclick="W.sess=3600;go('session-preview')">${img("session")}+1 HOUR</div>${holdBtn("closeSession", "", "CLOSE NOW", "stop", "red")}`
      : `<div class="btn green" onclick="W.sess=3600;go('session-preview')">${img("session")}OPEN 1 HOUR</div><div class="btn purple" onclick="W.sess=7200;go('session-preview')">${img("session")}OPEN 2 HOURS</div>`) + `</div>` +
    `<h2>${img("help")}THEN, IN THE WORLD:</h2><div class="how">
      <div class="box"><div class="key">F9</div><div>💻 DESKTOP<br>press <b>F9</b></div></div>
      <div class="box"><div class="wrist"><div class="arm"></div><div class="band"></div>${img("session")}</div><div>🥽 VR<br>gold key on your <b>LEFT WRIST</b></div></div>
    </div>` +
    `<label class="lbl">${img("banner")}BANNER BUTTON SAYS (optional)</label><input type="text" id="ptext" maxlength="80" placeholder="THE KEEPER IS HERE!" value="${esc(textOf(FILE.panel_text))}">` +
    `<div class="note">${clockSvg(0.17, "#4dc85c")}opens in the world in about 10 minutes</div>`;
};
SCREENS["session-preview"] = () => {
  if (!W.sess) W.sess = 3600;
  return `<h1>${img("session")}LOOK!</h1>` +
    `<div class="preview"><div class="eye"><span>👀</span>only YOU see this</div><div class="g-panel"><div class="hd">KEEPER PANEL</div>
      <div class="b">${img("banner")}BANNER</div><div class="b">${img("lucky")}LUCKY 10 MIN</div><div class="b">${img("egg")}EGG HERE</div><div class="b">🎆 FIREWORKS</div><div class="b x">✕ CLOSE</div></div></div>` +
    `<div class="summary"><div class="chip purple">${img("session")}${W.sess / 3600} HOUR${W.sess > 3600 ? "S" : ""}</div><div class="chip">until ${fmtClock(Math.max(now(), FILE.admin_open_until) + W.sess)}</div></div>` +
    `<div class="note">${clockSvg(0.17, "#4dc85c")}opens in the world in about 10 minutes · other players never see the panel</div>` +
    `<div class="yesno"><div class="btn green" onclick="confirmSession()">${img("cheer")}YES, OPEN</div><div class="btn red" onclick="go('session')">${img("stop")}NO</div></div>`;
};
async function confirmSession() {
  const add = W.sess || 3600, pt = clean(W.ptext !== undefined ? W.ptext : textOf(FILE.panel_text), 80);
  const ok = await save(d => {
    const t = now();
    d.admin_open_until = Math.min(t + 6 * 3600 - 60, Math.max(t, d.admin_open_until) + add);
    d.panel_text = pt;
  }, "Keeper: open admin session", "SESSION OPEN!");
  if (ok) go("session");
}
document.addEventListener("input", e => { if (e.target && e.target.id === "ptext") W.ptext = e.target.value; });
HOLD.closeSession = async () => { if (await save(d => { d.admin_open_until = 0; }, "Keeper: close admin session", "SESSION CLOSED")) render(); };

// ---------------------------------------------------------------- stop / delete
HOLD.stopEvent = async id => { if (await save(d => { const e = d.events.find(x => x.id === id); if (e) { e.stopped = true; e.end = Math.min(e.end, now()); } }, `Keeper: stop ${id}`, "STOPPED")) { closeModal(); render(); } };
HOLD.deleteEvent = async id => { if (await save(d => { d.events = d.events.filter(x => x.id !== id); }, `Keeper: delete ${id}`, "DELETED")) { closeModal(); render(); } };
HOLD.stopGift = async id => { if (await save(d => { const g = d.gifts.find(x => x.id === id); if (g) { g.stopped = true; g.end = Math.min(g.end, now()); } }, `Keeper: stop gift ${id}`, "GIFT STOPPED")) { closeModal(); render(); } };
HOLD.deleteGift = async id => { if (await save(d => { d.gifts = d.gifts.filter(x => x.id !== id); }, `Keeper: delete gift ${id}`, "GIFT DELETED")) { closeModal(); render(); } };
HOLD.cleanOld = async () => { const t = now(); if (await save(d => { d.events = d.events.filter(x => x.end > t); d.gifts = d.gifts.filter(x => x.end > t); }, "Keeper: clean up old", "OLD STUFF GONE")) render(); };

function openItem(kind, id) {
  const t = now(), isE = kind === "e";
  const x = (isE ? FILE.events : FILE.gifts).find(y => y.id === id); if (!x) return;
  const live = isLive(x, t), done = x.stopped || x.end <= t;
  const icon = isE ? evIcon(x) : "gift", name = isE ? evName(x) : giftName(x);
  const status = live ? `<span class="bad">● LIVE</span>` : done ? `✔ DONE` : `⏳ WAITING`;
  const m = document.createElement("div"); m.className = "modal"; m.id = "modal";
  m.onclick = e => { if (e.target === m) closeModal(); };
  m.innerHTML = `<div class="box"><div class="bighead">${img(icon)}<div>${esc(name)}<div style="font-family:Lexend;font-size:26px;margin-top:6px">${status}</div></div></div>` +
    `<div class="summary" style="justify-content:flex-start">${clockSvg(0.25)}<div class="chip">▶ ${fmtTime(x.start)}</div><div class="chip">⏹ ${fmtTime(x.end)}</div>${isE ? "" : `<div class="chip green">${img("player")}${esc(giftTo(x))}</div>`}</div>` +
    (isE ? gameView(x) : giftView(x)).replace('class="preview"', 'class="preview" style="margin-top:18px"') +
    `<div class="yesno">${live ? holdBtn(isE ? "stopEvent" : "stopGift", id, "STOP", "stop", "red") : ""}${!live ? holdBtn(isE ? "deleteEvent" : "deleteGift", id, "DELETE", "stop", "red") : ""}<div class="btn grey" onclick="closeModal()">✕ CLOSE</div></div></div>`;
  document.body.appendChild(m);
}
function closeModal() { const m = $("#modal"); if (m) m.remove(); }

// ---------------------------------------------------------------- timeline
SCREENS.timeline = () => {
  const t = now(), d0 = new Date(); d0.setHours(0, 0, 0, 0);
  let cols = "";
  for (let i = 0; i < 7; i++) {
    const a = Math.floor(d0.getTime() / 1000) + i * 86400, b = a + 86400, dd = new Date(a * 1000);
    const items = [];
    FILE.events.forEach(e => { if (e.start < b && e.end > a) items.push({ k: "e", x: e, s: e.start }); });
    FILE.gifts.forEach(g => { if (g.start < b && g.end > a && g.start >= a) items.push({ k: "g", x: g, s: g.start }); });
    if (FILE.admin_open_until > a && FILE.admin_open_until > t && FILE.admin_open_until - 3600 < b && i === 0) items.push({ k: "s", s: t });
    items.sort((p, q) => p.s - q.s);
    cols += `<div class="day ${i === 0 ? "today" : ""}"><div class="dn">${i === 0 ? "TODAY" : DAYS[dd.getDay()]}</div><div class="dd">${dd.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}</div>` +
      items.map(it => {
        if (it.k === "s") return `<div class="ev session" onclick="go('session')">${img("session")}SESSION<div class="tm">→ ${fmtClock(FILE.admin_open_until)}</div></div>`;
        const x = it.x, live = isLive(x, t), done = x.stopped || x.end <= t;
        const cls = `${it.k === "g" ? "gift" : ""} ${live ? "live" : ""} ${done ? "done" : ""}`;
        const ic = it.k === "e" ? evIcon(x) : "gift", nm = it.k === "e" ? evName(x) : "GIFT";
        return `<div class="ev ${cls}" onclick="openItem('${it.k}','${x.id}')">${img(ic)}${esc(nm)}<div class="tm">${fmtClock(Math.max(x.start, a))}–${x.end >= b ? "…" : fmtClock(x.end)}</div></div>`;
      }).join("") + `</div>`;
  }
  const old = FILE.events.some(e => e.end <= t) || FILE.gifts.some(g => g.end <= t);
  return `<h1>${img("timeline")}TIMELINE</h1>` +
    `<div class="chips" style="margin:-8px 0 18px"><div class="chip orange">🟧 EVENT</div><div class="chip green">🟩 GIFT</div><div class="chip purple">🟪 SESSION</div><div class="chip" style="border-color:var(--red2)">🔴 LIVE</div></div>` +
    `<div class="tl">${cols}</div>` +
    `<div class="navrow">${back("home")}${old ? holdBtn("cleanOld", "", "CLEAN UP OLD", "stop", "red") : ""}</div>`;
};

// ---------------------------------------------------------------- setup
SCREENS.setup = () => {
  const c = Cfg.get(), hasTok = !!Cfg.token(), mock = Cfg.isMock();
  const step = (n, text, pic) => `<div class="stepcard"><div class="n">${n}</div><div><div class="t">${text}</div>${pic ? `<img class="shot" src="setup/token_${n}.png" alt="">` : ""}</div></div>`;
  return `<h1>${img("setup")}SETUP</h1>` +
    `<div class="lock ${mock ? "" : "open"}">${img(mock ? "thinking" : "cheer")}<div><div class="st">${mock ? "PRACTICE MODE" : "CONNECTED ✔"}</div><div class="sub">${mock ? "nothing reaches the world yet" : "changes go to the world"}</div></div></div>` +
    `<h2>${img("session")}YOUR KEY (token)</h2>` +
    `<input type="password" id="tok" placeholder="${hasTok ? "•••••••• saved in this browser" : "paste github_pat_… here"}" autocomplete="off">` +
    `<div class="yesno" style="justify-content:flex-start"><div class="btn green" onclick="saveToken()">${img("session")}SAVE KEY</div><div class="btn blue" onclick="testToken()">🔍 TEST</div>${hasTok ? holdBtn("forgetToken", "", "FORGET KEY", "stop", "red") : ""}</div>` +
    `<div id="testres" style="font-size:30px;margin-top:14px"></div>` +
    `<div class="note" style="justify-content:flex-start">🔐 The key stays only in THIS browser. Never send it to anyone.</div>` +
    `<details><summary>⚙️ repo</summary><div class="formgrid" style="margin-top:12px">
      <label>owner<input type="text" id="c_owner" value="${esc(c.owner)}"></label><label>repo<input type="text" id="c_repo" value="${esc(c.repo)}"></label><label>branch<input type="text" id="c_branch" value="${esc(c.branch)}"></label></div>
      <div style="margin-top:12px"><div class="btn grey small" onclick="saveRepo()">✔ SAVE</div></div></details>` +
    `<h2>🌍 THE WORLD READS</h2><div class="mono">${esc(Cfg.worldUrl())}</div>` +
    `<h2>${img("help")}HOW TO MAKE THE KEY</h2>` +
    step(1, "github.com → your picture → <b>Settings</b>", true) +
    step(2, "<b>Developer settings</b> → <b>Fine-grained tokens</b> → <b>Generate new token</b>", true) +
    step(3, "Name: <b>keeper</b> · Expiry: <b>1 year</b> · Only <b>stealanightmare-data</b>", true) +
    step(4, "Permissions → <b>Contents</b> → <b>Read and write</b>", true) +
    step(5, "<b>Generate</b> → <b>Copy</b> → paste it above → <b>TEST</b> ✔", true) +
    (mock ? `<h2>${img("thinking")}PRACTICE</h2><div class="yesno" style="justify-content:flex-start">${holdBtn("clearPractice", "", "CLEAR PRACTICE", "stop", "red")}</div>` : "") +
    `<details><summary>📄 file</summary><pre class="mono" style="white-space:pre-wrap">${esc(JSON.stringify(FILE, null, 2))}</pre></details>`;
};
function saveToken() { const v = $("#tok").value.trim(); if (!v) { toastErr("Paste the key first"); return; } Cfg.setToken(v); refresh().then(() => testToken()); }
function saveRepo() { Cfg.set({ owner: $("#c_owner").value.trim(), repo: $("#c_repo").value.trim(), branch: $("#c_branch").value.trim() || "main", path: "events.json" }); refresh(); }
async function testToken() {
  const r = $("#testres");
  if (!Cfg.token()) { r.innerHTML = `<span class="bad">✗ no key saved</span>`; return; }
  if (Cfg.forcedMock()) { r.innerHTML = `<span class="bad">✗ practice link (?mock / ?demo) - open the page without it</span>`; return; }
  r.textContent = "…";
  try { await Store.test(); r.innerHTML = `<span class="ok">✔ WORKS!</span>`; } catch (e) { r.innerHTML = `<span class="bad">✗ ${esc(e.message)}</span>`; }
}
HOLD.forgetToken = () => { Cfg.setToken(""); refresh(); };
HOLD.clearPractice = () => { localStorage.removeItem(Cfg.MOCK); refresh(); };

// ============================================================ demo data (?demo=1) for screenshots
function seedDemo() {
  const t = now(), H = 3600, D = 86400;
  const at = (dow, h) => nextAt(dow, h);
  const d = emptyFile();
  d.updated = t; d.admin_open_until = t + 45 * 60; d.panel_text = "THE KEEPER IS HERE!";
  d.events = [
    { id: "e_demo1", type: "fear", mult: 2, start: t - 20 * 60, end: t + 100 * 60, title: "", sub: "", stopped: false },
    { id: "e_demo7", type: "nightmare", start: t - 6 * 60, end: t + 54 * 60, title: "", sub: "", stopped: false },
    { id: "a_demo1", type: "banner", start: t - 2 * 60, end: t + 13 * 60, title: "Welcome! Double fear all night, have fun!", sub: "", repeat: 0, stopped: false },
    { id: "e_demo2", type: "lucky", luck: 2, start: t + 3 * H, end: t + 4 * H, title: "", sub: "", stopped: false },
    { id: "e_demo3", type: "storm", kind: 0, start: at(5, 20), end: at(5, 20) + H, title: "", sub: "", stopped: false },
    { id: "e_demo4", type: "banner", start: at(6, 19), end: at(6, 19) + 2 * H, title: "SATURDAY PARTY AT 8!", sub: "", repeat: 30, stopped: false },
    { id: "e_demo5", type: "egg", where: -1, size: 3, start: at(0, 18), end: at(0, 18) + H, title: "", sub: "", stopped: false },
    { id: "e_demo6", type: "train", mult: 3, start: at(6, 20), end: at(6, 20) + 2 * H, title: "", sub: "", stopped: false },
    { id: "e_demo0", type: "grow", mult: 2, start: t - 26 * H, end: t - 24 * H, title: "", sub: "", stopped: false },
  ];
  d.gifts = [
    { id: "g_demo1", to: "all", start: t - H, end: t + 3 * D, items: [{ kind: "fear_min", n: 60 }, { kind: "item", key: "I_SKIP1H", n: 1 }], msg: "Thanks for playing!" },
    { id: "g_demo2", to: ["SpookyFriend"], start: t - 2 * H, end: t + D, items: [{ kind: "item", key: "I_PARTY30", n: 2 }], msg: "" },
  ];
  localStorage.setItem(Cfg.MOCK, JSON.stringify(d));
}

// ============================================================ boot
if (/[?&]demo=1/.test(location.search)) seedDemo();
refresh();
