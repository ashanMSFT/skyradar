# Configuration reference

## Front end
| Setting | Location | Default | Notes |
| --- | --- | --- | --- |
| `API_BASE` | `js/config.js` | `/api` | Same-origin managed API; change only for a different backend |
| `SWEEP_MS` | `js/radar.js` | `5000` | Duration of one radar sweep rotation |
| `BASE_INTERVAL` | `js/main.js` | `15000` | Data refresh period (ms). Kept at 15 s to respect OpenSky rate limits |
| `MAX_INTERVAL` | `js/main.js` | `120000` | Upper bound of the back-off after HTTP 429 |
| Range slider | `index.html` | 100 km (25–250) | Radius of the radar |

## API (`api/`)
| Setting | Where | Required | Purpose |
| --- | --- | --- | --- |
| `OPENSKY_CLIENT_ID` | Static Web App → Environment variables | No | OpenSky OAuth2 client ID |
| `OPENSKY_CLIENT_SECRET` | Static Web App → Environment variables | No | OpenSky OAuth2 client secret |
| `platform.apiRuntime` | `staticwebapp.config.json` | Yes | Node runtime for the API (`node:22`) |

Without the credentials, the API uses anonymous OpenSky access (lower rate limits).

## GitHub
| Item | Type | Purpose |
| --- | --- | --- |
| `AZURE_STATIC_WEB_APPS_API_TOKEN` | Repository secret | Deployment token for the workflow |

## Why the refresh is 15 s, not 5 s
OpenSky limits API credits per day (a bounding-box query costs credits based on area). Polling every 5 s would exhaust a free account quickly, so the sweep animation (5 s per rotation) is independent from the data refresh (15 s).
