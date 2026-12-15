# How it was built

A walk-through of how SkyRadar got its shape, so you can understand the decisions later. For the current design see [architecture.md](architecture.md).

## Timeline

```mermaid
timeline
    title SkyRadar evolution
    section v1 Concept
        Static radar app : HTML/CSS/JS, no build step
                         : Geolocation + canvas radar
                         : Tests for the maths, CI, docs
    section v2 Hosting
        CORS discovered : OpenSky blocks browser calls
        Function App attempts : blocked by tenant policy
        Static Web Apps : managed API + token deploy works
    section v3 Features
        Sweep and refresh timing : 5 s idea → 15 s → now 30 s
        Aircraft details : model, registration, airline
        Route : departure / arrival airports
        Banner : personalised branding
    section v4 Glasses
        Meta Ray-Ban Display : focus-based UI, Start button
                             : list-driven selection, Back via history
```

## Decision flow

```mermaid
flowchart TD
    Q1{Can the browser call OpenSky?} -->|No, CORS| P[Add a proxy API]
    P --> Q2{Where to host it?}
    Q2 -->|Function App| N1[Failed: tenant policies]
    Q2 -->|Static Web Apps managed API| Y1[Chosen: token deploy,<br/>same-origin, free]
    Y1 --> Q3{Aircraft type data?}
    Q3 -->|OpenSky metadata only| N2[Often empty]
    Q3 -->|hexdb.io first, OpenSky fallback| Y2[Chosen]
    Y2 --> Q4{Route data?}
    Q4 -->|First and last stop| N3[Out-and-back showed same airport]
    Q4 -->|List every stop when more than 2| Y3[Chosen]
    Y3 --> Q5{Glasses input?}
    Q5 -->|Click on canvas| N4[No pointer on glasses]
    Q5 -->|Focusable list + buttons| Y4[Chosen]
```

## What was learned
- Check browser-access rules (CORS) of an API **before** designing around it.
- Prefer hosting that matches your organisation's policies; a deployment token avoided most blockers.
- Free community data is incomplete; always show the basic details and treat extras as optional.
- Design for the input device first: the glasses only give focus movement and Enter.
- Cache at every layer to stay within free API limits.

## Build and release flow

```mermaid
flowchart LR
    E[Edit code or docs] --> T[npm test]
    T --> C[git commit]
    C --> P[git push main]
    P --> CI[CI: tests]
    P --> D[Deploy: Azure Static Web Apps]
    D --> L[Live in about 2 minutes]
```

## Where to change things

| I want to… | Edit |
| --- | --- |
| Change the title/banner | `index.html`, `css/styles.css` |
| Change refresh or sweep time | `BASE_INTERVAL` in `js/main.js`, `SWEEP_MS` in `js/radar.js` |
| Change the range steps | `RANGES` in `js/main.js` |
| Add a detail row | `js/aircraft.js` (+ API field if new data) |
| Add a data source | new file in `api/src/functions/`, client method in `js/opensky.js`, docs |
| Change colours / sizes | `css/styles.css`, constants in `js/radar.js` |
