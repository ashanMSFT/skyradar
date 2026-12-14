const API = "https://opensky-network.org/api/states/all";
const TOKEN_URL =
  "https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token";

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

export class OpenSkyClient {
  /** @param {{clientId?: string, clientSecret?: string}} [credentials] optional OAuth2 client credentials */
  constructor(credentials = {}) {
    this.credentials = credentials;
    this.token = null;
    this.tokenExpiry = 0;
  }

  async #getToken() {
    const { clientId, clientSecret } = this.credentials;
    if (!clientId || !clientSecret) return null;
    if (this.token && Date.now() < this.tokenExpiry) return this.token;
    const res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });
    if (!res.ok) throw new OpenSkyError("Authentication failed", res.status);
    const data = await res.json();
    this.token = data.access_token;
    this.tokenExpiry = Date.now() + (data.expires_in - 30) * 1000;
    return this.token;
  }

  async fetchStates(box) {
    const url = `${API}?${new URLSearchParams(box)}`;
    let headers = {};
    try {
      const token = await this.#getToken();
      if (token) headers = { Authorization: `Bearer ${token}` };
    } catch (e) {
      // Fall back to anonymous access if the token request fails (e.g. CORS).
      this.authError = e;
    }
    const res = await fetch(url, { headers });
    if (res.status === 429) throw new OpenSkyError("Rate limit reached – slowing down", 429);
    if (!res.ok) throw new OpenSkyError(`OpenSky error ${res.status}`, res.status);
    const data = await res.json();
    return (data.states || []).map(parseState).filter((a) => a.lat != null && a.lon != null);
  }
}
