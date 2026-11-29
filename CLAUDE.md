# CLAUDE.md

Guidance for Claude when working on Honey Bee: Baby Tracker.

## How to reply
- Be concise. Plain English, no unexplained jargon (the owner has no coding background).
- End every reply with a sign-off line that includes a timestamp in Singapore time:
  `✅ TASK COMPLETE (HH:MM SGT): one-line summary`
  Get the time with `TZ=Asia/Singapore date '+%H:%M'`; don't guess it.
- Suggest a commit message for every change.
- Phone builds (TestFlight + Android test APK) no longer run on every push: they run nightly at about 03:00 SGT when main changed, or on demand when the owner says "ship it now" (Actions → App build → Run workflow).
- For any visual or design change, show mockups first and wait for the owner's pick before building it.
- Apply every design or feature change consistently across the whole product: app screens (light and dark), lock screen / Live Activity, widgets, website and mockups. Never leave one place on the old look.
- Anything ongoing or highlighted (running sleep, breastfeed, live tiles, ongoing rows, timers) always gets the soft breathing glow plus the moving shine, everywhere it appears.
- Tips and hints in the app: one short, factual line (e.g. "Hold and drag to select and add to a folder."). No examples, no suggestions, no extra explanation.
- Few words, clearly clickable: keep every card and line short. Anything tappable shows it with a visible button, chevron or icon inside it (e.g. a "Click for details ›" pill), never a small grey "tap for…" note.
- Logging screens always follow the easy-add order: pick what → amount → the big log button. Anything optional (extras, notes, details) goes below that button, never above it.
- Big, easy controls over tiny ones: prefer − / + steppers and full-size buttons to small edit icons.
- Close buttons: the ✕ always sits on the far right; any other buttons (Log, See, Undo…) go to its left.
- Mockups and choices: one master page only (no new pages); every choice gets a unique code (e.g. MEALS-A), and list only the open picks in chat.

## Voice in the app — on every screen and every new line of text
- Encourage, never compare. Talk to the parent about their own baby: no "most babies", "many babies", "typical", "average", rankings or "behind/ahead".
- Say what they'll likely see ("It's highly likely you'll see her…") only when the source backs it (e.g. CDC milestones); otherwise "you may…".
- Nothing to pass or fail: no checklists or scores about the baby's development. Goals and ranges are "a gentle guide, not a test".
- Changes over time compare the baby only with their own past, in kind words; drops are shown calmly, not in alarm colours.
- Use she/he from the chosen gender (fall back to "your baby"/"their"); never hard-code a name.

## Tests (the safety net) — keep it light
- Browser checks live in `tests/e2e/*.js` (each prints `PASS …` / `FAIL …`). The runner serves the app itself: `cd tests && npm install && node run.js name1 name2`.
- For a change, run **only the checks it touches** (1–3 files, about a minute). Never run the whole set locally unless the owner asks; GitHub runs all of it on every push (Actions → Tests). Don't wait for that run; glance at it later and fix only if it's red.
- A new feature or a real bug fix gets one small check file; small text or style tweaks don't need one. Never test against the real family database (phone-only copy or practice copy, Firebase blocked).
- Spend effort on moving the app forward, not on repeated checking.

## Performance (battery, data, cost) — from the start, on every change
- Build every feature light from the start, without lowering quality, visuals or feel:
  - Continuous animations only change `opacity` or `transform` (fade a pre-drawn glow layer; never animate box-shadow, size, colour or position).
  - The screen updates in place (`patchHTML`); don't rebuild with `innerHTML` or restart animations needlessly.
  - Timers and animations do nothing while the app is in the background (`document.hidden`, `html.bg`).
  - Download only what's needed: Firestore reads are the main cost. Use the live 3-day window plus the phone's saved copy (`liveCol`); no new full-collection listeners.
  - Lock-screen and native code update only when something changes.
- After a change that could affect speed (new screens, animations, data loading), run `node tools/perf-check.js HEAD 20` once. It must say "Performance check passed". Report the before/after numbers in one short line. Skip it for small text tweaks; GitHub runs it on every push anyway.
