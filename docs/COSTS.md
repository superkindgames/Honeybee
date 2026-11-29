# COSTS

Everything this project costs (or could cost), in one place. Update this file whenever a service, plan or price changes.

## Running costs

| Service | Plan | What it's for | Cost now |
|---|---|---|---|
| **Firebase (Google)** – project `honeybee-33b2d` | **Blaze** (pay-as-you-go; active since 29 Nov 2026, for partner notifications) | Family database (Firestore), sign-in, partner-notification program (Cloud Functions), feedback + usage counts | ≈ $0–few cents/month at one family (well inside the free allowance) |
| **Apple Developer Program** | Individual | TestFlight + App Store | $99 USD/year |
| **GitHub** – `superkindgames/Honeybee` (public) | Free | Code, website (Pages), phone builds (Actions; free minutes for public repos) | $0 |
| **Google Play** (only if Android is released) | One-time | Play Store listing | $25 USD once (not paid yet) |

## Blaze: safety settings
- **Budget alert:** $1 USD with emails at 50 / 90 / 100 % — https://console.cloud.google.com/billing/budgets?project=honeybee-33b2d
- **Service spend caps** (Firebase console → Usage and billing → Details & settings): a cap **pauses that service for the rest of the month** at 100 %. Suggested: Cloud Run Functions (partner notifications) **SGD 5**; Gemini Developer API, Agent Platform API, Cloud Run (App Hosting) **SGD 1** each (not used by Goldfox). If the Functions cap is hit, only partner pings pause; logging and sync keep working.
- **The database (Firestore) can't be capped** — only the budget alert above covers it. That's where most cost would be if Goldfox grows.
- **When users grow:** keep each cap at about **2× that service's real monthly cost**, and the budget alert at about **expected monthly bill + 50 %** (e.g. ≈ $50 at 1,000 users). The Functions cap (SGD 5) is fine until roughly 1,000 users. Check the real bill monthly.
- Card: Google charges from overseas; DBS cards need overseas/online payments allowed in the digibank app.

## Free allowances that matter (Firestore / Functions)
- 50,000 database reads/day, 20,000 writes/day, 1 GB stored — free.
- 2 million Cloud Functions calls/month — free.
- Our family uses about 3,400 reads/day (29 Nov 2026, incl. testing).

## Estimate if Goldfox grows (rough, US list prices; Singapore slightly higher)
| Users | ≈ Families | ≈ Cost / month |
|---|---|---|
| 1 family | 1 | $0 – a few cents |
| 1,000 | 500 | **$30–35** (reads ≈ $22, writes ≈ $2, photo storage ≈ $5 and growing, notifications ≈ $0–3) |

≈ 3–4 US cents per user per month. **Photos are the part that keeps growing** — moving them from the database to Firebase file storage would cut that cost if we grow.
