# YouTune AI

> **"Your interests. Your videos. Your world."**

A modern, mobile-first personalized YouTube discovery platform powered strictly by the **official YouTube Data API v3**. YouTune AI puts users in direct control of what they watch with an explainable weighted recommendation engine, natural-language search, content exclusions, custom playlists, and transparent API setup.

No scraping. No fake recommendations. No pretending to read private YouTube watch history.

---

## Project Structure

```text
youtune-ai/
├── package.json                  # Root monorepo scripts (dev, build, test)
├── scripts/dev.mjs               # Runs Node API + Vite frontend together
├── supabase/
│   └── schema.sql                # PostgreSQL tables, RLS policies, data deletion RPC
├── server/                       # Node.js + Express + TypeScript secure API proxy
│   ├── .env.example              # YOUTUBE_API_KEY lives ONLY here
│   └── src/
│       ├── config.ts             # Environment validation
│       ├── index.ts              # REST API, CORS, Helmet, rate limiting, Zod validation
│       ├── queryParser.ts        # Natural-language query → YouTube query + intents
│       ├── recommender.ts        # Explainable weighted scoring + diversity + hidden gems
│       ├── youtube.ts            # Official YouTube Data API v3 client + TTL quota cache
│       └── __tests__/engine.test.ts
└── web/                          # React 19 + TypeScript + Tailwind v4 + Vite
    ├── .env.example              # Public Supabase / API base URL only
    └── src/
        ├── App.tsx
        ├── components/           # BottomNav, VideoCard, VideoDetailModal, ApiSetupScreen, OnboardingModal, AuthModal
        ├── data/catalog.ts       # 17 categories, languages, regions, durations, example prompts
        ├── lib/                  # api.ts, storage.ts, supabase.ts, format.ts
        └── pages/                # HomePage, DiscoverPage, SearchPage, WatchlistPage, ProfilePage
```

---

## 1. Quick Start

Requires **Node.js 20+** and **npm**.

```bash
cd youtune-ai
npm run install:all
```

### Configure the Official YouTube Data API v3 Key (Required for live videos)

1. Open **Google Cloud Console** → create or pick a project.
2. Go to **APIs & Services → Library** and enable **YouTube Data API v3**.
3. Go to **APIs & Services → Credentials → Create Credentials → API Key**.
4. Restrict the key to **YouTube Data API v3**.
5. Copy the server env template and paste your key:

```bash
cp server/.env.example server/.env
# Edit server/.env and set:
# YOUTUBE_API_KEY=AIza...
```

> **Security:** Never put `YOUTUBE_API_KEY` in `web/.env` or commit `.env` files to Git.
> If the key is missing, YouTune AI intentionally displays a clear **API Setup Screen** instead of fake videos.

### Run Locally

```bash
npm run dev
```

- Frontend (mobile-first Vite dev server): `http://localhost:5173`
- Secure backend API: `http://localhost:4000`
- API health check: `http://localhost:4000/api/health`

---

## 2. Optional Supabase Setup (Cloud Sync + Email & Google Auth)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run the full contents of [`supabase/schema.sql`](./supabase/schema.sql).
   - Creates `user_profiles`, `saved_videos`, `playlists`, `playlist_items`, `video_feedback`, `search_history`, and `recently_viewed`.
   - Enables **Row-Level Security (RLS)** so users can only access their own records.
   - Adds `delete_my_youtune_data()` RPC for complete account/data deletion.
3. Optional: Enable **Email** and **Google** providers under **Authentication → Providers**.
4. Copy `web/.env.example` to `web/.env` and set:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
   ```

When Supabase vars are omitted, the app runs seamlessly in **Local-Only Browser Mode**.

---

## 3. Recommendation Engine (Explainable Weights)

Initial configurable scoring weights (adjustable live in **Profile → Recommendation Scoring Weights**):

| Signal | Default Weight | How It Works |
| --- | --- | --- |
| Interest Match | **30%** | Overlap between video text/category and your selected topics |
| Topic Similarity | **20%** | Query keywords, in-app search history, and educational vs entertainment vibe |
| Creator Preference | **15%** | Boosts creators you explicitly follow |
| Language Match | **10%** | Prefers videos matching your selected languages |
| Duration Preference | **10%** | Matches Short / Medium / Long preference |
| User Feedback & Quality | **15%** | Like/dislike history + engagement **ratio** (not raw view count!) |

A **diversity reranker** prevents consecutive videos from repeating the same channel or topic, and **Hidden Gems** highlights strong interest matches from smaller/underrated creators.

---

## 4. API Endpoints

| Endpoint | Method | Description |
| --- | --- | --- |
| `/api/health` | `GET` | Reports server health and whether `YOUTUBE_API_KEY` is configured |
| `/api/search` | `POST` | Natural-language YouTube search with filters + pagination (`pageToken`) |
| `/api/feed` | `POST` | Returns all 7 personalized Home feed sections (TTL cached to save quota) |
| `/api/discover` | `POST` | Returns unexpected picks, underrated creators, international & recent videos |
| `/api/videos/:id` | `GET` | Fetches details for a specific YouTube video ID |
| `/api/channels/search?q=` | `GET` | Searches official YouTube channels |

---

## 5. Testing & Building

```bash
# Run backend unit tests (Vitest) + frontend TypeScript typecheck
npm test

# Production build for both backend and frontend
npm run build

# Run production backend server
npm start
```

### Manual Verification Checklist
1. Open the app without `YOUTUBE_API_KEY` → verify **Onboarding** appears, then **API Setup Screen** appears with zero fake videos.
2. Complete onboarding with topics (e.g., *Anime, History, Mystery, Travel vlogs*), add a favourite creator, and inspect **Profile**.
3. Set `YOUTUBE_API_KEY` in `server/.env`, restart, and click **Recheck Connection** → verify **Home** loads all 7 personalized sections with reasons.
4. Search `"Recommend interesting videos about ancient civilizations, mysteries and lost cities and travel vlogs or documentaries on underworld behind the scenes"` → verify parsed query chips and filters work.
5. Test **More Like This**, **Not Interested**, **Already Watched**, **Save For Later**, and **Block This Topic** → verify Watchlist playlists and Profile exclusions update immediately.
6. Test **Export My Data** and **Delete All Data** in **Profile**.

---

## 6. Deploying for Mobile Access

- **Backend**: Deploy `server/` to Render, Railway, or Fly.io with `YOUTUBE_API_KEY` and `ALLOWED_ORIGIN` set.
- **Frontend**: Deploy `web/` (`dist/`) to Vercel, Netlify, or Cloudflare Pages with `VITE_API_BASE_URL` pointing to your deployed backend URL.
- Open the HTTPS URL on Android Chrome or iOS Safari and tap **Add to Home Screen**.

---

## 7. Future AI Roadmap

- Embedding-based semantic video topic clustering
- Similar-video graph discovery from saved playlists
- Personalized weekly discovery digests
- Adaptive weight tuning learned automatically from explicit feedback
