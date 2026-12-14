# Azure Function proxy

OpenSky only sends CORS headers for its own website, so browsers on `*.github.io` cannot call it directly. `api/` is a small Azure Function (`GET /api/states`) that:

- validates the bounding-box query,
- gets an OAuth2 token with your OpenSky client ID/secret (app settings, never in the repo),
- caches identical responses for 10 s to protect your rate limit,
- returns `Access-Control-Allow-Origin` for the Pages site only.

## Setup (Azure Portal)
1. **Create a resource → Function App**. Plan: **Flex Consumption** (or Consumption), runtime **Node.js 24**, OS Linux, pick a region. Note the app name.
2. Function App → **Settings → Environment variables**, add:
   - `OPENSKY_CLIENT_ID`
   - `OPENSKY_CLIENT_SECRET`
   - `ALLOWED_ORIGIN` = `https://ashanmsft.github.io` (lowercase, no trailing slash)
3. Open **Azure Cloud Shell** (portal top bar, `>_` icon, Bash) and create a deploy identity limited to the resource group:
   ```bash
   az ad sp create-for-rbac --name skyradar-deploy --role contributor \
     --scopes /subscriptions/<SUBSCRIPTION_ID>/resourceGroups/<RESOURCE_GROUP> --json-auth
   ```
   (`az account show --query id -o tsv` prints the subscription ID.) Flex Consumption has no publish profile, so deploys use this service principal.
4. GitHub repo → **Settings → Secrets and variables → Actions**:
   - secret `AZURE_CREDENTIALS` = the full JSON printed by the command
   - variable `AZURE_FUNCTIONAPP_NAME` = your Function App name
5. Run the **Deploy API** workflow (Actions tab).
6. Set `API_BASE` in `js/config.js` to `https://<app-name>.azurewebsites.net/api` and push.

Test: open `https://<app-name>.azurewebsites.net/api/states?lamin=32&lamax=34&lomin=-98&lomax=-95`.

## Local run
`cd api && npm install && func start` (Azure Functions Core Tools), with settings in `api/local.settings.json` (git-ignored).

## Notes
- The service principal secret expires (default 1 year); re-run the command to rotate `AZURE_CREDENTIALS`.
- Keep `ALLOWED_ORIGIN` as strict as possible.
