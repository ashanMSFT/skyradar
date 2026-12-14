import { boundingBox, distanceKm, bearingDeg, cardinal } from "./geo.js";
import { OpenSkyClient } from "./opensky.js";
import { Radar } from "./radar.js";
import { aircraftRows, routeRows } from "./aircraft.js";

const $ = (id) => document.getElementById(id);
const BASE_INTERVAL = 15000;
const MAX_INTERVAL = 120000;

$("radar-wrap").hidden = false;
const radar = new Radar($("radar"));
let user = null;
const client = new OpenSkyClient();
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
  const render = (extra) => {
    const dl = document.createElement("dl");
    for (const [k, v] of [...rows, ...extra]) {
      const dt = document.createElement("dt");
      const dd = document.createElement("dd");
      dt.textContent = k;
      dd.textContent = v; // textContent: API data is never injected as HTML
      dl.append(dt, dd);
    }
    el.replaceChildren(dl);
  };
  let meta = null;
  let route = null;
  const draw = () => render([...aircraftRows(meta, a.callsign), ...routeRows(route)]);
  draw();
  client
    .fetchAircraft(a.icao24)
    .then((m) => {
      meta = m;
      if (radar.selected === a.icao24) draw();
    })
    .catch(() => {}); // details are optional; keep the basic panel
  if (a.callsign) {
    client
      .fetchRoute(a.callsign)
      .then((r) => {
        route = r;
        if (radar.selected === a.icao24) draw();
      })
      .catch(() => {});
  }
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

locate();
