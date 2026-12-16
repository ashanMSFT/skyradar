# SkyRadar

*Ashan's Personal Air Traffic Radar.* A radar-style web app that shows aircraft flying above your current GPS location, using live data from the [OpenSky Network](https://opensky-network.org). It runs in any browser and is optimised for **Meta Ray-Ban Display glasses**. Static HTML/CSS/JS front end plus a small serverless API, hosted on **Azure Static Web Apps** and deployed from this repo with GitHub Actions.

**Live app:** https://thankful-stone-08f61ba10.8.azurestaticapps.net

## Big picture

```mermaid
flowchart LR
    You([You / glasses]) -->|opens| Site[Static site<br/>index.html, css, js]
    Site -->|GPS position| Phone[(Phone GPS)]
    Site -->|/api/states<br/>/api/aircraft/ICAO24<br/>/api/route/CALLSIGN| API[Managed API<br/>Azure Functions]
    API -->|OAuth2 token +<br/>flight states| OS[(OpenSky Network)]
    API -->|aircraft model,<br/>route, airports| HX[(hexdb.io)]
    GH[GitHub repo<br/>main branch] -->|GitHub Actions<br/>deploy token| Azure[Azure Static Web Apps]
    Azure --- Site
    Azure --- API
```

The browser never talks to OpenSky directly (OpenSky blocks it with CORS), so the API in `api/` sits in the middle, keeps your credentials secret and caches answers.

## Features
- Browser geolocation (or the paired phone's GPS on the glasses) centres the radar on you, north up
- Radar with range rings, a sweep that rotates once every 30 seconds in step with the data refresh, and heading-aware aircraft icons
- Adjustable range (25 / 50 / 100 / 150 / 250 km); data refreshes every 30 s, backing off when rate limited
- **Meta Ray-Ban Display ready:** 600x600 layout, focus-based navigation (touchpad / Neural Band), see [docs/meta-display-glasses.md](docs/meta-display-glasses.md)
- Select an aircraft for callsign, altitude, speed, heading, vertical rate, distance and direction, plus model, type code, registration, airline/operator and departure/arrival airports when known
- Personalised banner (edit `index.html` and `css/styles.css` to rebrand)
- OpenSky credentials are kept server-side (never in the browser or the repo)

## Documentation map

| Read this | When you want to know |
| --- | --- |
| [docs/how-it-was-built.md](docs/how-it-was-built.md) | The story: how and why the project got its shape, step by step |
| [docs/architecture.md](docs/architecture.md) | How the code fits together, with flow charts |
| [docs/api-reference.md](docs/api-reference.md) | The three `/api` endpoints, request/response and caching |
| [docs/opensky.md](docs/opensky.md) | Data sources, credentials, rate limits |
| [docs/meta-display-glasses.md](docs/meta-display-glasses.md) | How the UI works on the glasses |
| [docs/azure-static-web-apps.md](docs/azure-static-web-apps.md) | Hosting and the deploy pipeline, setup step by step |
| [docs/access-pin.md](docs/access-pin.md) | PIN lock: how it works and how to set `APP_PIN` |
| [docs/project-management.md](docs/project-management.md) | Work items, sprints, board, PR workflow |
| [docs/configuration.md](docs/configuration.md) | Every setting and secret |
| [docs/troubleshooting.md](docs/troubleshooting.md) | Symptom → fix, plus lessons learned |
| [CONTRIBUTING.md](CONTRIBUTING.md) · [SECURITY.md](SECURITY.md) | Working on the repo safely |

## Repository layout

| Path | Purpose |
| --- | --- |
| `index.html`, `css/`, `js/` | Front end (no build step) |
| `js/main.js` | App wiring: screens, polling, aircraft list, details |
| `js/geo.js` | Pure geo maths (distance, bearing, bounding box, radar projection) |
| `js/radar.js` | Display-only canvas radar and sweep (30 fps, only while visible) |
| `js/opensky.js` | Client for the `/api` endpoints |
| `js/aircraft.js` | Builds the aircraft / airline / route rows for the details screen |
| `js/config.js` | API base URL (`/api`) |
| `api/` | Azure Functions (Node.js): `states`, `aircraft`, `route`, shared `token.js` |
| `staticwebapp.config.json` | Static Web Apps config (API runtime, headers) |
| `tests/` | Unit tests (`node --test`) |
| `.github/workflows/` | CI tests and Azure deployment |
| `docs/` | Documentation |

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
Optionally put `OPENSKY_CLIENT_ID` / `OPENSKY_CLIENT_SECRET` in `api/local.settings.json` (git-ignored); without them the API uses anonymous OpenSky access.

## Deploy your own copy
Full walkthrough with diagrams: [docs/azure-static-web-apps.md](docs/azure-static-web-apps.md). In short:
1. Create a **Static Web App** (Free plan, deployment source **Other**).
2. Copy its deployment token into the GitHub secret `AZURE_STATIC_WEB_APPS_API_TOKEN`.
3. Add `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET` as environment variables on the Static Web App.
4. Push to `main` (or run the workflow manually).

## Limitations
- Geolocation needs HTTPS (provided by Static Web Apps) and your permission.
- OpenSky data is community-sourced; coverage and rate limits vary, and anonymous access has the lowest limits.
- Aircraft model and route data (hexdb.io) is community-maintained and incomplete; routes are schedule-based and can be wrong for a given flight.
- Not for navigation or safety-critical use.

## License
[MIT](LICENSE)
