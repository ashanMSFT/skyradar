# SkyRadar

A radar-style web app that shows aircraft flying above your current GPS location, using live data from the [OpenSky Network](https://opensky-network.org). Pure static HTML/CSS/JS – no build step, hosted on GitHub Pages.

**Live demo:** https://ashanMSFT.github.io/skyradar/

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
1. **Proxy:** follow [docs/azure-proxy.md](docs/azure-proxy.md) (free-tier Azure Function) and set `API_BASE` in `js/config.js`.
2. **Site:** pushing to `main` runs `.github/workflows/pages.yml`. One-time: **Settings → Pages → Source: GitHub Actions**.

## Docs
- [Architecture](docs/architecture.md)
- [Azure proxy setup](docs/azure-proxy.md)
- [OpenSky API & authentication](docs/opensky.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## Limitations
- Geolocation requires HTTPS (GitHub Pages provides it) and your permission.
- Anonymous OpenSky access is rate limited; credentials increase limits. Coverage depends on community receivers.
- Not for navigation or safety-critical use.

## License
MIT
