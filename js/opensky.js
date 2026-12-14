import { API_BASE } from "./config.js";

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
  async fetchStates(box) {
    const res = await fetch(`${API_BASE}/states?${new URLSearchParams(box)}`);
    if (res.status === 429) throw new OpenSkyError("Rate limit reached – slowing down", 429);
    if (!res.ok) throw new OpenSkyError(`Flight data error ${res.status}`, res.status);
    const data = await res.json();
    return (data.states || []).map(parseState).filter((a) => a.lat != null && a.lon != null);
  }
}
