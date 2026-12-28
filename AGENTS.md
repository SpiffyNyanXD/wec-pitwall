# AGENTS.md

This file provides context and instructions for AI coding agents (Antigravity, Claude, Codex, etc.)
working on the WEC Pitwall codebase.

---

## Environment Setup

If starting in a fresh environment without installed dependencies, run `npm ci` (or `./setup.sh` to also install system build packages and warm the build cache).

---

## Design & UI Rules

**CRITICAL: Before making any UI, CSS, or layout changes, you MUST read `DESIGN.md`.**
- The theme is `defaultTheme="system"`: dark is the designed look, and a light system resolves to the light
  palette. Both are supported; see Design System below.
- Never deviate from the defined color palette or typography rules.

## Project Overview

**WEC Pitwall** is a professional-grade web application for FIA World Endurance Championship fans.
It competes directly with Box Box Club as a race strategy and analytics companion.
Live at: `https://wec-pitwall.vercel.app`

Fan-made. Not affiliated with FIA or WEC.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 18 + TypeScript |
| Build tool | Vite |
| Styling | Tailwind CSS |
| Database | Supabase (PostgreSQL) |
| Deployment | Vercel |
| Auth | Supabase Auth |
| Error tracking | Sentry (via `src/instrument.ts`) |
| SEO | react-helmet-async + JSON-LD |
| Cookie consent | Termly CMP |

---

## Setup Commands

```bash
npm install          # install dependencies
npm run dev          # start dev server (requires PC — see Constraints)
npm run build        # production build
npm run lint         # ESLint check
npm test             # jest
```

---

## Project Structure

```
src/
  components/        # shared UI components
    seo/             # JsonLd.tsx — JSON-LD structured data
    widgets/         # dashboard widgets (LastRaceWidget, QuickStatsWidget, etc.)
    SEOHead.tsx      # per-page SEO — use this, NOT raw <Helmet> blocks in pages
  data/
    wecData.ts       # STATIC historical data (2024, 2025 seasons + driver profiles)
  hooks/
    useWecData.ts    # main data hook — Supabase queries for 2026 live season
    useActiveSeasonId.ts  # returns { seasonId, loading } — always destructure
  pages/             # one file per route
  utils/
    seo.ts           # BASE_URL + buildTitle — single source of truth for SEO utils
public/
  robots.txt         # configured — do not modify
  sitemap.xml        # update when adding new routes
  BingSiteAuth.xml   # Bing Webmaster verification — do not touch
  og-image.png       # 1200x630 social card, used by og:image and twitter:image
  og-image.svg       # vector source for that card
supabase/
  migrations/        # DB schema migrations — do not touch without explicit instruction
```

---

## Data Architecture

**Two data sources — understand which to use:**

### 1. `src/data/wecData.ts` — Static file
Used for:
- 2024 and 2025 historical season data
- Driver profile cards (career highlights, biography, stats)
- Driver comparison feature (2025 head-to-head stats)
- Championship battle chart data (round-by-round points progression)
- Manufacturer color definitions

Rules:
- Edit this file for any historical data corrections
- Driver comparison stats fields: `wins`, `poles`, `podiums`, `fastestLaps`
- Manufacturer colors must be defined for ALL 8 Hypercar manufacturers

### 2. Supabase — Live 2026 season data
Tables: `seasons`, `races`, `cars`, `drivers`, `manufacturers`, `race_results`, `points_scales`

Rules:
- Current season: 2026 (8 rounds)
- Round state lives in Supabase, not in this repo. Do not read it out of `wecData.ts`: that static fallback currently
  marks only Imola completed (round 1), Qatar postponed with `round: null`, and the other seven upcoming, with Spa
  and Le Mans both carrying round 3.
- Qatar's static date is `2026-10-17` with status `postponed`
- Race status values: `completed` | `scheduled` | `postponed` | `cancelled`
- Calendar display: ORDER BY `scheduled_date`, NOT `round_number`
- Points scale (Hypercar + LMGT3 6h): P1=25, P2=18, P3=15, P4=12, P5=10, P6=8, P7=6, P8=4, P9=2, P10=1
- Points scale (8h race): P1=38, P2=25, P3=20... (verify from `points_scales` table)
- LMGT3 cars: `points_manufacturers = 0` always (no manufacturers championship)
- `useActiveSeasonId()` returns `{ seasonId, loading }` — ALWAYS destructure, never pass whole object

---

## Design System

| Token | Value |
|---|---|
| Background | `#080C16` — `--background: 222 47% 6%` on `:root` and `.dark` |
| Primary (links, focus, active states) | `#3C83F6` — `--primary: 217 91% 60%` |
| WEC red | `#EF4343` — `--wec-red: 0 84% 60%` |
| Text primary | `#F8FAFC` — `--foreground: 210 40% 98%` |
| Text secondary | `#94A3B8` — `--muted-foreground: 215 20% 65%` |
| Card background | `#0B111E` — `--card: 222 47% 8%` |

**Light theme (supported):**

The `.light` block in `src/index.css` is an override layer, not a second palette: it replaces 31 of the 42
tokens in `:root` and the rest are inherited unchanged. It applies only when a user picks Light in Settings or
their system theme resolves to light; `:root` and `.dark` are untouched by it.

| Light token | Value |
|---|---|
| Page background | `#FAFAFA` |
| Card | `#FFFFFF` |
| Muted surface (`--muted: 210 40% 93%`) | `#E6EDF4` |
| Heading and body text (`--foreground: 222 47% 6%`) | `#080C16` |
| Muted text (`--muted-foreground: 215 20% 40%`) | `#52637A` |
| Border (`--border: 214 32% 88%`) | `#D7DFEA` |
| Primary button (`--primary: 217 91% 50%`) | `#0B64F4` |

Rules for the light palette:
- Both themes are driven by the same tokens. Never hardcode a hex in a component to make one theme work.
- `--muted-foreground` on `--muted` must clear 4.5:1. `#52637A` on `#E6EDF4` is 5.19:1; an earlier
  `#6B7280` was 4.35:1 and failed.
- Never use `#000000` for text in light mode.

**Font rules (strict):**
- `--font-racing`: `'IBM Plex Sans', sans-serif` — headings and `.font-display`
- `--font-body`: `'IBM Plex Sans', sans-serif` — body text, labels, descriptions, and names
- `--font-numeric`: `'IBM Plex Mono', ui-monospace, monospace` — numbers, times, lap data, and race positions; use `.font-numeric` or the existing `.font-racing` utility, both with tabular figures
- Every page must use the same font conventions — no page-specific overrides

**Component rules:**
- All pages use `<SEOHead />` for meta — never add raw `<Helmet>` blocks in pages
- `SEOHead` accepts: `title`, `description`, `url`, `ogTitle`, `ogDescription`
- `JsonLd` component: always escape `<` as `\u003c` in `dangerouslySetInnerHTML`

---

## Supabase IDs

```
Project ID:  anwseucontumcwncsqnf
```

Do NOT hardcode these in source files — use environment variables:
```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
```

Access via `env.VITE_SUPABASE_URL` (using `loadEnv` in vite.config.ts), NOT `process.env`.

---

## Vercel

```
Team ID:    team_aRyQGCuvtwToIHRwsGlm0ON6
Project ID: prj_YQIxV5KmI3TIxLnyUMpQIJwiLG2k
```

Deployments are triggered automatically on merge to `main`.

---

## Code Style

- TypeScript strict mode — no `any` without justification
- Functional components only — no class components
- React Query for all Supabase data fetching
- `staleTime` for live data queries: `5 * 60 * 1000` (5 minutes) minimum
- Error handling: always check Supabase errors — throw real errors (not PGRST116), log + degrade gracefully for PGRST116
- No hardcoded season IDs, race IDs, or car IDs in components — always derive from hooks
- Race count stat = `races.length` with NO status filter — all 8 rounds count regardless of postponed status

---

## PR and Commit Rules

If two sessions are running at once, they must not touch the same files or the same area of the repo; otherwise run them one at a time.

Commit message format:
```
type(scope): short description

Types: feat | fix | refactor | chore | fix(data) | feat(seo) | fix(security) | fix(db)
```

PR title format: matches the main commit message.

Every PR must:
1. Pass build (`npm run build`) with zero TypeScript errors
2. Not break existing routes or pages
3. Only touch files stated in the task

---

## Do NOT Touch (without explicit instruction)

| File/Directory | Reason |
|---|---|
| `src/instrument.ts` | Sentry config — fragile |
| `vite.config.ts` | Build config — breaks deploy if wrong |
| `supabase/migrations/` | Schema migrations — destructive if wrong |
| `public/robots.txt` | Already correctly configured |
| `public/BingSiteAuth.xml` | Bing verification — do not modify |
| Any Supabase RLS policies | Auth security — never modify without explicit instruction |

---

## SEO Rules

- All pages must have unique `<title>` and `<meta name="description">`
- Use `SEOHead` component — never raw `<Helmet>` in page files
- `BASE_URL = 'https://wec-pitwall.vercel.app'` — exported from `src/components/SEOHead.tsx`
- Titles are passed whole and each page supplies its own suffix: `title="Standings — WEC Pitwall"`. There is no `buildTitle` helper
- JSON-LD: `JsonLd` component always escapes `<` characters
- Sitemap: only include confirmed routes from React Router config
- Canonical URL: every page must have one via `SEOHead`

---

## Canonical / Prerender Rule

- `index.html` ships a static `<link rel="canonical">`, description and Open Graph values, marked `data-shell`, as the floor for crawlers that do not run JavaScript
- `SEOHead` owns those tags instead of adding a second copy: it writes the route's description and OG values into them and sets the canonical. React Helmet only removes tags it created itself, so a second copy would leave every route with two canonicals, two descriptions and two OG sets
- Under `noIndex`, `SEOHead` removes the canonical and `og:url` outright, so a 404 ends up with no canonical rather than one claiming the home page
- Any prerender or SSR step must remove the static canonical before it injects the route-specific one. Left in place, the prerender waits on the first canonical tag and the build hangs

---

## Security Rules

- Never expose Supabase service role key in client code
- `dangerouslySetInnerHTML`: always sanitize — replace `</` with `\u003c/`
- Auth routes (`/auth`, `/login`, `/reset-password`): Cache-Control `no-store` (already configured in `vercel.json`)
- Supabase RLS: all public tables must have RLS policies — never disable RLS

---

## Known Constraints

- **Developer is mobile-only** (Samsung Galaxy M05) — no local `npm run dev` access
- **Boneyard skeleton screens** pending PC access — do not attempt without `npm run dev`
- **Static data vs live data**: 2026 = Supabase, 2024/2025 = wecData.ts — never mix
- **Le Mans 2026 = June 13** — always highest priority for data completeness near this date
- **Vercel subdomain**: `wec-pitwall.vercel.app` — cannot add DNS TXT/CNAME records (use HTML meta tag for Google Search Console)

---

## Current Season Reference (2026)

Dates and round numbers below are what the static fallback in `src/data/wecData.ts` carries. Live round status comes
from Supabase; do not treat this table as the season state.

| Round | Race | Date | Round no. (static) |
|---|---|---|---|
| — | 1812 km of Qatar | Oct 17, 2026 | `null` (postponed) |
| 1 | 6 Hours of Imola | Apr 19, 2026 | 1 (completed) |
| 2 | 6 Hours of Spa | May 9, 2026 | 3 |
| 3 | 24 Hours of Le Mans | Jun 13, 2026 | 3 |
| 4 | 6 Hours of São Paulo | Jul 12, 2026 | 4 |
| 5 | Lone Star Le Mans | Sep 6, 2026 | 5 |
| 6 | 6 Hours of Fuji | Sep 27, 2026 | 6 |
| 7 | 8 Hours of Bahrain | Nov 7, 2026 | 7 |

2026 Hypercar manufacturers (8): Toyota, Ferrari, BMW, Alpine, Aston Martin, Cadillac, Peugeot, Genesis

---

## Agent-Specific Notes

### For Antigravity
- `AGENTS.md` and `GEMINI.md` at the repo root are discovered automatically and injected as rules every session. Rules are cumulative across workspace and global scope, so this file is the single source of truth — do not duplicate it elsewhere.
- Keep this file short and map-shaped. Anything that is a multi-step workflow belongs in `.agents/skills/` and gets linked from here, not pasted here. A bloated `AGENTS.md` floods the context window on every turn, which is why Google's own guidance is a concise overview that points at skills.
- Slash commands for this project:
  - `/plan` — before touching more than one file
  - `/systematic-debugging` — when the bug is not obvious from the code
  - `/test-driven-development` — for new logic
  - `/verification-before-completion` — before claiming anything works
  - `/code-review` — before opening the PR
  - `/supabase` and `/supabase-postgres-best-practices` — for anything touching the database
  - `/technical-seo-audit` and `/find-broken-links` — for site checks
- Work on a branch, open a PR, never merge. The developer merges.
- If two sessions are running at once they must not touch the same files or the same area of the repo; otherwise run them one at a time.
- Verify before reporting: run the build and the tests and paste the actual output. Do not claim a change works without showing the command that proves it.
- No fabricated data, ever. If the database does not have a value, render nothing rather than inventing one.

### For Claude (Anthropic)
- Has direct Supabase MCP access — can verify and fix data issues directly
- Has Vercel MCP access — can inspect deployments and fetch live HTML
- Use caveman mode when communicating with the developer (Anshul)
- Refer to this file for project context before making suggestions
