import { API_BASE } from "./config.js";
import { apiFetch } from "./auth.js";

// Indices of the OpenSky state vector array.
// https://openskynetwork.github.io/opensky-api/rest.html#response
export function parseState(s) {
  return {
    icao24: s[0],
    callsign: (s[1] || "").trim(),
    country: s[2],
    lon: s[5],
    lat: s[6],
    baroAlt: s[7],
    onGround: s[8],
    velocity: s[9], // m/s
    track: s[10], // degrees clockwise from north
    vertRate: s[11], // m/s
    geoAlt: s[13],
  };
}

export class OpenSkyError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

/** Talks to the Azure Function proxy; OpenSky itself blocks cross-origin browser calls. */
export class OpenSkyClient {
  /** Set by the app; called when the PIN token is rejected. */
  onUnauthorized = null;

  get = (url) => apiFetch(url, this.onUnauthorized);

  async fetchStates(box) {
    const res = await this.get(`${API_BASE}/states?${new URLSearchParams(box)}`);
    if (res.status === 429) throw new OpenSkyError("Rate limit reached – slowing down", 429);
    if (!res.ok) throw new OpenSkyError(`Flight data error ${res.status}`, res.status);
    const data = await res.json();
    return (data.states || []).map(parseState).filter((a) => a.lat != null && a.lon != null);
  }

  /** Aircraft metadata (type, registration, operator), or null if unknown. Cached per session. */
  async fetchAircraft(icao24) {
    if (!this.meta) this.meta = new Map();
    if (this.meta.has(icao24)) return this.meta.get(icao24);
    const res = await this.get(`${API_BASE}/aircraft/${encodeURIComponent(icao24)}`);
    if (res.status === 404) {
      this.meta.set(icao24, null);
      return null;
    }
    if (!res.ok) throw new OpenSkyError(`Aircraft lookup error ${res.status}`, res.status);
    const data = await res.json();
    this.meta.set(icao24, data);
    return data;
  }

  /** {departure, arrival} airports for a callsign, or null if unknown. Cached per session. */
  async fetchRoute(callsign) {
    if (!this.routes) this.routes = new Map();
    if (this.routes.has(callsign)) return this.routes.get(callsign);
    const res = await this.get(`${API_BASE}/route/${encodeURIComponent(callsign)}`);
    if (res.status === 404) {
      this.routes.set(callsign, null);
      return null;
    }
    if (!res.ok) throw new OpenSkyError(`Route lookup error ${res.status}`, res.status);
    const data = await res.json();
    this.routes.set(callsign, data);
    return data;
  }
}
