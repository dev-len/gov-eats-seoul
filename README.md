# 🏛️ GovEats Seoul

**Eat where Seoul officials spend taxpayer money.**

> Submission for **Supabase Builder Day: Seoul 2026**

Korean public institutions are legally required to disclose how they use their *business-promotion budgets* (업무추진비). The National Assembly, Seoul City Hall, district offices and ministries publish every corporate-card receipt: the date, the agency, the department, the purpose, the headcount and the amount.

Locals worked out long ago that these ledgers point to the best food map in the city. If a ministry team has been back to the same pollack-soup shop 40 times in a year, it is not a tourist trap.

**GovEats Seoul** turns those public receipts into a guide for international visitors. It lists 24 verified local restaurants across 7 districts, with translated expense records, a survival guide for each place, and a **"Show to Server"** Korean order card you can hand to the staff.

---

## ✨ Key Features

| Feature | What it does |
| --- | --- |
| 🧾 **Official Expense Ledger** | Each restaurant shows its public receipts in a receipt-style table: date, agency & department, translated purpose, diners, and amount in KRW and USD. |
| 🗣️ **Show to Server (Korean Order Card)** | A full-screen, high-contrast card for the restaurant staff. Pick quantities for each signature dish and the app writes a polite Korean order in real time (`안녕하세요! 북어국 2개 주세요. 감사합니다!`). It includes a romanized pronunciation guide, an English translation, and a *"덜 맵게 해주세요 (Less spicy please)"* toggle. |
| 📡 **Live Receipt Ticker** | A scrolling feed of recent government card payments. Click any receipt to open that restaurant. |
| 🗺️ **Interactive Seoul District Map** | A hand-built SVG map of Seoul with the Han River and 7 office districts (Gwanghwamun, Yeouido, Euljiro, Jongno, Gangnam, Mapo, Myeongdong). Each pin shows a restaurant. |
| 🔎 **Smart Filters** | Search, district, agency, spice tolerance, solo-friendly, English menu, and sorting by receipts, spend, check-ins or budget. |
| 🎲 **Pick My Official Lunch** | Opens a random restaurant that matches your current filters. |
| 🌶️ **Menu & Survival Guide** | Signature dishes with prices, spice levels and pronunciation, a local pro tip, a Tourist Trap Score, and a checklist for solo dining, English menu, card payment and reservations. |
| ✅ **I Ate Here! (+1)** | One-tap check-in. The count is increased atomically in Postgres and pushed to every open browser. |
| 🌍 **International Diner Reviews** | Visitors leave a nickname, country flag, star rating, the dish they ordered, and a short comment. New reviews appear live for everyone. |
| 🔖 **Saved Map & Itinerary** | Save spots to a slide-out drawer. It shows an estimated food budget per person and a one-click **Copy Itinerary** with order phrases and map links. |
| 🧭 **Naver Map / Google Maps** | Direct links to directions. Naver Map works best inside Korea. |

---

## 🟢 How We Use Supabase

| Supabase feature | How GovEats uses it |
| --- | --- |
| **Postgres** | Three tables prefixed `gov_eats_` so they can share a project safely: `gov_eats_restaurants` (stores `signature_menus` as `jsonb`), `gov_eats_expenses` (public receipts, FK → restaurants, `on delete cascade`), and `gov_eats_reviews` (UUID PK, `rating` limited to 1–5 by a `CHECK` constraint). |
| **Row Level Security** | RLS is on for every table. Anyone can `SELECT`. Only `gov_eats_reviews` allows anonymous `INSERT`. Restaurants and expenses cannot be written from the client. |
| **RPC (Postgres function)** | `gov_eats_increment_checkin(p_restaurant_id text) returns int` is a `SECURITY DEFINER` function. It increases the check-in counter atomically without giving anonymous users `UPDATE` rights on the table. |
| **Realtime** | `gov_eats_reviews` (INSERT) and `gov_eats_restaurants` (UPDATE) are in the `supabase_realtime` publication. New reviews and check-in counts reach every open browser right away. |
| **Graceful fallback** | If Supabase is not configured or the tables are empty, the API routes serve built-in seed data. The demo never shows a blank screen. |

```
Browser (Next.js App Router, React 19, Tailwind v4)
   │  fetch                          ▲  Realtime (postgres_changes)
   ▼                                 │
/api/restaurants  /api/reviews  /api/checkin   (Route Handlers)
   │                    │              │
   ▼                    ▼              ▼
 SELECT ×3          INSERT (RLS)   rpc('gov_eats_increment_checkin')
            Supabase Postgres  ── publication: supabase_realtime
```

---

## 🛠️ Tech Stack

- **Next.js 16** (App Router, Route Handlers) + **React 19** + **TypeScript**
- **Tailwind CSS v4** + `lucide-react` icons
- **Supabase** (`@supabase/supabase-js` v2): Postgres, RLS, RPC, Realtime
- Pure SVG map. No map SDK and no API key needed.

---

## 🚀 Run Locally

### 1. Install

```bash
git clone <your-repo-url> gov-eats-seoul
cd gov-eats-seoul
npm install
```

### 2. Run with seed data only (no Supabase needed)

```bash
npm run dev
```

Open <http://localhost:3000>. With no env vars set, the app serves the built-in seed data. Reviews and check-ins still work in the UI but are not saved.

### 3. Connect Supabase (full experience)

1. Create a project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run `supabase/schema.sql` and then `supabase/seed.sql`. Both scripts are idempotent, so running them again is safe.
3. Create `.env.local`:

   ```bash
   NEXT_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon-public-key>
   # Optional: server-only, used by API routes and the seed script
   SUPABASE_SERVICE_ROLE_KEY=<service-role-key>
   ```

4. *(Optional)* Seed from the CLI instead of the SQL Editor. This reads `.env.local`:

   ```bash
   node scripts/seed.mjs
   ```

5. Restart `npm run dev`. The header badge switches to **Supabase Live**.

> 🔐 `SUPABASE_SERVICE_ROLE_KEY` is only read on the server. Never prefix it with `NEXT_PUBLIC_` and never commit `.env.local`.

### Test Realtime

Open the app in two browser windows. Post a review or press **I Ate Here! (+1)** in one window, and the other window updates right away.

---

## ☁️ Deploy (Vercel)

1. Push the repo to GitHub and import it in [Vercel](https://vercel.com/new).
2. Add the environment variables from step 3 under **Project → Settings → Environment Variables**.
3. Deploy. No extra build settings are needed (`next build`).

---

## 📁 Project Structure

```
app/
  page.tsx                 # Main page: data loading, filters, realtime subscriptions
  api/restaurants/route.ts # GET: restaurants + expenses + reviews (seed fallback)
  api/reviews/route.ts     # POST: validated review insert
  api/checkin/route.ts     # POST: atomic check-in RPC
components/
  HeaderHero.tsx  FilterBar.tsx  SeoulDistrictMap.tsx  RestaurantCard.tsx
  LiveFeedTicker.tsx         # Scrolling government receipt feed
  RestaurantDetailModal.tsx  # Ledger, survival guide, reviews, actions
  OrderCardModal.tsx         # "Show to Server" Korean order card
  ReviewForm.tsx             # International diner review form
  SavedDrawer.tsx            # Saved map + itinerary copy
lib/
  types.ts  seed-data.ts  supabase.ts
supabase/
  schema.sql  seed.sql
scripts/
  seed.mjs
```

---

## ⚖️ Data & Disclaimer

- The restaurants are real, long-running Seoul favorites that are widely known as civil-servant and lawmaker regulars.
- The expense records in this demo are **illustrative examples modeled on the format of public 업무추진비 disclosures**. They are not exact copies of individual filings. Check official disclosure portals for authoritative figures.
- USD amounts are rough estimates for travelers (≈ ₩1,400 / $1).
- Menus, prices and opening hours change. Check before you go.

---

Made in Seoul for **Supabase Builder Day 2026** 🇰🇷
