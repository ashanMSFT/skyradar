const { app } = require("@azure/functions");
const { guard } = require("../auth");
const { getToken } = require("../token");

const META = "https://opensky-network.org/api/metadata/aircraft/icao";
const HIT_MS = 24 * 3600 * 1000; // aircraft details rarely change
const MISS_MS = 3600 * 1000;
const cache = new Map();

const pick = (m) => ({
  registration: m.registration || null,
  manufacturer: m.manufacturerName || null,
  model: m.model || null,
  typecode: m.typecode || null,
  operator: m.operator || null,
  operatorIcao: m.operatorIcao || null,
  operatorIata: m.operatorIata || null,
  owner: m.owner || null,
});

// hexdb.io: free, keyless aircraft database; primary source for the model name.
async function fromHexdb(icao24) {
  try {
    const res = await fetch(`https://hexdb.io/api/v1/aircraft/${icao24}`);
    if (!res.ok) return null;
    const m = await res.json();
    if (!m || m.status === "404" || (!m.Type && !m.Registration)) return null;
    return {
      registration: m.Registration || null,
      manufacturer: m.Manufacturer || null,
      model: m.Type || null,
      typecode: m.ICAOTypeCode || null,
      operator: m.RegisteredOwners || null,
      operatorIcao: null,
      operatorIata: null,
      owner: m.RegisteredOwners || null,
    };
  } catch {
    return null;
  }
}

async function fromOpenSky(icao24) {
  try {
    const t = await getToken();
    const res = await fetch(`${META}/${icao24}`, { headers: t ? { Authorization: `Bearer ${t}` } : {} });
    if (!res.ok) return null;
    return pick(await res.json());
  } catch {
    return null;
  }
}

app.http("aircraft", {
  methods: ["GET"],
  authLevel: "anonymous",
  route: "aircraft/{icao24}",
  handler: async (request) => {
    const denied = guard(request);
    if (denied) return denied;
    const icao24 = String(request.params.icao24 || "").toLowerCase();
    if (!/^[0-9a-f]{6}$/.test(icao24)) {
      return { status: 400, jsonBody: { error: "invalid icao24" } };
    }

    const hit = cache.get(icao24);
    if (hit && Date.now() < hit.expires) return { status: hit.status, jsonBody: hit.body };

    let body = await fromHexdb(icao24);
    if (!body) body = await fromOpenSky(icao24);
    if (!body) {
      cache.set(icao24, { status: 404, body: { error: "unknown aircraft" }, expires: Date.now() + MISS_MS });
      return { status: 404, jsonBody: { error: "unknown aircraft" } };
    }
    if (cache.size > 2000) cache.clear();
    cache.set(icao24, { status: 200, body, expires: Date.now() + HIT_MS });
    return { status: 200, jsonBody: body };
  },
});
