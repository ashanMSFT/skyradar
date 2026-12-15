# OpenSky and other data sources

## Where each piece of data comes from

```mermaid
flowchart LR
    subgraph OpenSky
        S[states/all<br/>position, altitude, speed,<br/>heading, callsign]
        M[metadata/aircraft<br/>fallback only]
    end
    subgraph hexdb["hexdb.io (free, no key)"]
        H1[aircraft: model, type code,<br/>registration, owner]
        H2[route: airports for a callsign]
        H3[airport: IATA code + name]
    end
    S --> Radar[Radar + list + basic details]
    H1 --> Details
    M -.-> Details[Details screen]
    H2 --> Details
    H3 --> Details
    CS[Callsign] -->|first 3 letters| AL[Airline code]
    AL --> Details
```

| Detail on screen | Source |
| --- | --- |
| Position, altitude, speed, heading, vertical rate, callsign, country | OpenSky `states/all` |
| Aircraft (manufacturer + model), type code, registration | hexdb.io, fallback OpenSky metadata |
| Airline / operator | hexdb.io owner (or OpenSky operator); airline code derived from the callsign |
| Departure, arrival (or full route) | hexdb.io route + airport |

Upstream OpenSky endpoint: `GET https://opensky-network.org/api/states/all?lamin&lomin&lamax&lomax` ([official docs](https://openskynetwork.github.io/opensky-api/rest.html)).

The browser never calls these directly. OpenSky's CORS policy only allows `https://opensky-network.org`, so the app calls the managed API ([azure-static-web-apps.md](azure-static-web-apps.md), [api-reference.md](api-reference.md)).

## Aircraft type and airline
Sources, in order: hexdb.io, then OpenSky metadata as fallback. Results are cached 24 h in the API (unknown aircraft 1 h) and per browser session. Test directly at `/api/aircraft/<icao24>`.

Coverage is incomplete. The airline code comes from the callsign (three letters then a digit, e.g. `UAL123` gives `UAL`). Private aircraft such as `N673JD` have no airline, so only owner/type rows appear when known.

## Departure and arrival airports
`/api/route/<callsign>` asks hexdb.io for the route and then for each airport's IATA code and name. Routes are **schedule-based and keyed by callsign**, so they can differ from the real flight (diversions, reused callsigns) and are missing for private flights. A callsign that flies several legs, often out and back (`DFW → ORD → DFW`), cannot be matched to the active leg, so the UI shows one "Route" row listing every stop. Cached 6 h (misses 30 min).

## Credentials

```mermaid
flowchart LR
    A[OpenSky account page<br/>create API client] --> B[client ID + secret]
    B --> C[Azure Static Web App<br/>Environment variables<br/>OPENSKY_CLIENT_ID / SECRET]
    C --> D[Function exchanges them<br/>for a short-lived token]
```

Create an **API client** on your OpenSky account page. Put the ID and secret **only** in the Static Web App environment variables; never in the repo, the browser or chat. Rotate them if exposed. Without them the API uses anonymous access, which has lower rate limits.

## Rate limits
```mermaid
flowchart LR
    B[Browser polls every 30 s] --> C[API cache 10 s]
    C --> O[OpenSky]
    O -->|429| X[API returns 429]
    X --> Y[Browser doubles wait:<br/>30 → 60 → 120 s max]
    Y -->|success| Z[back to 30 s]
```
