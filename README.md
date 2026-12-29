# Golf swing coach

A visual golf lesson app for a phone: one page per club, 11 narrated slow-motion videos, a 3D golfer, a ball-flight simulator and a screen for comparing your own swing video. Installs to the home screen and works offline.

## Run it

It is a static site with no build step. Serve the folder over HTTPS (service workers need it), or locally:

    python -m http.server 8080

Then open http://localhost:8080.

## Files

- `app.js` tabs, club pages, 3D controls, offline saving
- `feed.js` the swipeable video feed
- `kin.js` swing positions, `scene.js` the 3D golfer
- `flight.js` ball flight, `range.js` range drawing
- `sw.js` offline cache: raise `VERSION` after changing any app file
- `v/` videos and posters

Notes, distances and progress stay on the phone. Swing videos you open are never uploaded.

## Credits

Three.js (MIT, `lib/LICENSE`). Body based on the MakeHuman base mesh (CC0). Hands based on the WebXR Input Profiles generic hand (MIT). Inter typeface (OFL). Narration made with the Kokoro speech model (Apache 2.0).
