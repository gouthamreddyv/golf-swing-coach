# Golf swing coach

A visual golf lesson app for a phone. Type a problem and get a short answer and the right video. It has 27 narrated slow-motion videos, a swing check that finds one main fault in your own video, pages for home practice, chipping, sand, putting, slopes and bad lies, warm-up, misses, range practice, grip and glove wear, tee height, body and pain, a hole-by-hole course guide, a 3D golfer, a ball-flight simulator and a screen for comparing your own swing video. Installs to the home screen and works offline.

Five tabs: Home (what went wrong), Practise, Play (where is your ball), Learn, Check. Light by default, with a dark option in Settings. My distances turns your own wedge numbers into a club and a swing length.

## Run it

It is a static site with no build step. Serve the folder over HTTPS (service workers need it), or locally:

    python -m http.server 8080

Then open http://localhost:8080.

## Files

- `content.js` every category, answer, miss, guided routine, on-course situation and the offline search. Add an answer here and the search finds it
- `asquith.js` course guide data (scorecard, bunkers, ponds, plan for each hole)
- `chapters.js` video lengths, chapter starts, sizes, and `REV` for replacing a video
- `app.js` home page, pages, 3D controls, offline saving
- `parts.js` a short name for every part of every video
- `feed.js` the video player: plays one part or one video, then stops
- `kin.js` swing positions, `scene.js` the 3D golfer
- `coach.js` the swing check screen, `track.js` finds the body in the video, `swingcheck.js` measures it and names one fault
- `pose/` the body-finding engine and model, loaded only when the swing check is first used
- `flight.js` ball flight, `range.js` range drawing
- `sw.js` offline cache: raise `VERSION` after changing any app file
- `v/` videos and posters, `t/` one still per video chapter

Notes, distances and progress stay on the phone. Swing videos you open are never uploaded. The swing check runs on the phone too.

The swing check looks for four things only: swaying back, hanging back at the ball, standing up through it, and not finishing on the front foot. It cannot see the clubface, grip or strike. Its limits were set on simulated swings with known faults, so treat a result as a hint.

## Credits

Course shapes, bunkers and water: © OpenStreetMap contributors, ODbL. 
Three.js (MIT, `lib/LICENSE`). Body finding by MediaPipe Pose (Google, Apache 2.0, `pose/LICENSE`), with its usage log switched off. Body based on the MakeHuman base mesh (CC0). Hands based on the WebXR Input Profiles generic hand (MIT). Inter typeface (OFL). Narration made with the Kokoro speech model (Apache 2.0).

The body and pain pages are general golf information, not medical advice.
