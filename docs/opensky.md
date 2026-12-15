# OpenSky API and authentication

Upstream endpoint: `GET https://opensky-network.org/api/states/all?lamin&lomin&lamax&lomax`
([official docs](https://openskynetwork.github.io/opensky-api/rest.html)).

The browser never calls OpenSky directly (CORS is restricted to opensky-network.org). It calls the managed API described in [azure-static-web-apps.md](azure-static-web-apps.md).

## Aircraft type and airline
When you select an aircraft, the app calls `GET /api/aircraft/<icao24>`, which looks the aircraft up and returns manufacturer, model, ICAO type code, registration and operator/owner. Sources, in order:

1. **[hexdb.io](https://hexdb.io)** (`https://hexdb.io/api/v1/aircraft/<icao24>`), a free keyless aircraft database; gives the model (e.g. `A320-232`), type code, registration and registered owner.
2. **OpenSky** aircraft metadata (`/api/metadata/aircraft/icao/<icao24>`) as a fallback; it can also include operator ICAO/IATA codes.

Results are cached for 24 h in the API (unknown aircraft for 1 h) and per browser session. Test it directly at `/api/aircraft/<icao24>`.

Coverage is incomplete: some aircraft are missing from both databases. The airline code is derived from the callsign (three letters + digits, e.g. `UAL123` -> `UAL`). Private aircraft (e.g. `N673JD`) have no airline, so only the owner/type rows appear when known.

## Departure and arrival airports
When a callsign is present, the app also calls `GET /api/route/<callsign>`, which uses hexdb.io (`https://hexdb.io/api/v1/route/icao/<callsign>`) to find the route and `https://hexdb.io/api/v1/airport/icao/<code>` for the IATA code and name of each airport. The panel shows "Departure" and "Arrival" rows such as `DFW / KDFW – Dallas Fort Worth International Airport`.

Routes are schedule-based and keyed by callsign, so they can differ from the actual flight (diversions, reused callsigns) and are missing for private/general-aviation flights. A callsign that flies several legs (often out and back, e.g. `DFW → ORD → DFW`) cannot be matched to the active leg, so the panel then shows a single "Route" row listing every stop instead of Departure/Arrival. Results are cached for 6 h (unknown routes for 30 min). Test it directly at `/api/route/<callsign>`.

## Credentials
Create an **API client** on your OpenSky account page to get a client ID and secret. Put them in the Static Web App environment variables `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET`. The proxy exchanges them for a bearer token (OAuth2 client-credentials). Without them it uses anonymous access, which has lower rate limits.

Never commit credentials or paste them in issues/chat; rotate them if exposed.

## Rate limits
The proxy caches identical queries for 10 s. On HTTP 429 the web app backs off exponentially (30 s → 120 s).
