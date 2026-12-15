# Architecture

## Components

```mermaid
flowchart TB
    subgraph Browser["Browser / glasses (no build step)"]
        HTML[index.html + css/styles.css]
        MAIN[js/main.js<br/>screens, polling, list, details]
        CLIENT[js/opensky.js<br/>fetch + per-session cache]
        RADAR[js/radar.js<br/>canvas, 30 fps]
        GEO[js/geo.js<br/>pure maths]
        ROWS[js/aircraft.js<br/>row builders]
        MAIN --> CLIENT
        MAIN --> RADAR
        MAIN --> GEO
        MAIN --> ROWS
        RADAR --> GEO
    end
    subgraph SWA["Azure Static Web Apps (same host)"]
        STATES[api/states]
        AIRCRAFT[api/aircraft]
        ROUTE[api/route]
        TOKEN[api/src/token.js<br/>OAuth2 token cache]
        STATES --> TOKEN
        AIRCRAFT --> TOKEN
    end
    CLIENT -->|fetch /api/...| STATES
    CLIENT --> AIRCRAFT
    CLIENT --> ROUTE
    STATES --> OS[(OpenSky)]
    AIRCRAFT --> HX[(hexdb.io)]
    AIRCRAFT -.fallback.-> OS
    ROUTE --> HX
```

| Layer | Files | Responsibility |
| --- | --- | --- |
| UI | `index.html`, `css/styles.css` | Three screens (start, radar, details), glasses-friendly styling |
| Logic | `js/main.js` | State, geolocation, polling timer, list rendering, navigation |
| Drawing | `js/radar.js` | Draws rings, sweep and aircraft; no input handling |
| Maths | `js/geo.js` | Distance, bearing, bounding box, projection onto the radar (unit-tested) |
| Data client | `js/opensky.js` | Calls `/api`, parses OpenSky state vectors, caches metadata |
| API | `api/src/functions/*.js` | Proxy + cache for OpenSky and hexdb.io |

## Screens and navigation

```mermaid
stateDiagram-v2
    [*] --> Start
    Start --> Locating: Select "Start radar"
    Locating --> Radar: GPS fix
    Locating --> Start: denied or timeout, Try again
    Radar --> Radar: Range button cycles range
    Radar --> Details: Select aircraft row, pushState
    Details --> Radar: Back gesture or Escape, focus restored
```

Each screen change adds a browser-history entry because the glasses' Back gesture is `history.back()`. That is why there is no Back button in the UI.

## The refresh loop

```mermaid
flowchart TD
    A[GPS fix] --> B[boundingBox lat, lon, range]
    B --> C[GET /api/states?lamin&lomin&lamax&lomax]
    C --> D{HTTP status}
    D -->|200| E[parseState each row<br/>drop rows without position]
    E --> F[radar.setData + renderList<br/>sorted by distance]
    F --> G[wait 30 s]
    D -->|429| H[interval x2, max 120 s<br/>show message]
    D -->|other| I[show error, keep old data]
    H --> G
    I --> G
    G -->|page visible| C
    G -->|page hidden| J[pause until visible again]
```

- The sweep animation (30 s per rotation) has the same length as the refresh period; they are not synchronised to each other.
- Polling stops while the page is hidden. Returning from the details screen refreshes only if the data is older than the interval.

## Opening an aircraft

```mermaid
sequenceDiagram
    participant U as User
    participant M as main.js
    participant A as /api/aircraft
    participant R as /api/route
    U->>M: Select aircraft row (Enter)
    M->>M: pushState, show basic details immediately
    par metadata
        M->>A: GET /api/aircraft/icao24
        A-->>M: model, type, registration, owner
    and route (only if callsign)
        M->>R: GET /api/route/callsign
        R-->>M: departure, arrival (or all stops)
    end
    M->>M: redraw details if same aircraft still open
```

Basic details come from data already loaded, so the screen is useful instantly; metadata is optional and failures are ignored.

## Radar maths

```mermaid
flowchart LR
    P[lat/lon of you and aircraft] --> D[distanceKm<br/>haversine]
    P --> B[bearingDeg<br/>0 = north]
    D --> X[radarPosition<br/>x = r sin bearing<br/>y = -r cos bearing]
    B --> X
    X --> C[canvas coordinates<br/>centre = you, edge = range]
```

North is always up. `boundingBox` turns "radius around me" into the rectangle OpenSky needs.

## Design decisions
- **No build or framework** on the front end: small app, trivial to host and audit.
- **Proxy required:** OpenSky allows cross-origin browser calls only from its own site.
- **Credentials stay server-side** in Azure environment variables.
- **Canvas is display-only; a focusable list drives selection**, because the glasses have no pointer.
- **XSS safety:** API strings are rendered with `textContent` only.
- **`geo.js` has no DOM dependencies**, so it is unit-tested in plain Node (`tests/`).
- **Caching in three places** (API memory, browser session, polling interval) to respect OpenSky credit limits.
