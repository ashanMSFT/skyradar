# SkyRadar

A radar-style web app that shows aircraft flying above your current GPS location, using live data from the [OpenSky Network](https://opensky-network.org). Pure static HTML/CSS/JS – no build step, hosted on Azure Static Web Apps (deployed from GitHub Actions).

**Live demo:** see the URL on your Static Web App's Overview page (`https://<name>.azurestaticapps.net`).

## Features
- Browser geolocation centers the radar on you
- Radar canvas with range rings, rotating sweep, heading-aware aircraft icons
- Adjustable range (25–250 km), auto-refresh every 15 s with back-off on rate limits
- Click an aircraft for callsign, altitude, speed, heading, vertical rate, distance/direction
- Optional OpenSky API client credentials, kept server-side in an Azure Function proxy

## Run locally
```bash
git clone https://github.com/ashanMSFT/skyradar.git
cd skyradar
npm start        # serves http://localhost:8080 (geolocation works on localhost)
npm test         # unit tests (Node 18+)
```

## Deploy
Follow [docs/azure-static-web-apps.md](docs/azure-static-web-apps.md): create a free Static Web App, add its deployment token as the `AZURE_STATIC_WEB_APPS_API_TOKEN` secret, set your OpenSky credentials as app settings, then push to `main`.

## Docs
- [Architecture](docs/architecture.md)
- [Azure Static Web Apps setup](docs/azure-static-web-apps.md)
- [OpenSky API & authentication](docs/opensky.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## Limitations
- Geolocation requires HTTPS (Static Web Apps provides it) and your permission.
- Anonymous OpenSky access is rate limited; credentials increase limits. Coverage depends on community receivers.
- Not for navigation or safety-critical use.

## License
MIT
