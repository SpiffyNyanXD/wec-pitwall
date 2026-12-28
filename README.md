# WEC Pitwall

**Analytics platform for the FIA World Endurance Championship.**

Track races, standings, drivers, teams, and circuits across the 2024, 2025 and 2026 WEC seasons all in one place.

🌐 **Live:** [wec-pitwall.vercel.app](https://wec-pitwall.vercel.app)

> Not affiliated with or endorsed by the FIA, ACO, or WEC. All data is manually curated. 

---

## Features

- **Race Countdown** — Live countdown to the next WEC round with full session schedule
- **Standings** — Hypercar, LMGT3 driver and team championship standings
- **Schedule** — Full season calendar for 2024, 2025 and 2026
- **Drivers** — Complete driver profiles and career stats
- **Teams** — Team entries, car numbers, and manufacturer info
- **Circuits** — Circuit details, lap records, and race history
- **Manufacturers** — Championship standings and 2026 hypercar grid
- **Season Timeline** — Round by round race winners and manufacturer dominance
- **Championship Battle** — Point progression charts across the season
- **Le Mans Hub** — Dedicated 24 Hours of Le Mans page
- **Favourites** — Save your favourite teams and drivers
- **Notifications** — Race weekend alerts
- **User Accounts** — Sign up with email, set a username and display name

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS + shadcn/ui |
| Auth & Database | Supabase |
| Deployment | Vercel |
| Fonts | IBM Plex Sans (headings/UI), IBM Plex Mono (numbers/times) |

---

## Local Development

### Prerequisites

- Node.js 18+ and npm
- A Supabase project (free tier works)

### Setup

```sh
# 1. Clone the repo
git clone https://github.com/SpiffyNyanXD/wec-pitwall.git
cd wec-pitwall

# 2. Install dependencies
npm install

# 3. Configure environment variables
cp .env.example .env
```

Fill in your `.env`:

```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_anon_key
VITE_POSTHOG_PROJECT_TOKEN=your_posthog_project_api_key
VITE_POSTHOG_HOST=https://eu.i.posthog.com
```

```sh
# 4. Start the dev server
npm run dev
```

Open [http://localhost:8080](http://localhost:8080).

### Build

```sh
npm run build
```

---

## Supabase Setup

The app talks to Supabase from the browser only, through the client in `src/integrations/supabase/client.ts`. There is no server-side Supabase SDK in this repo.

Tables the app reads or writes:

| Table | Purpose |
|---|---|
| `profiles` | Username, display name, avatar per user |
| `favorite_teams` | User-saved favourite teams |
| `notification_subscriptions` | Race alert preferences |
| `seasons`, `races`, `cars`, `drivers`, `race_results`, `points_scales` | 2024, 2025 and 2026 season data |

Plus the standings views `v_hypercar_drivers_standings`, `v_hypercar_manufacturers_standings`, `v_lmgt3_drivers_standings` and `v_lmgt3_teams_standings`, which are defined and granted in `supabase/migrations/20260503000003_standings_views.sql`. The app also reads `v_hypercar_driver_standings` (singular, updated to partition by season in `20261215130000_history_2024_2025.sql`) and `v_car_season_stats`, neither of which is created by a tracked migration.

RLS is enabled on all tables. Migrations are tracked in `supabase/migrations/`. The `handle_new_user` trigger auto-creates a profile row on every new signup.

---

## Deployment

The project auto-deploys to Vercel on every push to `main`. No manual steps needed.

Environment variables required in Vercel project settings:

```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_POSTHOG_PROJECT_TOKEN
VITE_POSTHOG_HOST
```

---

## Project Structure

```
src/
├── components/       # Reusable UI components and widgets
│   ├── ui/           # shadcn/ui base components
│   └── widgets/      # Dashboard widgets (countdown, standings, etc.)
├── contexts/         # React context (AuthContext, SeasonContext)
├── data/             # Static WEC data (wecData.ts — races, drivers, teams)
├── hooks/            # Custom hooks (useWecData, useTimezone, useAuth, ...)
├── integrations/     # Supabase client and generated types
└── pages/            # Route-level page components
```

---

## Contributing

This is a personal fan project. Issues and suggestions welcome via GitHub Issues.

If you find data errors (wrong race results, points, driver info), please open an issue with a source link.


## PostHog Setup (React + Vite)

PostHog is initialized lazily from `src/lib/posthog.ts` via `initPostHog()` in `src/lib/consent.ts` only after explicit consent is granted (`capturePageview` is imported in `src/App.tsx`).

Set these client-side environment variables locally and in Vercel:

- `VITE_POSTHOG_PROJECT_TOKEN` — your PostHog project API key/token
- `VITE_POSTHOG_HOST` — `https://eu.i.posthog.com` for the EU region

The app also supports the older `VITE_POSTHOG_KEY` name as a fallback, but new setup should use `VITE_POSTHOG_PROJECT_TOKEN`.

## Sentry Setup (React + Vite)

Sentry is initialized from `src/instrument.ts` and dynamically imported inside `bootstrap()` in `src/main.tsx` (after Vercel Speed Insights and Analytics are injected).

Set the following environment variables:

- `VITE_SENTRY_DSN` (required for client event ingestion)
- `VITE_APP_RELEASE` (recommended, e.g. git SHA)
- `SENTRY_AUTH_TOKEN` (required for sourcemap uploads during `vite build`)
- `SENTRY_ORG` and `SENTRY_PROJECT` (required for sourcemap uploads)

Optional runtime mirror variables for local reference:

- `VITE_SENTRY_ORG`
- `VITE_SENTRY_PROJECT`

---

## Disclaimer

WEC Pitwall is an independent fan project. It is not affiliated with, endorsed by, or connected to the FIA, ACO, WEC, or any team or manufacturer featured. All championship data is manually curated and may not be 100% accurate. For official results, visit [fiawec.com](https://www.fiawec.com).
