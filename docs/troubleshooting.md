# Troubleshooting

## Quick diagnosis

```mermaid
flowchart TD
    A[Something is wrong] --> B{Site loads?}
    B -->|no| C[Check the Deploy workflow in Actions]
    B -->|yes| D{Start screen error?}
    D -->|Location blocked / could not get location| E[Allow location; on glasses check phone GPS; Try again]
    D -->|no| F{Radar shows aircraft?}
    F -->|count 0| G[Raise range; coverage is community based]
    F -->|status red| H[Open /api/states?lamin=..&lomin=..&lamax=..&lomax=.. directly]
    H -->|429| I[Rate limit: wait, add OpenSky credentials]
    H -->|502| J[OpenSky or API error: check Static Web App logs]
    H -->|404| K[API not deployed: check workflow api_location]
    F -->|yes but missing model / route| L[Open /api/aircraft/ICAO24 or /api/route/CALLSIGN]
```

## Symptoms
| Symptom | Cause / fix |
| --- | --- |
| "Location is blocked" / "Could not get your location" | Allow location for the site (browser and OS). HTTPS is required. On the glasses the position comes from the paired phone: enable its location services, then select **Try again**. |
| Radar empty, "Updated…" shown, 0 aircraft | None reported in range. Press **Range** to go up to 250 km. OpenSky coverage is community-based. |
| "Flight data error 502" | OpenSky or the API failed. Check Static Web App → Functions/Logs and OpenSky status. |
| "Rate limit reached" | OpenSky throttling. The app backs off automatically (30 → 120 s); set OpenSky credentials to raise limits. |
| Browser console: CORS error mentioning opensky-network.org | The front end is calling OpenSky directly. It must call `/api` (see `js/config.js`). |
| Deploy fails with an authentication/token error | `AZURE_STATIC_WEB_APPS_API_TOKEN` is missing or stale. Regenerate under Static Web App → Manage deployment token. |
| Deploy fails with an empty `app-name` / token error | The secret name is wrong or empty. |
| CI fails on `npm test` with a module error | The test glob must be `node --test tests/*.test.mjs` (Node 22 treats a directory as a module). |
| Aircraft model / airline rows missing | The aircraft isn't in hexdb.io or OpenSky data, or the lookup failed. Basic details still show. Test `/api/aircraft/<icao24>`. |
| Departure/arrival missing or a "Route" row with several airports | No route for that callsign (private flights), or an out-and-back callsign so the active leg is unknown. See [opensky.md](opensky.md). |
| `/api/...` returns 404 | API not deployed. Check the workflow log and that `api_location` is `api`. |
| Node 20 deprecation warnings in Actions | Warnings only; no action needed. |

## Lessons from the original setup
These approaches were tried and did not work in a locked-down Azure tenant. They are recorded so they are not repeated.

```mermaid
flowchart TD
    A[Goal: show live OpenSky data] --> B[Call OpenSky from the browser<br/>on GitHub Pages]
    B -->|CORS: only opensky-network.org allowed| X1[Blocked]
    X1 --> C[Need a proxy]
    C --> D[Azure Function App<br/>Flex Consumption]
    D --> E1[No publish profile on Flex]
    D --> E2[Service principal secrets blocked by policy]
    D --> E3[GitHub OIDC blocked by Conditional Access]
    D --> E4[Storage: public access off + shared keys off,<br/>org policy resets any change]
    E1 & E2 & E3 & E4 --> X2[Could not deploy]
    X2 --> F[Azure Static Web Apps, Free<br/>managed API + deployment token]
    F --> OK[Works]
```

- **Calling OpenSky from GitHub Pages:** blocked by CORS.
- **Azure Function App (Flex Consumption):** needs a storage account; org policy disabled its network and key access, and also blocked other login routes.
- **Static Web Apps:** deploys with a token and needs no storage account, so it works where the above fail.

## Cloud Shell tip
When pasting commands into Azure Cloud Shell, paste a single line; multi-line pastes can add stray bracketed-paste characters.
