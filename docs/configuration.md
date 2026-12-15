# Configuration reference

## Front end
| Setting | Location | Default | Notes |
| --- | --- | --- | --- |
| `API_BASE` | `js/config.js` | `/api` | Same-origin managed API; change only for a different backend |
| `SWEEP_MS` | `js/radar.js` | `30000` | Duration of one radar sweep rotation (kept equal to `BASE_INTERVAL`) |
| `FRAME_MS` | `js/radar.js` | `33` | Minimum time between radar frames (30 fps, the glasses panel rate) |
| `BASE_INTERVAL` | `js/main.js` | `30000` | Data refresh period (ms). Kept at 30 s to respect OpenSky rate limits |
| `MAX_INTERVAL` | `js/main.js` | `120000` | Upper bound of the back-off after HTTP 429 |
| `RANGES` | `js/main.js` | `25, 50, 100, 150, 250` | Km values the Range button cycles through (default start: 100) |

## API (`api/`)
| Setting | Where | Required | Purpose |
| --- | --- | --- | --- |
| `OPENSKY_CLIENT_ID` | Static Web App → Environment variables | No | OpenSky OAuth2 client ID |
| `OPENSKY_CLIENT_SECRET` | Static Web App → Environment variables | No | OpenSky OAuth2 client secret |
| `platform.apiRuntime` | `staticwebapp.config.json` | Yes | Node runtime for the API (`node:22`) |

Without the credentials, the API uses anonymous OpenSky access (lower rate limits).

Cache lifetimes are constants at the top of each file in `api/src/functions/` (`CACHE_MS`, `HIT_MS`, `MISS_MS`); see [api-reference.md](api-reference.md).

## GitHub
| Item | Type | Purpose |
| --- | --- | --- |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | Repository secret | Deployment token for the workflow |

## Where does each setting live?

```mermaid
flowchart LR
    subgraph Repo["Git repository (public)"]
        A[js/config.js, js/main.js, js/radar.js<br/>timings, ranges, API base]
        B[staticwebapp.config.json<br/>API runtime, headers]
        C[workflows]
    end
    subgraph GitHub["GitHub secrets"]
        D[AZURE_STATIC_WEB_APPS_API_TOKEN]
    end
    subgraph Azure["Azure portal"]
        E[OPENSKY_CLIENT_ID / SECRET]
    end
    D --> C
    E --> F[API at runtime]
```

Rule of thumb: tunable behaviour lives in the repo; anything secret lives only in GitHub or Azure.

## Why the refresh is 30 s
OpenSky limits API credits per day (a bounding-box query costs credits based on its area), so polling often is not recommended. The sweep rotation (30 s) is matched to the refresh period. Changing one does not change the other, so edit both constants together.
