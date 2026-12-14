# Azure Static Web Apps deployment

SkyRadar is hosted on **Azure Static Web Apps (Free plan)**: the static site plus a managed Azure Functions API (`api/`, route `/api/states`). The API is needed because OpenSky only allows browser (CORS) requests from its own website. It:

- validates the bounding-box query,
- exchanges your OpenSky client ID/secret for an OAuth2 token (stored as app settings, never in the repo),
- caches identical responses for 10 s to protect your rate limit.

Deployment uses a deployment token, so no Azure login, storage account or service principal is involved.

## Setup
1. Azure Portal → **Create a resource → Static Web App**.
   - Plan: **Free**. Region: nearest.
   - Deployment details: choose **Other** (not GitHub). The GitHub workflow is already in this repo.
2. After creation, open the resource → **Overview → Manage deployment token** → copy the token.
3. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**:
   `AZURE_STATIC_WEB_APPS_API_TOKEN` = the token.
4. Static Web App → **Settings → Environment variables**, add:
   - `OPENSKY_CLIENT_ID`
   - `OPENSKY_CLIENT_SECRET`
5. Run **Actions → Deploy to Azure Static Web Apps → Run workflow** (or push to `main`).
6. Open the site URL from the Overview page (`https://<name>.azurestaticapps.net`).

## Local run
`npm start` serves the front end only. To run the API too, use the [SWA CLI](https://azure.github.io/static-web-apps-cli/): `npx @azure/static-web-apps-cli start . --api-location api`, with settings in `api/local.settings.json` (git-ignored).

## Notes
- The managed API cannot be called from other origins; the site and API live on the same host by design.
- Free plan limits apply (bandwidth and API size); see the Azure pricing page.
