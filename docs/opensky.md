# OpenSky API and authentication

Upstream endpoint: `GET https://opensky-network.org/api/states/all?lamin&lomin&lamax&lomax`
([official docs](https://openskynetwork.github.io/opensky-api/rest.html)).

The browser never calls OpenSky directly (CORS is restricted to opensky-network.org). It calls the managed API described in [azure-static-web-apps.md](azure-static-web-apps.md).

## Credentials
Create an **API client** on your OpenSky account page to get a client ID and secret. Put them in the Static Web App environment variables `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET`. The proxy exchanges them for a bearer token (OAuth2 client-credentials). Without them it uses anonymous access, which has lower rate limits.

Never commit credentials or paste them in issues/chat; rotate them if exposed.

## Rate limits
The proxy caches identical queries for 10 s. On HTTP 429 the web app backs off exponentially (15 s → 120 s).
