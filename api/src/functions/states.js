const { app } = require("@azure/functions");
const { guard } = require("../auth");
const { getToken } = require("../token");

const OPENSKY = "https://opensky-network.org/api/states/all";
const CACHE_MS = 10000;
const cache = new Map();

app.http("states", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "states",
  handler: async (request) => {
    const denied = guard(request);
    if (denied) return denied;
    const box = {};
    for (const k of ["lamin", "lamax", "lomin", "lomax"]) {
      const v = Number(request.query.get(k));
      const limit = k.startsWith("la") ? 90 : 180;
      if (!Number.isFinite(v) || Math.abs(v) > limit) {
        return { status: 400, jsonBody: { error: `invalid ${k}` } };
      }
      box[k] = v.toFixed(3);
    }

    const qs = new URLSearchParams(box).toString();
    const hit = cache.get(qs);
    if (hit && Date.now() - hit.at < CACHE_MS) {
      return { status: 200, body: hit.body };
    }

    const t = await getToken();
    const res = await fetch(`${OPENSKY}?${qs}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
    if (!res.ok) {
      return { status: res.status === 429 ? 429 : 502, jsonBody: { error: `OpenSky ${res.status}` } };
    }
    const body = await res.text();
    if (cache.size > 200) cache.clear();
    cache.set(qs, { at: Date.now(), body });
    return { status: 200, headers: { "Content-Type": "application/json" }, body };
  },
});
