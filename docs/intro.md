# Opening animation (intro)

One switch, at the top of `index.html` in `<head>`:

```js
var INTRO_STYLE='hello';   // 'hello' = INTRO-A2 (now) · 'run' = INTRO-RUN (saved)
```

## INTRO-A2 ('hello', in use since v284, Dec 2026)
Goldie laughs with her bottle, then the little bounce (about 1.25 s), then Home.
- Video: `goldie-hello.mp4` (63 KB, frames 81 → 110 of the Midjourney clip; frame 101 swapped for 102, it had a faint smudge).
  Padded with the video's own gold, so nothing is cut out and the tail is never clipped.
- Still first frame is inside `index.html` (`.ihfirst`), so she is on screen from the very first moment.
- Splash gold: `#E6BC62` (the video's background). The phone launch screens use the same colour:
  `app/capacitor.config.json` (backgroundColor) and the plain `splash.png` images (iOS `Splash.imageset`, Android `drawable*/`).

## INTRO-RUN ('run', saved as-is)
Goldie crouches, hops and runs off (about 2–2.5 s before Home).
- Everything is still in the app: `goldie-run.webp`, the `.ifirst` still and the run code in `intro()`.
- To bring it back: set `INTRO_STYLE='run'`. For a perfect match, also set the launch colour back to `#F5A524`
  (the capacitor.config.json lines and the splash images above), as it was in commit `59c6494`.

## Other clips (not used yet)
- DRINK-A / DRINK-B: Goldie sips from her bottle (mockups on the master page).
