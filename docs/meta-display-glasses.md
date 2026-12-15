# Meta Ray-Ban Display glasses

SkyRadar runs in the Web Apps browser on Meta Ray-Ban Display glasses as well as on a normal browser. This page explains how it follows Meta's guidelines and how to open it on the glasses.

Sources: [Meta Wearables Web Apps documentation](https://wearables.developer.meta.com/docs/develop/webapps) and the [meta-wearables-webapp guidelines](https://github.com/meta/meta-wearables-webapp).

## Open it on the glasses
Use the glasses' web app navigation to open `https://thankful-stone-08f61ba10.8.azurestaticapps.net`, then select **Start radar**. Allow location if asked. Location comes from the **paired phone**, so the phone needs location services on and the Meta AI app connected.

## How input reaches the app

```mermaid
flowchart LR
    TP[Touchpad swipe] --> OS[Glasses OS]
    NB[Neural Band pinch / gestures] --> OS
    OS -->|ArrowUp/Down/Left/Right| FOCUS[Browser moves focus<br/>between focusable elements]
    OS -->|Enter| ACT[Activates focused element]
    OS -->|Back| HIST[history.back]
    FOCUS --> UI[Buttons and list rows<br/>amber focus outline]
    ACT --> UI
    HIST --> UI
```

There is no mouse, touchscreen or keyboard, and activation is **not** a positioned click. A canvas you tap does nothing, so the first version (tap a blip on the radar) could not be used. The radar is now display-only and everything is reachable by focus.

| Control | What it does |
| --- | --- |
| **Start radar** | Asks for location (an explicit action, as Meta recommends) |
| **Range** button | Cycles 25 / 50 / 100 / 150 / 250 km |
| Aircraft list | One focusable row per aircraft, nearest first; focus highlights the aircraft on the radar (amber ring) |
| Select on a row | Opens the details screen |
| Back gesture | Returns to the radar (browser history, so no in-app Back button). Desktop: Escape or browser Back |

## Startup and location flow

```mermaid
flowchart TD
    S[Start screen<br/>focus on Start radar] -->|Enter| L[getCurrentPosition<br/>20 s timeout]
    L -->|ok| W[watchPosition keeps updating]
    W --> R[Radar screen + first fetch]
    L -->|denied| D[Message: location blocked<br/>Try again]
    L -->|timeout / error| E[Message: could not get location<br/>Try again]
    D --> S
    E --> S
```

## Display rules applied
- 600 x 600 target; flex layout that shrinks with the viewport; only the aircraft list and details panel scroll.
- Dark UI. Surfaces use dark green rather than pure black, because black is transparent on the additive display.
- Text is 14 px or larger; controls are at least 56 px tall with a thick amber focus outline.
- `<meta name="mrbd-web-app-capable" content="yes">`, a real title and description.
- The radar animates at 30 fps (the panel refresh rate) and only while visible. Polling pauses when the page is hidden.
- Each screen change adds a history entry, and focus returns to the aircraft you came from.

## Why aircraft may not have appeared in the first version
1. Location was requested on page load with no user action, so the glasses could ignore it.
2. Selection depended on mouse clicks.
3. Failures were quiet. Now the app shows "Location is blocked" or "Could not get your location" with **Try again**.

If location still fails, check that the phone has location enabled for the Meta AI app, then try again.

## Not used
Meta's UI Toolkit (React) is not used, to keep this a no-build static site; the guidelines are followed by hand. Voice control (WebMCP) is a possible future addition.

## Testing without glasses
Open the site on a desktop, resize the window to 600 x 600, and use only Tab / Shift+Tab, Enter and Escape.
