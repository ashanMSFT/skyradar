# Architecture

```
index.html ─ js/main.js (wiring, UI, polling)
               ├─ js/opensky.js  client for the proxy (fetch, parsing)
               ├─ js/aircraft.js aircraft type / airline rows
               ├─ js/geo.js      pure math: distance, bearing, bounding box, radar projection
               └─ js/radar.js    canvas rendering and hit-testing
```

## Flow
1. `navigator.geolocation.watchPosition` yields the user's position.
2. `boundingBox()` converts position + range to the `lamin/lomin/lamax/lomax` query.
3. `OpenSkyClient.fetchStates()` calls `/api/states` (the proxy, which forwards to OpenSky) and maps state vectors to objects.
4. `Radar` projects each aircraft with `radarPosition()` (north up, centre = you) and draws it.
5. The sweep animation (15 s per rotation) matches the data polling period of 15 s; HTTP 429 doubles the interval up to 120 s.

## Aircraft details
`js/main.js` shows basic details immediately, then calls `/api/aircraft/<icao24>` for type and operator, and re-renders if the same aircraft is still selected. See [opensky.md](opensky.md).

## Why a proxy
OpenSky blocks cross-origin browser calls (CORS) from anything except its own site, so the app calls the Static Web Apps managed API (`api/`, Azure Functions) that forwards requests, holds your OpenSky credentials as server-side settings, and caches responses. See [azure-static-web-apps.md](azure-static-web-apps.md).

## Design decisions
- **No build/framework** on the front end: small app, trivial to host and audit.
- **Credentials stay server-side** in Azure app settings.
- **XSS safety**: API strings are rendered via `textContent` only.
- `geo.js` and `aircraft.js` have no DOM dependencies so they are unit-tested in Node (`tests/`).
