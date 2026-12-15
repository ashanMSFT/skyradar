# Azure Static Web Apps deployment

SkyRadar is hosted on **Azure Static Web Apps (Free plan)**: the static site plus a managed Azure Functions API (`api/`). The API is needed because OpenSky only allows browser (CORS) requests from its own website.

Deployment uses a **deployment token**, so no Azure login, storage account or service principal is involved. That is what made it work in a locked-down tenant (see [troubleshooting.md](troubleshooting.md)).

## Deploy pipeline

```mermaid
flowchart LR
    DEV[git push to main] --> GH[GitHub]
    GH --> CI[CI workflow<br/>npm test, Node 22]
    GH --> DEP[Deploy workflow<br/>azure-static-web-apps.yml]
    SEC[(Secret<br/>AZURE_STATIC_WEB_APPS_API_TOKEN)] --> DEP
    DEP -->|uploads app_location '/'<br/>and api_location 'api'<br/>skip_app_build| SWA[Azure Static Web App]
    ENV[(Environment variables<br/>OPENSKY_CLIENT_ID / SECRET)] --> SWA
    SWA --> URL[https://NAME.azurestaticapps.net]
```

- `skip_app_build: true`: the front end has no build step, files are served as they are.
- The API is built by the action from `api/package.json` (Node 22 runtime, set in `staticwebapp.config.json`).
- Every push to `main` deploys; you can also run it by hand under **Actions**.

## Request routing at runtime

```mermaid
flowchart TD
    R[Request to the site] --> P{Path}
    P -->|/api/*| F[Managed Functions API]
    P -->|css, js, index.html| S[Static files]
    P -->|anything else| FB[navigationFallback → /index.html]
    F --> OS[(OpenSky / hexdb.io)]
```

Because the site and API share one host, calls are same-origin and need no CORS setup.

## Setup, step by step
1. Azure Portal → **Create a resource → Static Web App**. Plan **Free**, region nearest you. Deployment details: **Other** (not GitHub), because the workflow already exists in this repo.
2. Open the resource → **Overview → Manage deployment token** → copy the token.
3. GitHub repo → **Settings → Secrets and variables → Actions → New repository secret**: name `AZURE_STATIC_WEB_APPS_API_TOKEN`, value = the token.
4. Static Web App → **Settings → Environment variables**, add `OPENSKY_CLIENT_ID` and `OPENSKY_CLIENT_SECRET`.
5. **Actions → Deploy to Azure Static Web Apps → Run workflow** (or push to `main`).
6. Open the URL from the Overview page.

```mermaid
flowchart TD
    A[Create Static Web App<br/>Free, source: Other] --> B[Copy deployment token]
    B --> C[Add GitHub secret]
    A --> D[Add OpenSky env vars in Azure]
    C --> E[Run / push → workflow deploys]
    D --> E
    E --> F{Green?}
    F -->|yes| G[Open site URL]
    F -->|no| H[See troubleshooting.md]
```

## Local run
`npm start` serves the front end only. To run the API too, use the [SWA CLI](https://azure.github.io/static-web-apps-cli/): `npx @azure/static-web-apps-cli start . --api-location api`, with settings in `api/local.settings.json` (git-ignored).

## Notes
- The managed API cannot be called from other origins; the site and API live on the same host by design.
- Free plan limits apply (bandwidth, API size); see the Azure pricing page.
- Pasting secrets in chat or committing them is never needed; if one leaks, rotate it (new deployment token, new OpenSky secret, revoke GitHub tokens).
