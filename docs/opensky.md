# OpenSky API and authentication

Upstream endpoint: `GET https://opensky-network.org/api/states/all?lamin&lomin&lamax&lomax`
([official docs](https://openskynetwork.github.io/opensky-api/rest.html)).

The browser never calls OpenSky directly (CORS is restricted to opensky-network.org). It calls the managed API described in [azure-static-web-apps.md](azure-static-web-apps.md).

## Aircraft type and airline
When you select an aircraft, the app calls `GET /api/aircraft/<icao24>`, which proxies OpenSky's aircraft database (`/api/metadata/aircraft/icao/<icao24>`) and returns manufacturer, model, ICAO type code, registration, operator name and its ICAO/IATA codes. Results are cached for 24 h in the API (unknown aircraft for 1 h) and per browser session.

Coverage is incomplete: some aircraft are missing from the database. If there is no operator record, the airline code is derived from the callsign (three letters + digits, e.g. `UAL123` -> `UAL`). Private aircraft (e.g. `N673JD`) have no airline, so only the owner/type rows appear when known.

## Credentials
Create an **API client** on your OpenSky account page to get a client ID and secret. Put them in the Static Web App environment variables `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET`. The proxy exchanges them for a bearer token (OAuth2 client-credentials). Without them it uses anonymous access, which has lower rate limits.

Never commit credentials or paste them in issues/chat; rotate them if exposed.

## Rate limits
The proxy caches identical queries for 10 s. On HTTP 429 the web app backs off exponentially (15 s → 120 s).
