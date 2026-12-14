# OpenSky API and authentication

Endpoint used: `GET https://opensky-network.org/api/states/all?lamin&lomin&lamax&lomax`
([official docs](https://openskynetwork.github.io/opensky-api/rest.html)).

## Anonymous vs. authenticated
Anonymous requests work out of the box but have low rate limits. With a free account you can create an **API client** (Account page) and receive a client ID and secret, which SkyRadar exchanges for a bearer token using the OAuth2 client-credentials flow.

## Using your credentials
Click **⚙ Credentials** in the app and enter the client ID and secret. They are stored in `localStorage` in your browser only; they are never committed or sent anywhere except OpenSky.

## Security caveats
- GitHub Pages is static, so any secret entered in the browser is readable by that browser's user and scripts on the origin. Use only on devices you trust, and rotate the secret if exposed.
- Never commit credentials to this repository.
- If the browser blocks the token request (CORS), the app falls back to anonymous access. For guaranteed authenticated access, put a small proxy (e.g. a Cloudflare Worker) between the app and OpenSky.

## Rate limits
On HTTP 429 the app backs off exponentially (15 s → 120 s).
