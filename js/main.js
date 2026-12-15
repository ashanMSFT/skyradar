import { boundingBox, distanceKm, bearingDeg, cardinal } from "./geo.js";
import { OpenSkyClient } from "./opensky.js";
import { Radar } from "./radar.js";
import { getToken, login, clearToken } from "./auth.js";
import { aircraftRows, routeRows } from "./aircraft.js";

const $ = (id) => document.getElementById(id);
const BASE_INTERVAL = 30000;
const MAX_INTERVAL = 120000;
const RANGES = [25, 50, 100, 150, 250];

const radar = new Radar($("radar"));
const client = new OpenSkyClient();
radar.rangeKm = 100;
let user = null;
let aircraft = [];
let interval = BASE_INTERVAL;
let timer = null;
let lastFetch = 0;
let watching = false;
let view = "pin";
let lastOpened = null;

function showView(name) {
  view = name;
  for (const v of ["pin", "start", "radar", "details"]) $(`${v}-view`).hidden = v !== name;
  radar.setRunning(name === "radar" && !document.hidden);
}

function setStatus(msg, isError = false) {
  const el = $("status");
  el.textContent = msg;
  el.classList.toggle("error", isError);
}

function showStart(msg, label) {
  $("start-msg").textContent = msg;
  $("start").textContent = label;
  showView("start");
  $("start").focus();
}

/* ---------- aircraft list (the focusable alternative to clicking blips) ---------- */

function inRange() {
  if (!user) return [];
  return aircraft
    .map((a) => ({ a, d: distanceKm(user.lat, user.lon, a.lat, a.lon) }))
    .filter((x) => x.d <= radar.rangeKm)
    .sort((x, y) => x.d - y.d);
}

function renderList() {
  const list = $("list");
  const focusedId = list.contains(document.activeElement) ? document.activeElement.dataset.icao : null;
  const items = inRange();
  $("count").textContent = items.length;

  if (!items.length) {
    const li = document.createElement("li");
    li.className = "empty";
    li.textContent = "No aircraft in range. Try a bigger range.";
    list.replaceChildren(li);
    radar.select(null);
    return;
  }
  const frag = document.createDocumentFragment();
  for (const { a, d } of items) {
    const b = bearingDeg(user.lat, user.lon, a.lat, a.lon);
    const alt = a.geoAlt ?? a.baroAlt;
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.icao = a.icao24;
    const cs = document.createElement("span");
    cs.className = "cs";
    cs.textContent = a.callsign || a.icao24;
    const meta = document.createElement("span");
    meta.className = "meta";
    meta.textContent = `${alt != null ? `${Math.round(alt * 3.281).toLocaleString()} ft · ` : ""}${d.toFixed(0)} km ${cardinal(b)}`;
    btn.append(cs, meta);
    li.append(btn);
    frag.append(li);
  }
  list.replaceChildren(frag);
  const keep = focusedId && list.querySelector(`button[data-icao="${focusedId}"]`);
  if (keep) keep.focus({ preventScroll: true });
  if (!items.some((x) => x.a.icao24 === radar.selected)) radar.select(null);
}

$("list").addEventListener("focusin", (e) => {
  const id = e.target.dataset?.icao;
  if (id) radar.select(id);
});
$("list").addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-icao]");
  const a = btn && aircraft.find((x) => x.icao24 === btn.dataset.icao);
  if (a) openDetails(a);
});

/* ---------- details screen ---------- */

function renderDetails(a) {
  const d = distanceKm(user.lat, user.lon, a.lat, a.lon);
  const b = bearingDeg(user.lat, user.lon, a.lat, a.lon);
  const alt = a.geoAlt ?? a.baroAlt;
  const rows = [
    ["Callsign", a.callsign || "—"],
    ["ICAO24", a.icao24],
    ["Country", a.country],
    ["Altitude", alt != null ? `${Math.round(alt * 3.281).toLocaleString()} ft` : "—"],
    ["Speed", a.velocity != null ? `${Math.round(a.velocity * 1.944)} kt` : "—"],
    ["Heading", a.track != null ? `${Math.round(a.track)}°` : "—"],
    ["Vertical", a.vertRate != null ? `${Math.round(a.vertRate * 196.85)} ft/min` : "—"],
    ["Distance", `${d.toFixed(1)} km ${cardinal(b)}`],
    ["Status", a.onGround ? "On ground" : "Airborne"],
  ];
  let meta = null;
  let route = null;
  const draw = () => {
    const dl = document.createElement("dl");
    for (const [k, v] of [...rows, ...aircraftRows(meta, a.callsign), ...routeRows(route)]) {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v; // textContent: API data is never injected as HTML
      dl.append(dt, dd);
    }
    $("details").replaceChildren(dl);
  };
  draw();
  const stillOpen = () => view === "details" && lastOpened === a.icao24;
  client
    .fetchAircraft(a.icao24)
    .then((m) => {
      meta = m;
      if (stillOpen()) draw();
    })
    .catch(() => {}); // details are optional; keep the basic panel
  if (a.callsign) {
    client
      .fetchRoute(a.callsign)
      .then((r) => {
        route = r;
        if (stillOpen()) draw();
      })
      .catch(() => {});
  }
}

function openDetails(a) {
  lastOpened = a.icao24;
  history.pushState({ icao24: a.icao24 }, "");
  showView("details");
  renderDetails(a);
  $("details").scrollTop = 0;
  $("details").focus();
}

// The glasses' Back gesture steps browser history, so no in-app Back button is needed.
window.addEventListener("popstate", () => {
  showView("radar");
  const btn = lastOpened && $("list").querySelector(`button[data-icao="${lastOpened}"]`);
  (btn || $("range")).focus();
  if (Date.now() - lastFetch > BASE_INTERVAL) refresh();
});
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && view === "details") history.back(); // desktop convenience
});

/* ---------- data polling ---------- */

async function refresh() {
  clearTimeout(timer);
  if (!user || document.hidden) return;
  try {
    aircraft = await client.fetchStates(boundingBox(user.lat, user.lon, radar.rangeKm));
    lastFetch = Date.now();
    radar.setData(user, aircraft);
    interval = BASE_INTERVAL;
    renderList();
    setStatus(`Updated ${new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}`);
  } catch (e) {
    if (e.status === 429) interval = Math.min(interval * 2, MAX_INTERVAL);
    setStatus(e.message || "Could not load flight data", true);
  }
  timer = setTimeout(refresh, interval);
}

document.addEventListener("visibilitychange", () => {
  radar.setRunning(view === "radar" && !document.hidden);
  if (document.hidden) clearTimeout(timer);
  else if (user) refresh();
});

/* ---------- location ---------- */

function onFix(pos) {
  const first = !user;
  user = { lat: pos.coords.latitude, lon: pos.coords.longitude };
  radar.setData(user, aircraft);
  if (first) {
    showView("radar");
    $("range").focus();
    setStatus("Loading aircraft…");
    refresh();
  }
}

function onGeoError(err) {
  if (user) return; // keep using the last known position
  const denied = err.code === 1;
  showStart(
    denied
      ? "Location is blocked. Allow location for this app, then try again."
      : "Could not get your location. Check the phone's GPS and try again.",
    "Try again",
  );
}

function startLocating() {
  if (!navigator.geolocation) return showStart("Geolocation is not supported on this device.", "Try again");
  $("start").disabled = true;
  $("start-msg").textContent = "Getting your location…";
  navigator.geolocation.getCurrentPosition(
    (pos) => {
      $("start").disabled = false;
      onFix(pos);
      if (!watching) {
        watching = true;
        navigator.geolocation.watchPosition(onFix, () => {}, { enableHighAccuracy: false, maximumAge: 60000, timeout: 60000 });
      }
    },
    (err) => {
      $("start").disabled = false;
      onGeoError(err);
    },
    { enableHighAccuracy: false, maximumAge: 60000, timeout: 20000 },
  );
}

// Location is requested from an explicit action, as recommended for the glasses.
$("start").addEventListener("click", startLocating);

$("range").addEventListener("click", () => {
  const next = RANGES[(RANGES.indexOf(radar.rangeKm) + 1) % RANGES.length];
  radar.rangeKm = next;
  $("range").textContent = `Range ${next} km`;
  if (user) refresh();
});

/* ---------- PIN screen: on-screen keypad, operable with arrows + Enter ---------- */

let pin = "";
let reveal = false;
const MAX_PIN = 64;
const row = (str) => str.split("");
// Pages keep each grid small so arrow-key navigation stays short on the glasses.
const PAGES = {
  abc: row("abcdefghijklmnopqrstuvwxyz"),
  ABC: row("ABCDEFGHIJKLMNOPQRSTUVWXYZ"),
  "123": row("0123456789!@#$%^&*()-_=+"),
  "#+=": row("[]{};:'\",.<>/?\\|`~"),
};
let page = "abc";

function makeKey(label, onClick, cls = "") {
  const b = document.createElement("button");
  b.type = "button";
  b.textContent = label;
  if (cls) b.className = cls;
  b.addEventListener("click", onClick);
  return b;
}

function renderKeypad(focusLabel) {
  const pad = $("keypad");
  pad.replaceChildren();
  for (const ch of PAGES[page]) pad.append(makeKey(ch, () => typeChar(ch)));
  const ctl = document.createElement("div");
  ctl.className = "ctl";
  for (const name of Object.keys(PAGES)) {
    ctl.append(makeKey(name, () => { page = name; renderKeypad(name); }, name === page ? "on" : ""));
  }
  ctl.append(makeKey("Del", () => { pin = pin.slice(0, -1); drawPin(); }));
  ctl.append(makeKey(reveal ? "Hide" : "Show", () => { reveal = !reveal; drawPin(); renderKeypad(reveal ? "Hide" : "Show"); }));
  ctl.append(makeKey("Unlock", submitPin, "go"));
  pad.append(ctl);
  if (focusLabel) [...pad.querySelectorAll("button")].find((x) => x.textContent === focusLabel)?.focus();
}

function typeChar(ch) {
  if (pin.length < MAX_PIN) pin += ch;
  drawPin();
}

function drawPin() {
  $("pin-dots").textContent = pin ? (reveal ? pin : "●".repeat(pin.length)) : "\u00a0";
}

async function submitPin() {
  if (!pin) return;
  $("pin-msg").textContent = "Checking…";
  try {
    await login(pin);
    pin = "";
    drawPin();
    showStart("Show aircraft flying above you.", "Start radar");
  } catch (e) {
    pin = "";
    drawPin();
    $("pin-msg").textContent = e.message;
    $("keypad").querySelector("button").focus();
  }
}

// Desktop keyboards can type the PIN directly.
document.addEventListener("keydown", (e) => {
  if (view !== "pin" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key.length === 1 && e.key !== " ") typeChar(e.key);
  else if (e.key === "Backspace") { pin = pin.slice(0, -1); drawPin(); }
});

function lockApp(msg = "Enter your PIN") {
  clearToken();
  clearTimeout(timer);
  pin = "";
  drawPin();
  $("pin-msg").textContent = msg;
  page = "abc";
  renderKeypad();
  showView("pin");
  $("keypad").querySelector("button").focus();
}
client.onUnauthorized = () => lockApp("Session expired. Enter your PIN");

if (getToken()) {
  showView("start");
  $("start").focus();
} else {
  lockApp();
}
