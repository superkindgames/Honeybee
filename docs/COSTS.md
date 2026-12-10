# COSTS

Everything this project costs (or could cost), in one place. Update this file whenever a service, plan or price changes.

## Running costs

| Service | Plan | What it's for | Cost now |
|---|---|---|---|
| **Firebase (Google)** – project `honeybee-33b2d` | **Blaze** (pay-as-you-go; active since 29 Nov 2026, for partner notifications) | Family database (Firestore), sign-in, partner-notification program (Cloud Functions), feedback + usage counts | ≈ $0–few cents/month at one family (well inside the free allowance) |
| **Apple Developer Program** | Individual | TestFlight + App Store | $99 USD/year |
| **GitHub** – `superkindgames/Honeybee` (public) | Free | Code, website (Pages), phone builds (Actions; free minutes for public repos) | $0 |
| **Google Play** (Android launches together with iPhone, decided 10 Dec 2026) | One-time | Play Store listing | $25 USD once (not paid yet) |

## Blaze: safety settings
- **Budget alert:** $1 USD with emails at 50 / 90 / 100 % — https://console.cloud.google.com/billing/budgets?project=honeybee-33b2d
- **Service spend caps** (Firebase console → Usage and billing → Details & settings): a cap **pauses that service for the rest of the month** at 100 %. Suggested: Cloud Run Functions (partner notifications) **SGD 5**; Gemini Developer API, Agent Platform API, Cloud Run (App Hosting) **SGD 1** each (not used by Goldfox). If the Functions cap is hit, only partner pings pause; logging and sync keep working.
- **The database (Firestore) can't be capped** — only the budget alert above covers it. That's where most cost would be if Goldfox grows.
- **When users grow:** keep each cap at about **2× that service's real monthly cost**, and the budget alert at about **expected monthly bill + 50 %** (e.g. ≈ $50 at 1,000 users). The Functions cap (SGD 5) is fine until roughly 1,000 users. Check the real bill monthly.
- Card: Google charges from overseas; DBS cards need overseas/online payments allowed in the digibank app.

## Nightly backup (BACKUP-A, since 29 Nov 2026)
- Google's own Firestore backup: once a day, each copy kept **7 days**. Set up by the notifications install (`.github/workflows/notifications-deploy.yml`).
- **No app traffic and no database reads.** Only backup storage: about 3 US cents per GB per month, × 7 copies. At one family (well under 1 GB) that's **a few cents a month**; at 1,000 users roughly **$1–3/month**, growing with photos.
- Restoring a backup is a one-off charge (about 20 US cents per GB) and is done only if something goes wrong.

## Feedback pings (FBPING-A)
- One small Cloud Functions run plus 2 database reads per feedback report. Effectively **$0**.

## Both lock screens + widgets (LIVE-B, WIDGET-A/B)
- Per entry: one small Cloud Functions run, about 3 database reads + 1 write, and a few Apple pushes (free).
- Widgets: about one small read per widget per hour on each iPhone (≈ 70 reads a day per phone).
- At one family: **$0** (well inside the free allowance). At 1,000 users: roughly **$1–2/month** extra.

## Photos (PHOTOS-A/B/C, since v329, 7 Dec 2026)
- **Full-size photos are files in Firebase file storage** (Cloud Storage, bucket `honeybee-33b2d.firebasestorage.app`), not in the database. About 2.6 US cents per GB per month (≈ 7× cheaper than the database), and they are **not** in the nightly database backup. The database keeps only the small preview (~10–15 KB).
- **Each phone keeps its own copy inside the app** (app cache folder, not in iCloud/Google backups, up to ~150 MB), so a photo is downloaded about once per phone. Downloads: about 12 US cents per GB.
- **Smaller files:** WebP where the phone can make it (Android: about half the size), slightly lighter JPEG on iPhone; previews about 20–40% smaller. Files are stored as real files, not as text, which alone saves 25%.
- Older photos move from the database to file storage by themselves the next time the app opens (one at a time, in the background).
- Setup: `tools/storage-setup.js` (run by the deploy workflow) sets the rules (`storage.rules`) and allows app downloads. Until file storage is switched on, the app keeps saving photos in the database, so nothing breaks.
- **Estimate per family (≈ 1,000 photos a year):** year 1 ≈ $0.20 (was ≈ $1.25), year 2 ≈ $0.35 (was ≈ $3.20), 5 years ≈ $2.50 (was ≈ $26). Breakdown of year 1: downloads ≈ $0.08, previews in the database incl. backups ≈ $0.06, photo files ≈ $0.05, records ≈ $0.01.
- Free allowance: 5 GB of file storage only for buckets in US regions; a Singapore bucket pays from the first GB (cents).
- Further savings if ever needed: move photos older than a year to "Coldline" storage (≈ 70% cheaper), keep database backups 3 days instead of 7.

## Free allowances that matter (Firestore / Functions)
- 50,000 database reads/day, 20,000 writes/day, 1 GB stored — free.
- 2 million Cloud Functions calls/month — free.
- Our family uses about 3,400 reads/day (29 Nov 2026, incl. testing).

## Estimate if Goldfox grows (rough, US list prices; updated 9 Dec 2026)
Assumes 2 users per family, everyone using it every day (real apps have many quiet users, so real bills are often 30–50% lower), photo files in a free US bucket, ≈ 1,000 photos per family per year.

| Users | ≈ Families | ≈ Firebase / month | ≈ per family / month |
|---|---|---|---|
| 10 | 5 | $0 (inside the free allowance) | $0 |
| 100 | 50 | $1–3 | ≈ 4 US cents |
| 1,000 | 500 | $30–40 | ≈ 7 US cents |
| 5,000 | 2,500 | $150–200 | ≈ 7 US cents |
| 10,000 | 5,000 | $300–400 | ≈ 7 US cents |
| 25,000 | 12,500 | $750–1,000 | ≈ 7 US cents |
| 50,000 | 25,000 | $1,500–2,000 | ≈ 7 US cents |
| 100,000 | 50,000 | $3,000–4,000 | ≈ 7 US cents |

- **Per user:** ≈ 3–4 US cents a month, the same on iPhone and Android (Android notifications via Firebase Cloud Messaging are free; Android widgets read about as much as iPhone ones).
- **Fixed on top:** Apple $99/year (≈ $8/month); Google Play $25 once (Android launches with iPhone).
- **Biggest part (≈ 60%) is database reads** (the live 3-day window, widgets, lock screen). Then photos (≈ 25%, grows a little each year as families keep adding), backups, writes, notifications.
- **Photos grow with time:** a family that keeps using it 3+ years costs ≈ 10–15 US cents/month instead of 7.
- **Free allowance** covers about 20 active families; above that, cost grows in a straight line with families.
- **At $1/month:** Apple keeps 15% (Small Business Program), so ≈ $0.85 per paying family vs ≈ $0.07 cost. About 1 in 12 families paying covers everyone.
- **Break-even at $1/month per family** (Firebase + Apple's $8/month; Google Play also keeps 15%): 1,000 users ≈ 8–11% of families paying; 5,000 to 100,000 users ≈ 8–10%. One payment covers both parents, so that's ≈ 4–5% of users.
- Before 1,000 users: raise the budget alert to ≈ $50 and the Functions cap as in "Blaze: safety settings" above.
