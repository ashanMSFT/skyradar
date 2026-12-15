# SkyRadar

*Ashan's Personal Air Traffic Radar.* A radar-style web app that shows aircraft flying above your current GPS location, using live data from the [OpenSky Network](https://opensky-network.org). Static HTML/CSS/JS front end plus a small serverless API, hosted on **Azure Static Web Apps** and deployed from this repo with GitHub Actions.

**Live app:** https://thankful-stone-08f61ba10.8.azurestaticapps.net

## Features
- Browser geolocation centres the radar on you (north is up)
- Personalised banner: "Ashan's Personal Air Traffic Radar" (edit `index.html` and `css/styles.css` to rebrand)
- Radar canvas with range rings, a sweep that completes one rotation every 30 seconds, in step with the data refresh, and heading-aware aircraft icons
- Adjustable range (25–250 km); data refreshes every 30 s, with back-off when rate limited
- Optimised for **Meta Ray-Ban Display glasses** (600x600, touchpad/Neural Band navigation) and also works in any browser: see [docs/meta-display-glasses.md](docs/meta-display-glasses.md)
- Select an aircraft from the focusable list (Tab/arrow keys, or the glasses' touchpad/band) for callsign, altitude, speed, heading, vertical rate, distance and direction, plus aircraft model, type code, registration, airline/operator and departure/arrival airports when known (data from hexdb.io with OpenSky as fallback, see [docs/opensky.md](docs/opensky.md))
- OpenSky credentials are kept server-side (never in the browser or the repo)

## How it works
```
Browser ──► /api/states, /api/aircraft/<icao24> (Azure Static Web Apps managed API) ──► OpenSky Network (+ hexdb.io for aircraft model)
  │                  holds OpenSky client ID/secret, caches responses
  └─ static site: index.html, css/, js/
```
OpenSky only allows browser (CORS) requests from its own website, so the browser cannot call it directly. The managed API in `api/` forwards requests and adds your OpenSky credentials. More in [docs/architecture.md](docs/architecture.md).

## Repository layout
| Path | Purpose |
| --- | --- |
| `index.html`, `css/`, `js/` | Front end (no build step) |
| `js/geo.js` | Pure geo maths (distance, bearing, bounding box, radar projection) |
| `js/radar.js` | Display-only canvas rendering and sweep animation (30 fps, only while visible) |
| `js/opensky.js` | Client for the `/api/states` and `/api/aircraft/<icao24>` endpoints |
| `js/aircraft.js` | Builds the aircraft type / airline rows (airline code from callsign fallback) |
| `js/config.js` | API base URL (`/api`) |
| `api/` | Azure Functions (Node.js) proxy (`states` from OpenSky, `aircraft` from hexdb.io / OpenSky) |
| `staticwebapp.config.json` | Static Web Apps config (API runtime, headers) |
| `tests/` | Unit tests (`node --test`) |
| `.github/workflows/` | CI and Azure deployment |
| `docs/` | Detailed documentation |

## Run locally
Requires Node 18+.
```bash
git clone https://github.com/ashanMSFT/skyradar.git
cd skyradar
npm test      # unit tests
npm start     # static server on http://localhost:8080 (no API)
```
`npm start` serves the front end only, so no aircraft appear. To run the API too, use the [SWA CLI](https://azure.github.io/static-web-apps-cli/):
```bash
cd api && npm install && cd ..
npx @azure/static-web-apps-cli start . --api-location api
```
(optionally put `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` in `api/local.settings.json`, which is git-ignored; without them the API uses anonymous OpenSky access).

## Deploy your own copy
Full walkthrough: [docs/azure-static-web-apps.md](docs/azure-static-web-apps.md). In short:
1. Create a **Static Web App** (Free plan, deployment source **Other**).
2. Copy its deployment token into the GitHub secret `AZURE_STATIC_WEB_APPS_API_TOKEN`.
3. Add `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` as environment variables on the Static Web App (get them from your OpenSky account → API client).
4. Push to `main` (or run the workflow manually).

## Documentation
- [Architecture](docs/architecture.md)
- [Azure Static Web Apps setup](docs/azure-static-web-apps.md)
- [OpenSky API & credentials](docs/opensky.md)
- [Meta Ray-Ban Display glasses](docs/meta-display-glasses.md)
- [Configuration reference](docs/configuration.md)
- [Troubleshooting](docs/troubleshooting.md)
- [Contributing](CONTRIBUTING.md) · [Security](SECURITY.md)

## Limitations
- Geolocation needs HTTPS (provided by Static Web Apps) and your permission.
- OpenSky data is community-sourced; coverage and rate limits vary, and anonymous access has the lowest limits.
- Aircraft model data (hexdb.io) is community-maintained and incomplete.
- Not for navigation or safety-critical use.

## License
[MIT](LICENSE)
