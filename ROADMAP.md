---
# WEC Pitwall — Product Roadmap
**Last updated:** 2026-12-28
**Status:** 2026 WEC season completed (Bahrain finale, 7 Nov 2026)
**Launch target:** 2027 WEC season opener (~March 2027)

## Phase 1 — Stabilize (completed before 2026 finale)
- [ ] Heal main runtime crash (PR #123 — verify/archive)
- [ ] Close superseded PRs (#121, #122 — verify/archive)
- [x] Remove auth gating for beta (`AUTH_ENABLED = false` in `src/lib/featureFlags.ts`)
- [ ] Set up BetterStack monitoring + public status page
- [ ] Retire empty statuspage.io
- [ ] Verify all pages render on mobile

## Phase 2 — Complete Data + Features (2026 season complete)
- [ ] Enter 2026 Le Mans (R4) full results into Supabase
- [ ] Enter 2026 São Paulo (R5) full results into Supabase
- [ ] Fix 2026 schedule (round numbers, Qatar status)
- [ ] Delete static 2026 data from `wecData.ts` (Supabase only; static fallback still present)
- [ ] Fix 2024 points contradictions (`drivers2024[]`, `teams2024[]`)
- [ ] Add `standings2024.hypercars.teams`
- [ ] Enter 2025 R5–R8 results into `wecData.ts`
- [ ] Fix `standings2025.lmgt3` → `.hypercars` accessors
- [x] Wire `parseMarginToSeconds` into `RaceProfile`
- [x] Fix `duration_hours` usage (no `parseInt` on string)
- [x] Open Driver Comparison / Championship Battle (auth gate disabled via `AUTH_ENABLED = false`)
- [x] SEO: `llms.txt`, `sitemap.xml` routes, canonicals

## Phase 3 — Launch-Ready (Post-Bahrain 2026 → 2027 opener)
- [ ] Re-enable auth + premium tier (`AUTH_ENABLED = true`)
- [ ] Account deletion backend (UI in `Settings.tsx` calls `supabase.functions.invoke('delete-user')`, but `supabase/functions/` is not tracked in this repo)
- [ ] Custom domain: `wecpitwall.com` + `status.wecpitwall.com`
- [x] OG image (1200×630 — `public/og-image.png`)
- [ ] PWA/service worker decision (keep or kill — `public/manifest.json` exists, no service worker)
- [ ] EU compliance final (Termly + processors + deletion)
- [ ] Performance audit + cache hardening
- [ ] Full mobile QA
- [ ] Content freeze before 2027 R1

## Data Sources
- 2026: Supabase (source of truth; static fallback still in `src/data/wecData.ts`)
- 2024/2025: Supabase (`20261215130000_history_2024_2025.sql`, `20261215140000_history_standings_and_times.sql`) and static fallback in `src/data/wecData.ts`
- Standings (2024–2026): Supabase views (auto-calc from `race_results`)
- 2027 entry list: static data in `src/data/season2027Moves.ts` (no results yet)

## Rules
- No merge without preview-verify on phone
- Parallel sessions must not touch the same files or area of the repo; otherwise run one at a time
- 2026 data ONLY in Supabase; never duplicate in `wecData.ts`
- `duration_hours` for all time math; never `parseInt(duration)`
---
