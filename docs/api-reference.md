# API reference

The API is Azure Functions code in `api/`, deployed with the site as the Static Web Apps **managed API**. All routes are `GET`, anonymous and same-origin (`/api/...`). They exist so the browser never calls OpenSky or hexdb.io directly.

| Route | Upstream | Cache in API |
| --- | --- | --- |
| `/api/states` | OpenSky `states/all` | 10 s per query |
| `/api/aircraft/{icao24}` | hexdb.io, fallback OpenSky metadata | 24 h (misses 1 h) |
| `/api/route/{callsign}` | hexdb.io route + airport | 6 h (misses 30 min) |

The cache is in function memory, so it resets when the instance restarts. Treat it as best effort.

## `GET /api/states?lamin&lomin&lamax&lomax`
Live aircraft inside a bounding box.

```mermaid
flowchart TD
    A[Request] --> B{4 numbers in range?<br/>lat 90, lon 180}
    B -->|no| E400[400 invalid ...]
    B -->|yes| C{cached under 10 s?}
    C -->|yes| R200[200 cached body]
    C -->|no| D[getToken]
    D --> F[fetch OpenSky with Bearer token<br/>or anonymously]
    F --> G{ok?}
    G -->|429| E429[429]
    G -->|other error| E502[502]
    G -->|yes| H[cache + 200 JSON]
```

Response: OpenSky's JSON (`{ time, states: [[icao24, callsign, country, ..., lon, lat, baroAlt, onGround, velocity, track, vertRate, ..., geoAlt, ...]] }`). The front end maps the array indices in `parseState()` (`js/opensky.js`).

## `GET /api/aircraft/{icao24}`
`icao24` is 6 hex digits, otherwise `400`.

```mermaid
flowchart TD
    A[icao24] --> B{cached?}
    B -->|yes| Z[return cached]
    B -->|no| C[hexdb.io /aircraft/icao24]
    C -->|found| OK[build response]
    C -->|nothing| D[OpenSky /metadata/aircraft/icao/icao24]
    D -->|found| OK
    D -->|nothing| NF[404 unknown aircraft, cached 1 h]
    OK --> S[cache 24 h, 200]
```

Response fields (null when unknown): `registration`, `manufacturer`, `model`, `typecode`, `operator`, `operatorIcao`, `operatorIata`, `owner`.

## `GET /api/route/{callsign}`
Callsign is 2-8 letters/digits, otherwise `400`.

```mermaid
flowchart TD
    A[callsign] --> B{cached?}
    B -->|yes| Z[return cached]
    B -->|no| C[hexdb.io /route/icao/callsign]
    C -->|no route or under 2 airports| NF[404 unknown route, cached 30 min]
    C -->|e.g. KDFW-KORD-KDFW| D[look up each airport:<br/>IATA code + name]
    D --> S[200 departure, arrival, stops<br/>cached 6 h]
```

Response: `{ departure, arrival, stops }`, each airport `{ icao, iata, name }`. When `stops` has more than two entries (an out-and-back), the UI shows one "Route" row instead of guessing the active leg.

## Authentication to OpenSky (`api/src/token.js`)

```mermaid
sequenceDiagram
    participant F as Function
    participant K as OpenSky auth server
    participant O as OpenSky API
    F->>F: token cached and not expired?
    alt need new token
        F->>K: POST client_credentials<br/>(OPENSKY_CLIENT_ID / SECRET)
        K-->>F: access_token, expires_in
    end
    F->>O: GET ... Authorization: Bearer token
```

Without the two environment variables the function sends anonymous requests (lower limits). The secret never leaves the server.
