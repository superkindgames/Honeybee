# Feedback and anonymous usage counts

## What the app sends
- **Feedback** (Settings → Help make Goldfox better → Send feedback): the kind (idea / something's wrong / love it),
  the text, an optional screenshot, the app version and phone type (ios / android / web). No names, no family link.
  Stored in the Firestore collection `feedback`.
- **Usage counts** (on by default, switch in the same card; each phone decides): one document per day in `usage/<date>`,
  added together across all phones. Fields are counts only:
  `v-<screen>` screens opened, `a-<button>` buttons pressed, `open` app opens, `dau` phones that opened the app that day,
  `p-ios` / `p-android` / `p-web`, `ver-<version>`, `err` / `err-p` app errors, `feedback`.
  Never names, photos, notes, anything logged (times, amounts, health details) or the family link.
  A phone sends a day only after it has ended; today's counts stay on the phone until tomorrow.
- A practice copy never sends anything.

## Switching it on (once)
Phones can only **add** feedback and counts, never read them. The rules for that are in `firestore.rules`
(and in `firestore.rules.next`, the stricter rules for later). Until they are published in Firebase,
feedback waits on the phone and is sent as soon as they are.

1. Open console.firebase.google.com → project honeybee-33b2d → **Firestore Database → Rules**.
2. Replace everything with the contents of `firestore.rules` from this repository, then **Publish**.
   (When the Family & phones setup is done, publish `firestore.rules.next` instead; it includes the same feedback and usage rules.)

## Reading it
Firebase console → Firestore Database → Data → `feedback` and `usage`.

## Apple privacy label (App Store Connect → App Privacy), before a public release
- Usage Data → Product Interaction: collected, **not linked** to the user, **not** used for tracking, purpose: Analytics / App Functionality.
- Diagnostics → Other Diagnostic Data (error counts): collected, not linked, not tracking, purpose: App Functionality.
- User Content → Other User Content (feedback text and optional screenshot): collected, not linked, not tracking, purpose: App Functionality.
