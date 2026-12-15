# Meta Ray-Ban Display glasses

SkyRadar is built to run in the Web Apps browser on Meta Ray-Ban Display glasses as well as on a normal browser. This page explains how it follows Meta's Web App guidelines and how to open it on the glasses.

Sources: [Meta Wearables Web Apps documentation](https://wearables.developer.meta.com/docs/develop/webapps) and the [meta-wearables-webapp guidelines](https://github.com/meta/meta-wearables-webapp).

## Open it on the glasses
Use the glasses' web app navigation to open `https://thankful-stone-08f61ba10.8.azurestaticapps.net`, then select **Start radar**. Allow location if asked.

Location comes from the **paired phone**, so the phone needs GPS/location services on and the Meta AI app connected.

## How input works
The glasses have no mouse, touchscreen or keyboard. The touchpad and Meta Neural Band are delivered to the page as arrow keys and `Enter` on the focused element. A click on a canvas does nothing, so the previous radar (tap a blip) could not be used. The app now works like this:

| Control | What it does |
| --- | --- |
| **Start radar** | Asks for location (an explicit action, as recommended by Meta) |
| **Range** button | Cycles 25 / 50 / 100 / 150 / 250 km |
| Aircraft list | One focusable row per aircraft, nearest first. Moving focus highlights the aircraft on the radar (amber ring). |
| Select (Enter) on a row | Opens the details screen |
| Back gesture | Returns to the radar. It steps browser history, so there is no in-app Back button. On a desktop, press Escape or the browser Back button. |

The radar canvas is display-only (`aria-hidden`).

## Display rules applied
- Fixed 600 x 600 target layout; the layout is flex-based and shrinks with the viewport, and only the aircraft list and details panel scroll.
- Dark UI. Surfaces use dark green rather than pure black, because black is transparent on the additive display.
- Text is 14 px or larger; controls are at least 56 px tall with a thick amber focus outline.
- `<meta name="mrbd-web-app-capable" content="yes">`, a real title and a description.
- The radar animates at 30 fps (the panel refresh rate) and only while it is visible. Polling pauses when the page is hidden.
- Each screen change adds a history entry; focus returns to the aircraft you came from.

## Why aircraft may not have appeared before
Likely causes, all addressed:
1. The old page requested location on load with no user action. The glasses expect it from an explicit action, so the request could be ignored or never prompt.
2. The old UI relied on mouse clicks, so no aircraft could be selected.
3. Failures were quiet. The app now shows "Location is blocked" or "Could not get your location" with a **Try again** button.

If location still fails, check that the phone has location services enabled for the Meta AI app and try again.

## Not used
Meta's UI Toolkit (React) is not used, to keep this project a no-build static site. The app follows the same input and display guidelines by hand. Voice control (WebMCP) is a possible future addition.

## Testing without glasses
Open the site in a desktop browser, resize the window to 600 x 600 and navigate with Tab/Shift+Tab and Enter only.
