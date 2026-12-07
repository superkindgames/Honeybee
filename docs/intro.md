# Opening animation (intro)

One switch, at the top of `index.html` in `<head>`:

```js
var INTRO_STYLE='hello';   // 'hello' = INTRO-A2 (now) · 'run' = INTRO-RUN (saved)
```

## INTRO-A2 ('hello', in use since v284) on GOLD-A "liquid gold" (since v328, Dec 2026)
Goldie laughs with her bottle, then the little bounce (about 1.25 s), then Home.
- Picture: `goldie-hello.webp` (see-through animated WebP, 480x480, 30 frames, plays once and stays on her smile).
  Made from `goldie-hello.mp4` (the original clip, kept as source, no longer in the app): each frame's sand-gold
  background (228,186,96) cut away by a flood fill from the edges (tolerance 18), WebP quality 60.
- Still first frame is inside `index.html` (`.ihfirst`), so she is on screen from the very first moment.
- Background (GOLD-A): `radial-gradient(circle 62vmax at 50% 55%, #FFEDB0 0, #F9CB55 32%, #E9A91C 62%, #B97A06 100%)`
  plus two small twinkles. The phone launch screens are the very same gradient painted into the plain `splash.png`
  images (iOS `Splash.imageset`, 2732 square, radius 62% of the longer side at 50%/55%; Android `drawable*/` each at
  its own size), so the hand-off matches pixel for pixel. `app/capacitor.config.json` backgroundColor is `#E9A91C`.

## INTRO-RUN ('run', saved as-is)
Goldie crouches, hops and runs off (about 2–2.5 s before Home).
- Everything is still in the app: `goldie-run.webp`, the `.ifirst` still and the run code in `intro()`.
- To bring it back: set `INTRO_STYLE='run'`. For a perfect match, also set the launch colour back to `#F5A524`
  (the capacitor.config.json lines and the splash images above), as it was in commit `59c6494`.
  The run style still uses the gold glow from the CSS above only if you move it; by default it shows plain `#F5A524`.

## Other clips (not used yet)
- DRINK-A / DRINK-B: Goldie sips from her bottle (mockups on the master page).
