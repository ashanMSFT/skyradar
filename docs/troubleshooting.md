# Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| Status says "Location error" | Allow location for the site in the browser and OS. HTTPS is required. |
| Radar empty, "Updated…" shown, count 0 | No aircraft reported in range. Raise the range to 250 km. OpenSky coverage is community-based. |
| "Flight data error 502" | OpenSky returned an error or the API failed. Check the Static Web App → Functions/Logs and OpenSky status. |
| "Rate limit reached" | OpenSky throttling. The app backs off automatically; set your OpenSky credentials to raise limits. |
| Browser console: CORS error mentioning opensky-network.org | The front end is calling OpenSky directly. It must call `/api` (see `js/config.js`). |
| GitHub deploy fails with an authentication/token error | The `AZURE_STATIC_WEB_APPS_API_TOKEN` secret is missing or stale. Regenerate under Static Web App → Manage deployment token. |
| Aircraft type / airline rows missing | The aircraft isn't in OpenSky's database or the lookup failed; the basic details still show. Check `/api/aircraft/<icao24>` directly. |
| `/api/states` returns 404 | API not deployed. Check the workflow log for the API step and that `api_location` is `api`. |

## Lessons from the original setup
These approaches were tried and did not work in a locked-down tenant; they're recorded so you don't repeat them:
- **Calling OpenSky from GitHub Pages:** blocked by OpenSky's CORS policy (it only allows `https://opensky-network.org`).
- **Azure Function App (Flex Consumption):** deployment needs a storage account; an org policy disabled public network and shared-key access on it, and also blocked GitHub OIDC logins via Conditional Access.
- **Static Web Apps:** deploys with a token and needs no storage account, so it works where the above fail.
