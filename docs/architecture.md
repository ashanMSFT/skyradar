# Architecture

```
index.html ─ js/main.js (wiring, UI, polling)
               ├─ js/opensky.js  API client (fetch, optional OAuth2 token, parsing)
               ├─ js/geo.js      pure math: distance, bearing, bounding box, radar projection
               └─ js/radar.js    canvas rendering and hit-testing
```

## Flow
1. `navigator.geolocation.watchPosition` yields the user's position.
2. `boundingBox()` converts position + range to the `lamin/lomin/lamax/lomax` query.
3. `OpenSkyClient.fetchStates()` calls `/api/states/all` and maps state vectors to objects.
4. `Radar` projects each aircraft with `radarPosition()` (north up, centre = you) and draws it.
5. Polling every 15 s; HTTP 429 doubles the interval up to 120 s.

## Design decisions
- **No build/framework**: small app, trivial to host and audit.
- **No backend**: credentials are optional and stay in localStorage. See [opensky.md](opensky.md).
- **XSS safety**: API strings are rendered via `textContent` only.
- `geo.js` has no DOM dependencies so it is unit-tested in Node (`tests/`).
