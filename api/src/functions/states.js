const { app } = require("@azure/functions");

const OPENSKY = "https://opensky-network.org/api/states/all";
const TOKEN_URL =
  "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";
const CACHE_MS = 10000;

let token = null;
let tokenExpiry = 0;
const cache = new Map();

async function getToken() {
  const { OPENSKY_CLIENT_ID: id, OPENSKY_CLIENT_SECRET: secret } = process.env;
  if (!id || !secret) return null;
  if (token && Date.now() < tokenExpiry) return token;
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "client_credentials", client_id: id, client_secret: secret }),
  });
  if (!res.ok) return null; // fall back to anonymous
  const data = await res.json();
  token = data.access_token;
  tokenExpiry = Date.now() + (data.expires_in - 30) * 1000;
  return token;
}

app.http("states", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "states",
  handler: async (request) => {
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
