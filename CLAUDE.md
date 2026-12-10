# CLAUDE.md

Guidance for Claude when working on Honey Bee: Baby Tracker.

## How to reply
- Be concise. Plain English, no unexplained jargon (the owner has no coding background).
- End every reply with a sign-off line that includes a timestamp in Singapore time:
  `✅ TASK COMPLETE (HH:MM SGT): one-line summary`
  Get the time with `TZ=Asia/Singapore date '+%H:%M'`; don't guess it.
- Suggest a commit message for every change.
- Never drop a request, but keep it short: while anything the owner asked for is unfinished, end each reply with one short line before the sign-off, `Still open:` plus a few linked words (no long lists, no repeated details). Never list testing there, and leave out dropped work (e.g. the marketing picks, dropped 9 Dec 2026).
- Launch work has its own page, kept apart from the master page: https://claude.ai/artifact/GwtB41tcPjpXJQVttMVDFu
- COSTS: when the owner asks about costs, money, plans or billing, read `docs/COSTS.md` first (Firebase Blaze, Apple, GitHub, estimates) and update it whenever a service, plan or price changes.
- Whenever the owner has to do something in a website or console (Firebase, App Store Connect, GitHub…), start with the **direct link** to the exact page (e.g. https://console.firebase.google.com/project/honeybee-33b2d/authentication/providers), then at most one short line of what to tap. Never give menu-by-menu directions when a link exists, and never guess menu names: if unsure, ask for a screenshot.
- Bundle owner steps: when several things need switching on (e.g. Google APIs), give one link that does them all at once (e.g. `https://console.cloud.google.com/flows/enableapi?apiid=a,b,c&project=honeybee-33b2d`), never one at a time.
- Phone builds (TestFlight + Android test APK) start by themselves whenever a change to the app reaches main (index.html, version.json, pictures, app/). No nightly build. After pushing an app change, tell the owner the build is running and report when it's in TestFlight.
- For any visual or design change, show mockups first and wait for the owner's pick before building it.
- Before pushing a screen or tab change, put it side by side with its sibling screens (e.g. Mama tab next to Baby and Home tabs) and remove anything only one of them has, like an extra heading.
- Apply every design or feature change consistently across the whole product: app screens (light and dark), lock screen / Live Activity, widgets, website and mockups. Never leave one place on the old look.
- Anything ongoing or highlighted (running sleep, breastfeed, live tiles, ongoing rows, timers) always gets the soft breathing glow plus the moving shine, everywhere it appears.
- Tips and hints in the app: one short, factual line (e.g. "Hold and drag to select and add to a folder."). No examples, no suggestions, no extra explanation.
- Few words, clearly clickable: keep every card and line short. Anything tappable shows it with a visible button, chevron or icon inside it (e.g. a "Click for details ›" pill), never a small grey "tap for…" note.
- Logging screens always follow the easy-add order: pick what → amount → the big log button. Anything optional (extras, notes, details) goes below that button, never above it.
- Anything the owner can add (photos, documents, notes, list items, logs) must also be deletable, with a visible delete button where it's shown (not only hidden inside another screen), a confirm or Undo, and the same in light and dark. Check this before shipping any feature that adds things.
- Big, easy controls over tiny ones: prefer − / + steppers and full-size buttons to small edit icons.
- Choosing never flashes: picking a chip, tab or type (on screens and in sheets) updates in place, with no blink, replayed slide-in or lost keyboard. Open sheets are patched, not rebuilt.
- No emojis in the design (app screens, mockups, notifications we add): reuse an icon the app already has for the same thing, or draw a new bespoke icon in the same line style. Brand consistency over speed.
- Close buttons: the ✕ always sits on the far right; any other buttons (Log, See, Undo…) go to its left.
- Mockups and choices: every choice gets a unique code (e.g. MEALS-A), and list only the open picks in chat.
- Always link: every pick code, mockup or change named in chat (the "Still open" line too) carries a direct link to where the owner can see it, using the master page plus its section, e.g. https://claude.ai/artifact/RbvbyZkLkfyZJjgtn2V2dm#glow. Never a bare code like "GLOW-A or B". A pick with no picture yet gets a section on the master page first.
- Mockups lead with the answer: the new options for what the owner asked sit at the very top, small enough to compare all of them on one phone screen. "Today", other screens and comparisons go below, folded. No long intro before the options.
- Mockups go two places: first, send just the new mockups straight into the chat as their own page (SendUserFile, shown inline), with only this round's ideas and picks; then also add them to the master page as the second, keep-everything copy.
- Every master-page update marks what changed: a blue "New in this update" box in the section, a blue NEW tag and outline on each changed part, and a "Latest update ↓" link at the top. Clear the old NEW tags on the next update.
- Flows with more than one screen (sheets, states, calendars) get a clickable phone ("Try it: tap around") first, with the static screens folded below.
  Current master page (since 29 Nov 2026): https://claude.ai/artifact/RbvbyZkLkfyZJjgtn2V2dm (the older "Seven Calm Upgrades" page is retired).

## Owner test tools vs. new users
- The owner's family phones (the owners list, `S.owner`) must always keep the test tools: practice copies for Pregnant, Trying (planning) and Baby mode, Smoothness check, this phone's ID, debug status lines, Goldfox Insights. They're used to test the app quickly in every stage.
- Everyone else gets a clean new-user flow: never show these tools to other families. Put any new test helper behind `S.owner` too.

## Privacy — a firm rule, never broken
- Never add ads, advertising IDs, analytics or tracking code, or any outside service that collects data (no Facebook/Google Analytics/Mixpanel/crash SDKs that track people). Never sell, rent or share family data.
- The only outside services are Firebase (database, sign-in), Apple/Google notifications, Google Fonts and BigDataCloud (country lookup, only when tapped). Adding any other one needs the owner's OK first.
- Whenever what the app stores, or where, changes: update the policy in index.html (PRIVACY block), run `node tools/privacy-page.js` (makes site/privacy.html), and change its date.
- Delete and New family link must keep working: any new place that stores family data goes into `window.__fam` (wipe, move and export cover it).

## Voice in the app — on every screen and every new line of text
- Encourage, never compare. Talk to the parent about their own baby: no "most babies", "many babies", "typical", "average", rankings or "behind/ahead".
- Suggestive, never certain: "it's likely you'll begin to see signs of…", "there's a chance you'll notice…", "you may…". Never "highly likely". Use "likely" only when the source backs it (e.g. CDC milestones).
- Nothing to pass or fail: no checklists or scores about the baby's development. Goals and ranges are "a gentle guide, not a test".
- Changes over time compare the baby only with their own past, in kind words; drops are shown calmly, not in alarm colours.
- Use she/he from the chosen gender (fall back to "your baby"/"their"); never hard-code a name.

## Tests (the safety net) — paused by the owner
- AGENT-1 is paused: GitHub no longer runs the checks on each push, and don't run the browser checks (`tests/e2e`) routinely. The files stay in the repo; run them only if the owner asks (`cd tests && npm install && node run.js name…`, or Actions → Tests → Run workflow).
- Before every push, do the quick syntax check of index.html's scripts (a few seconds) and look at the changed screen once if it's a visual change. Never test against the real family database.

## Performance (battery, data, cost) — from the start, on every change
- Build every feature light from the start, without lowering quality, visuals or feel:
  - Continuous animations only change `opacity` or `transform` (fade a pre-drawn glow layer; never animate box-shadow, size, colour or position).
  - The screen updates in place (`patchHTML`); don't rebuild with `innerHTML` or restart animations needlessly.
  - Timers and animations do nothing while the app is in the background (`document.hidden`, `html.bg`).
  - Download only what's needed: Firestore reads are the main cost. Use the live 3-day window plus the phone's saved copy (`liveCol`); no new full-collection listeners.
  - Lock-screen and native code update only when something changes.
- After a change that could affect speed (new screens, animations, data loading), run `node tools/perf-check.js HEAD 20` once. It must say "Performance check passed". Report the before/after numbers in one short line. Skip it for small text tweaks.
