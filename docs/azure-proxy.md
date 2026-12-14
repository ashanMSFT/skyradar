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
3. Open **Azure Cloud Shell** (Bash) and create a passwordless (OIDC) deploy identity limited to the resource group. Flex Consumption has no publish profile, and OIDC avoids client secrets (which some tenants restrict by policy):
   ```bash
   APP_ID=$(az ad app create --display-name skyradar-deploy-oidc --query appId -o tsv)
   az ad sp create --id $APP_ID
   SUB=$(az account show --query id -o tsv)
   az role assignment create --assignee $APP_ID --role Contributor --scope /subscriptions/$SUB/resourceGroups/<RESOURCE_GROUP>
   az ad app federated-credential create --id $APP_ID --parameters '{"name":"github-main","issuer":"https://token.actions.githubusercontent.com","subject":"repo:<GITHUB_USER>/skyradar:ref:refs/heads/main","audiences":["api://AzureADTokenExchange"]}'
   echo "client=$APP_ID tenant=$(az account show --query tenantId -o tsv) subscription=$SUB"
   ```
4. GitHub repo → **Settings → Secrets and variables → Actions**:
   - secrets `AZURE_CLIENT_ID`, `AZURE_TENANT_ID`, `AZURE_SUBSCRIPTION_ID` (values from the last line above)
   - variable `AZURE_FUNCTIONAPP_NAME` = your Function App name
5. Run the **Deploy API** workflow (Actions tab).
6. Set `API_BASE` in `js/config.js` to `https://<app-name>.azurewebsites.net/api` and push.

Test: open `https://<app-name>.azurewebsites.net/api/states?lamin=32&lamax=34&lomin=-98&lomax=-95`.

## Local run
`cd api && npm install && func start` (Azure Functions Core Tools), with settings in `api/local.settings.json` (git-ignored).

## Notes
- The federated credential only trusts workflows on the `main` branch of this repo; no secret exists to rotate.
- Keep `ALLOWED_ORIGIN` as strict as possible.
