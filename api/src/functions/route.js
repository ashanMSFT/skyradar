const { app } = require("@azure/functions");
const { guard } = require("../auth");

const HIT_MS = 6 * 3600 * 1000;
const MISS_MS = 1800 * 1000;
const cache = new Map();
const airports = new Map();

async function getJson(url) {
  try {
    const res = await fetch(url);
    return res.ok ? await res.json() : null;
  } catch {
    return null;
  }
}

async function airport(icao) {
  if (airports.has(icao)) return airports.get(icao);
  const m = await getJson(`https://hexdb.io/api/v1/airport/icao/${icao}`);
  const a = { icao, iata: (m && m.iata) || null, name: (m && m.airport) || null };
  airports.set(icao, a);
  return a;
}

app.http("route", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "route/{callsign}",
  handler: async (request) => {
    const denied = guard(request);
    if (denied) return denied;
    const callsign = String(request.params.callsign || "").toUpperCase();
    if (!/^[A-Z0-9]{2,8}$/.test(callsign)) {
      return { status: 400, jsonBody: { error: "invalid callsign" } };
    }

    const hit = cache.get(callsign);
    if (hit && Date.now() < hit.expires) return { status: hit.status, jsonBody: hit.body };

    // hexdb.io route data is schedule-based, so it can differ from the actual flight.
    const r = await getJson(`https://hexdb.io/api/v1/route/icao/${callsign}`);
    const codes = r && typeof r.route === "string" ? r.route.split("-").filter(Boolean) : [];
    if (codes.length < 2) {
      cache.set(callsign, { status: 404, body: { error: "unknown route" }, expires: Date.now() + MISS_MS });
      return { status: 404, jsonBody: { error: "unknown route" } };
    }

    const stops = await Promise.all(codes.map(airport));
    const body = { departure: stops[0], arrival: stops[stops.length - 1], stops };
    if (cache.size > 2000) cache.clear();
    cache.set(callsign, { status: 200, body, expires: Date.now() + HIT_MS });
    return { status: 200, jsonBody: body };
  },
});
