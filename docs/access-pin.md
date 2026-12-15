# Access PIN

The site is public, but the radar only works after entering a PIN. The PIN is **never stored in the repo**. It is an Azure Static Web Apps application setting called `APP_PIN`, read only by the API.

```mermaid
sequenceDiagram
    participant G as Glasses / browser
    participant A as /api/auth
    participant D as /api/states, /aircraft, /route
    G->>A: POST {pin}
    A->>A: compare with APP_PIN (constant time, 5 fails = 1 min lock)
    A-->>G: token = expiry + HMAC(APP_PIN, expiry)
    G->>G: store token + expiry in localStorage (30 days)
    G->>D: GET with x-access-token
    D->>D: token valid?
    D-->>G: data (or 401, which returns the user to the PIN screen)
```

- The page itself (HTML/JS) is public and contains no secret. The data endpoints reject requests without a valid token, so nobody can use your OpenSky quota without the PIN.
- Without `APP_PIN` configured, every API route returns 503 (fails closed).
- The PIN can contain any characters. The on-screen keyboard is built from focusable buttons, so arrows + Enter work on Meta Ray-Ban Display glasses.

```mermaid
flowchart LR
    P[Page buttons] --> L[abc: a-z]
    P --> U[ABC: A-Z]
    P --> N["123: digits and !@#$%^&*()-_=+"]
    P --> S["#+=: brackets, quotes, punctuation"]
    L & U & N & S --> T[Typed PIN shown as dots]
    T --> R[Show/Hide to check typing]
    T --> G[Unlock]
```

Tips: use **Show** to verify what you typed before **Unlock**; **Del** removes the last character. The device remembers the token afterwards, so you only type the PIN once per device.

## Staying signed in (30 days)

Each device keeps its token for **30 days** (`TOKEN_DAYS` in `api/src/auth.js`), so the glasses ask for the PIN once a month. The server checks the expiry and signature on every request, so an expired token sends the user back to the PIN screen. If the glasses browser clears site data, you will be asked again. Changing `APP_PIN` signs out every device immediately.

## Set or change the PIN

Azure portal: your Static Web App, **Settings, Environment variables, Add**: name `APP_PIN`, value your PIN, then Save. Or with the CLI:

```bash
az staticwebapp appsettings set -n <static-app-name> --setting-names APP_PIN=<your-pin>
```

Changing the PIN invalidates all stored tokens; devices are asked for the new PIN.

Use a PIN of 6+ digits: it is a convenience lock, not strong security.
