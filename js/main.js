import { boundingBox, distanceKm, bearingDeg, cardinal } from "./geo.js";
import { OpenSkyClient } from "./opensky.js";
import { Radar } from "./radar.js";

const $ = (id) => document.getElementById(id);
const CRED_KEY = "skyradar.credentials";
const BASE_INTERVAL = 15000;
const MAX_INTERVAL = 120000;

function loadCredentials() {
  try {
    return JSON.parse(localStorage.getItem(CRED_KEY)) || {};
  } catch {
    return {};
  }
}

$("radar-wrap").hidden = false;
const radar = new Radar($("radar"));
let user = null;
let client = new OpenSkyClient(loadCredentials());
let interval = BASE_INTERVAL;
let timer = null;

function setStatus(msg, isError = false) {
  const el = $("status");
  el.textContent = msg;
  el.classList.toggle("error", isError);
}

function showDetails(a) {
  const el = $("details");
  if (!a || !user) {
    el.replaceChildren(Object.assign(document.createElement("p"), { textContent: "Click an aircraft on the radar." }));
    return;
  }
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
  const dl = document.createElement("dl");
  for (const [k, v] of rows) {
    const dt = document.createElement("dt");
    const dd = document.createElement("dd");
    dt.textContent = k;
    dd.textContent = v; // textContent: API data is never injected as HTML
    dl.append(dt, dd);
  }
  el.replaceChildren(dl);
}
radar.onSelect = showDetails;

async function refresh() {
  clearTimeout(timer);
  if (!user) return;
  try {
    const list = await client.fetchStates(boundingBox(user.lat, user.lon, radar.rangeKm));
    radar.setData(user, list);
    interval = BASE_INTERVAL;
    const inRange = list.filter(
      (a) => distanceKm(user.lat, user.lon, a.lat, a.lon) <= radar.rangeKm,
    ).length;
    $("count").textContent = inRange;
    setStatus(`Updated ${new Date().toLocaleTimeString()}`);
  } catch (e) {
    if (e.status === 429) interval = Math.min(interval * 2, MAX_INTERVAL);
    setStatus(e.message || "Could not load flight data", true);
  }
  timer = setTimeout(refresh, interval);
}

function locate() {
  if (!navigator.geolocation) return setStatus("Geolocation is not supported", true);
  setStatus("Getting your location…");
  navigator.geolocation.watchPosition(
    (pos) => {
      const first = !user;
      user = { lat: pos.coords.latitude, lon: pos.coords.longitude };
      radar.setData(user, radar.aircraft);
      $("location").textContent = `${user.lat.toFixed(3)}, ${user.lon.toFixed(3)}`;
      if (first) refresh();
    },
    (err) => setStatus(`Location error: ${err.message}`, true),
    { enableHighAccuracy: false, maximumAge: 60000 },
  );
}

$("range").addEventListener("input", (e) => {
  radar.rangeKm = Number(e.target.value);
  $("range-label").textContent = `${radar.rangeKm} km`;
});
$("range").addEventListener("change", refresh);

const dialog = $("settings");
$("settings-btn").addEventListener("click", () => {
  const c = loadCredentials();
  $("client-id").value = c.clientId || "";
  $("client-secret").value = c.clientSecret || "";
  dialog.showModal();
});
$("settings-form").addEventListener("submit", (e) => {
  const clientId = $("client-id").value.trim();
  const clientSecret = $("client-secret").value.trim();
  if (e.submitter?.value === "cancel") return;
  if (e.submitter?.value === "clear" || !clientId || !clientSecret) {
    localStorage.removeItem(CRED_KEY);
  } else {
    localStorage.setItem(CRED_KEY, JSON.stringify({ clientId, clientSecret }));
  }
  client = new OpenSkyClient(loadCredentials());
  refresh();
});

locate();
