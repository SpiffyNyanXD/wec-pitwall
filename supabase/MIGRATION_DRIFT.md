# Supabase Migration Drift Diagnosis & Reconciliation Plan

- **Repository:** `SpiffyNyanXD/wec-pitwall`
- **Remote project:** `anwseucontumcwncsqnf`
- **Diagnosis date:** 2026-12-28 (read-only; zero remote writes performed)
- **Base commit:** `aef6521` (`origin/main`)

> **Status: STEPS 1–3 DONE; STEPS 4–5 STOPPED FOR APPROVAL.**
> No write commands (`db push`, `db reset`, `migration repair`, or DDL/DML) were executed against the remote database.

## Done

Steps 1–3 (repo-only, no remote writes) are complete on branch `docs/migration-drift-plan`:

1. **Reconstructed 11 local migration files verbatim** from `supabase_migrations.schema_migrations.statements`:
   - `20260426081122_add_username_to_profiles.sql`
   - `20260502162227_add_marketing_emails_to_profiles.sql`
   - `20260505083759_seed_imola_2026_base_fixed.sql`
   - `20260505083831_seed_imola_cars_drivers_results.sql`
   - `20260505083849_seed_imola_drivers.sql`
   - `20260506112903_fix_qatar_duration_and_8h_scale.sql`
   - `20260507060433_add_pole_fastestlap_bonus_columns.sql`
   - `20260507060512_fix_standings_views_with_bonus.sql`
   - `20260507060824_fix_imola_points_and_add_pole_fl_columns.sql`
   - `20260507110510_add_pole_fastest_lap_columns.sql`
   - `20260507110607_create_car_season_stats_view.sql`
2. **Neutralised `supabase/migrations/20260503000002_seed_imola_2026.sql`** (kept in place as a comment-only placeholder so version `20260503000002` stays in the history). Its original body used invalid non-hex UUIDs (`m0000001-`, `r0000001-`, `c0000001-`, and 175 references like them) that fail on Postgres; it is superseded by `20260505083759` through `20260505083849`.
3. **Outstanding (pending developer approval):** Steps 4 and 5 (`supabase migration repair` on `anwseucontumcwncsqnf`) have **not** been run.

---

## Executive Summary

Supabase Preview fails with `"Remote migration versions not found in local migrations directory."` because the repo (`supabase/migrations/`) and the remote ledger (`supabase_migrations.schema_migrations`) have drifted in **both** directions:

| Set | Count | Notes |
| --- | ---: | --- |
| Present in both | **15** | All backfilled (`created_by = 'instinct-backfill'`, `statements = NULL` remotely) |
| Remote-only | **19** | `20260426081122` – `20260512035448`, all `created_by = 'anshulas2009@gmail.com'`, **full verbatim SQL preserved** in `statements` |
| Local-only | **3** | Not just `20261215150000` — `20261215121000` and `20261215122000` are also absent from remote history. **All 3 effects are already present in the live DB.** |

Total: **34** remote rows, **18** local files.

### Key Additional Findings (Read-Only Inspection)

1. **No `applied_at` column exists.** `supabase_migrations.schema_migrations` has columns: `version`, `statements`, `name`, `created_by`, `idempotency_key`, `rollback`. The UTC timestamp is encoded in the 14-digit `version` (`YYYYMMDDHHMMSS`).
2. **Every remote-only migration's SQL is intact.** All 19 remote-only entries store `stmt_count = 1` with the full SQL text (`47,610` bytes of SQL across `statements`), so nothing has to be guessed from version numbers.
3. **Local `20260503000002_seed_imola_2026.sql` cannot run on Postgres as written.** It uses invalid non-hex UUID literals (`m0000001-...`, `r0000001-...`, `c0000001-...`, `c0000002-...` — 175 occurrences). The live DB (`20000001-...`–`20000004-...`) and downstream local migrations (`20261215020000`: 386 refs, `20261215110000`: 2 refs, `20261215130000`: 80 refs) all depend on the valid hex UUID scheme introduced by remote-only migrations `20260505083759`–`20260505083849`.
4. **Out-of-band drift spotted in live objects:**
   - `public.v_historical_driver_standings` (defined in local `20261215140000_history_standings_and_times.sql:340`, which *is* recorded as applied remotely) does **not** exist in `information_schema.views` on production. Live public views are: `v_car_season_stats`, `v_hypercar_driver_standings`, `v_hypercar_drivers_standings`, `v_hypercar_manufacturers_standings`, `v_lmgt3_drivers_standings`, `v_lmgt3_teams_standings`.
   - `public.points_scales` for `duration_hours = 10` currently holds `2.00`–`38.00` on production (10 rows), whereas `20260506112903` originally inserted `1.00`–`25.00`.
   - `public.profiles` currently carries **three** non-internal triggers: `enforce_lowercase_username`, `set_profiles_updated_at`, and `update_profiles_updated_at`.
   - `public.seasons` currently has 2024 (`is_active = false`), 2025 (`is_active = false`), 2026 (`is_active = true`), 2027 (`is_active = false`).

---

## 1. Full Remote Migration History (34 Rows)

Source: `supabase_migrations.schema_migrations` on `anwseucontumcwncsqnf`, ordered by `version`. Note: there is no `applied_at` column; `Version (UTC)` is parsed from `version`.

| # | Version | Version (UTC) | Name | `created_by` | `stmt_count` | SQL Bytes |
| ---: | --- | --- | --- | --- | ---: | ---: |
| 1 | `20251212152421` | `2025-12-12 15:24:21Z` | `ac6484ac-409d-4aef-aaeb-7e9d3f2e391a` | `instinct-backfill` | `NULL` | 0 |
| 2 | `20260426081122` | `2026-04-26 08:11:22Z` | `add_username_to_profiles` | `anshulas2009@gmail.com` | 1 | 2173 |
| 3 | `20260502162227` | `2026-05-02 16:22:27Z` | `add_marketing_emails_to_profiles` | `anshulas2009@gmail.com` | 1 | 206 |
| 4 | `20260503000001` | `2026-05-03 00:00:01Z` | `wec_core_schema` | `instinct-backfill` | `NULL` | 0 |
| 5 | `20260503000002` | `2026-05-03 00:00:02Z` | `seed_imola_2026` | `instinct-backfill` | `NULL` | 0 |
| 6 | `20260503000003` | `2026-05-03 00:00:03Z` | `standings_views` | `instinct-backfill` | `NULL` | 0 |
| 7 | `20260503125724` | `2026-05-03 12:57:24Z` | `wec_core_schema` | `anshulas2009@gmail.com` | 1 | 4812 |
| 8 | `20260505083759` | `2026-05-05 08:37:59Z` | `seed_imola_2026_base_fixed` | `anshulas2009@gmail.com` | 1 | 2820 |
| 9 | `20260505083831` | `2026-05-05 08:38:31Z` | `seed_imola_cars_drivers_results` | `anshulas2009@gmail.com` | 1 | 11526 |
| 10 | `20260505083849` | `2026-05-05 08:38:49Z` | `seed_imola_drivers` | `anshulas2009@gmail.com` | 1 | 3750 |
| 11 | `20260505084707` | `2026-05-05 08:47:07Z` | `standings_views` | `anshulas2009@gmail.com` | 1 | 2622 |
| 12 | `20260506112903` | `2026-05-06 11:29:03Z` | `fix_qatar_duration_and_8h_scale` | `anshulas2009@gmail.com` | 1 | 733 |
| 13 | `20260506112946` | `2026-05-06 11:29:46Z` | `fix_standings_views_season_aware` | `anshulas2009@gmail.com` | 1 | 3351 |
| 14 | `20260507060433` | `2026-05-07 06:04:33Z` | `add_pole_fastestlap_bonus_columns` | `anshulas2009@gmail.com` | 1 | 397 |
| 15 | `20260507060448` | `2026-05-07 06:04:48Z` | `fix_imola_2026_bonus_points` | `anshulas2009@gmail.com` | 1 | 1172 |
| 16 | `20260507060512` | `2026-05-07 06:05:12Z` | `fix_standings_views_with_bonus` | `anshulas2009@gmail.com` | 1 | 3595 |
| 17 | `20260507060824` | `2026-05-07 06:08:24Z` | `fix_imola_points_and_add_pole_fl_columns` | `anshulas2009@gmail.com` | 1 | 1416 |
| 18 | `20260507110510` | `2026-05-07 11:05:10Z` | `add_pole_fastest_lap_columns` | `anshulas2009@gmail.com` | 1 | 151 |
| 19 | `20260507110547` | `2026-05-07 11:05:47Z` | `fix_team_names_and_drivers` | `anshulas2009@gmail.com` | 1 | 1358 |
| 20 | `20260507110607` | `2026-05-07 11:06:07Z` | `create_car_season_stats_view` | `anshulas2009@gmail.com` | 1 | 821 |
| 21 | `20260510062750` | `2026-05-10 06:27:50Z` | `seed_spa_2026_results` | `anshulas2009@gmail.com` | 1 | 3442 |
| 22 | `20260510062822` | `2026-05-10 06:28:22Z` | `seed_spa_2026_lmgt3_results` | `anshulas2009@gmail.com` | 1 | 2150 |
| 23 | `20260512035448` | `2026-05-12 03:54:48Z` | `grant_view_access_to_anon` | `anshulas2009@gmail.com` | 1 | 1115 |
| 24 | `20261213180000` | `2026-12-13 18:00:00Z` | `phase0_schema_completion` | `instinct-backfill` | `NULL` | 0 |
| 25 | `20261213201000` | `2026-12-13 20:10:00Z` | `phase01_fact_provenance` | `instinct-backfill` | `NULL` | 0 |
| 26 | `20261213202000` | `2026-12-13 20:20:00Z` | `phase02_function_hardening` | `instinct-backfill` | `NULL` | 0 |
| 27 | `20261213203000` | `2026-12-13 20:30:00Z` | `phase03_views_and_rls` | `instinct-backfill` | `NULL` | 0 |
| 28 | `20261213204000` | `2026-12-13 20:40:00Z` | `phase04_columns_and_policy` | `instinct-backfill` | `NULL` | 0 |
| 29 | `20261213210000` | `2026-12-13 21:00:00Z` | `phase02b_restore_username_availability_rpc` | `instinct-backfill` | `NULL` | 0 |
| 30 | `20261215020000` | `2026-12-15 02:00:00Z` | `driver_round_points` | `instinct-backfill` | `NULL` | 0 |
| 31 | `20261215110000` | `2026-12-15 11:00:00Z` | `race_end_dates` | `instinct-backfill` | `NULL` | 0 |
| 32 | `20261215120000` | `2026-12-15 12:00:00Z` | `clear_unsourced_2027_start_times` | `instinct-backfill` | `NULL` | 0 |
| 33 | `20261215130000` | `2026-12-15 13:00:00Z` | `history_2024_2025` | `instinct-backfill` | `NULL` | 0 |
| 34 | `20261215140000` | `2026-12-15 14:00:00Z` | `history_standings_and_times` | `instinct-backfill` | `NULL` | 0 |

---

## 2. Full Local Migration List (18 Files)

Source: `supabase/migrations/` at commit `aef6521`.

| # | Version | Filename | Bytes |
| ---: | --- | --- | ---: |
| 1 | `20251212152421` | `20251212152421_ac6484ac-409d-4aef-aaeb-7e9d3f2e391a.sql` | 3722 |
| 2 | `20260503000001` | `20260503000001_wec_core_schema.sql` | 5281 |
| 3 | `20260503000002` | `20260503000002_seed_imola_2026.sql` | 21798 |
| 4 | `20260503000003` | `20260503000003_standings_views.sql` | 3262 |
| 5 | `20261213180000` | `20261213180000_phase0_schema_completion.sql` | 9281 |
| 6 | `20261213201000` | `20261213201000_phase01_fact_provenance.sql` | 2651 |
| 7 | `20261213202000` | `20261213202000_phase02_function_hardening.sql` | 2576 |
| 8 | `20261213203000` | `20261213203000_phase03_views_and_rls.sql` | 5461 |
| 9 | `20261213204000` | `20261213204000_phase04_columns_and_policy.sql` | 3837 |
| 10 | `20261213210000` | `20261213210000_phase02b_restore_username_availability_rpc.sql` | 1127 |
| 11 | `20261215020000` | `20261215020000_driver_round_points.sql` | 60151 |
| 12 | `20261215110000` | `20261215110000_race_end_dates.sql` | 2271 |
| 13 | `20261215120000` | `20261215120000_clear_unsourced_2027_start_times.sql` | 482 |
| 14 | `20261215121000` | `20261215121000_2026_crew_completion.sql` | 950 |
| 15 | `20261215122000` | `20261215122000_crew_009_de_angelis.sql` | 976 |
| 16 | `20261215130000` | `20261215130000_history_2024_2025.sql` | 2414564 |
| 17 | `20261215140000` | `20261215140000_history_standings_and_times.sql` | 141872 |
| 18 | `20261215150000` | `20261215150000_normalise_team_names.sql` | 345 |

---

## 3. Three-Way Diff

### Present in Both (15)
- `20251212152421` — `ac6484ac-409d-4aef-aaeb-7e9d3f2e391a`
- `20260503000001` — `wec_core_schema`
- `20260503000002` — `seed_imola_2026` *(warning: local file uses invalid non-hex UUIDs)*
- `20260503000003` — `standings_views`
- `20261213180000` — `phase0_schema_completion`
- `20261213201000` — `phase01_fact_provenance`
- `20261213202000` — `phase02_function_hardening`
- `20261213203000` — `phase03_views_and_rls`
- `20261213204000` — `phase04_columns_and_policy`
- `20261213210000` — `phase02b_restore_username_availability_rpc`
- `20261215020000` — `driver_round_points`
- `20261215110000` — `race_end_dates`
- `20261215120000` — `clear_unsourced_2027_start_times`
- `20261215130000` — `history_2024_2025`
- `20261215140000` — `history_standings_and_times`

### Remote-Only (19)
- `20260426081122` — `add_username_to_profiles`
- `20260502162227` — `add_marketing_emails_to_profiles`
- `20260503125724` — `wec_core_schema`
- `20260505083759` — `seed_imola_2026_base_fixed`
- `20260505083831` — `seed_imola_cars_drivers_results`
- `20260505083849` — `seed_imola_drivers`
- `20260505084707` — `standings_views`
- `20260506112903` — `fix_qatar_duration_and_8h_scale`
- `20260506112946` — `fix_standings_views_season_aware`
- `20260507060433` — `add_pole_fastestlap_bonus_columns`
- `20260507060448` — `fix_imola_2026_bonus_points`
- `20260507060512` — `fix_standings_views_with_bonus`
- `20260507060824` — `fix_imola_points_and_add_pole_fl_columns`
- `20260507110510` — `add_pole_fastest_lap_columns`
- `20260507110547` — `fix_team_names_and_drivers`
- `20260507110607` — `create_car_season_stats_view`
- `20260510062750` — `seed_spa_2026_results`
- `20260510062822` — `seed_spa_2026_lmgt3_results`
- `20260512035448` — `grant_view_access_to_anon`

### Local-Only (3)
- `20261215121000` — `20261215121000_2026_crew_completion.sql` *(added in `331b0fa`, PR #288)*
- `20261215122000` — `20261215122000_crew_009_de_angelis.sql` *(added in `331b0fa`, PR #288)*
- `20261215150000` — `20261215150000_normalise_team_names.sql` *(added in `bc2439a`, PR #301)*

---

## 4. Analysis of All 19 Remote-Only Migrations (Verbatim SQL)

Every entry below was read directly from `supabase_migrations.schema_migrations.statements` on `anwseucontumcwncsqnf` and cross-checked against all 18 local files in `supabase/migrations/`.

| Version | Name | Actual SQL Effect (from remote `statements`) | Local Coverage | Recommendation |
| --- | --- | --- | --- | --- |
| `20260426081122` | `add_username_to_profiles` | Adds `public.profiles.username TEXT UNIQUE` + `CHECK` constraints `username_length` (3–20) and `username_format` (`^[a-zA-Z0-9_]+$`). Creates `lowercase_username()` + `enforce_lowercase_username` trigger; `is_username_available(TEXT)` (`SECURITY DEFINER`) + `GRANT EXECUTE` to `authenticated, anon`; replaces `handle_new_user()` + `on_auth_user_created` trigger (`ON CONFLICT (id) DO NOTHING`); creates `handle_updated_at()` + `set_profiles_updated_at` trigger. | **Missing.** Referenced by `phase02` (`20261213202000`) and `phase02b` (`20261213210000`), never created locally. | **Reconstruct local file** |
| `20260502162227` | `add_marketing_emails_to_profiles` | `ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS marketing_emails BOOLEAN DEFAULT true NOT NULL;` + column comment. | **Missing.** Confirmed present on live `profiles`. | **Reconstruct local file** |
| `20260503125724` | `wec_core_schema` | Creates `seasons`, `races`, `manufacturers`, `cars`, `drivers`, `race_results`, `points_scales`, 4 indexes, enables RLS on all 7, creates all 7 `public_read_*` `SELECT` policies. | **Exact duplicate** of local `20260503000001_wec_core_schema.sql` (only comments differ). Running both fails with `relation "seasons" already exists`. | **`migration repair --status reverted`** |
| `20260505083759` | `seed_imola_2026_base_fixed` | Inserts `points_scales` (6h, 24h), 2026 `seasons` row (`a1b2c3d4-0001-...`), 13 `manufacturers` (`10000001-...`), 7 `races` (`20000001-...`, with early Qatar `duration_hours = 24`). | **Required.** Local `20260503000002` uses invalid non-hex UUIDs (`m0000001-...`, `r0000001-...`). Downstream migrations (`20261215020000`, `20261215110000`, `20261215130000`) and live DB all use `10000001-...`/`20000001-...`. | **Reconstruct local file** (and neutralize `20260503000002` on rebuild) |
| `20260505083831` | `seed_imola_cars_drivers_results` | Inserts 17 Hypercar (`30000001-...`) + 18 LMGT3 (`30000002-...`) `cars` (with early team names such as `'BMW WRT'`, `'Cadillac JOTA'`, `'Aston Martin Aramco'`, `'Genesis X Speedworks'`, `'Manthey EMA'`, `'Manthey DK'`, `'Racing Team Turkey TF'`) and 35 Imola `race_results`. | **Required** for the valid `30000001-...`/`30000002-...` car UUIDs referenced downstream. | **Reconstruct local file** |
| `20260505083849` | `seed_imola_drivers` | Inserts 46 Hypercar + 6 LMGT3 `drivers` referencing `30000001-...`/`30000002-...` (contains early placeholder/wrong names such as `'Carlos Félix da Costa'`, `'Filipe Albuquerque'`, `'Tom McIntosh'`, `'Ben Harper'`, `'Jenson Button McDonald'`, `'John Edgar'`). | **Required** for downstream foreign-key / crew-completion references on clean rebuild (`20261215121000`, `20261215122000`). | **Reconstruct local file** |
| `20260505084707` | `standings_views` | Creates non-season-aware `v_hypercar_drivers_standings`, `v_hypercar_manufacturers_standings`, `v_lmgt3_teams_standings`, `v_lmgt3_drivers_standings` + `GRANT SELECT` to `anon, authenticated`. | Covered by local `20260503000003_standings_views.sql` and completely superseded by `20260507060512`. | **`migration repair --status reverted`** |
| `20260506112903` | `fix_qatar_duration_and_8h_scale` | Sets `races.duration_hours = 10` for `'1812 km of Qatar'`; inserts 8h (`38..2`) and 10h (`25..1`) rows into `points_scales`. | **Missing.** Note: live `10h` scale was later updated outside migrations to `38..2`. | **Reconstruct local file** |
| `20260506112946` | `fix_standings_views_season_aware` | Drops and recreates the 4 standings views partitioned by `season_id` (no bonus columns yet) + `GRANT SELECT`. | Completely superseded by `20260507060512`. | **`migration repair --status reverted`** |
| `20260507060433` | `add_pole_fastestlap_bonus_columns` | Adds `is_pole_position`, `is_fastest_lap`, `bonus_points_drivers`, `bonus_points_manufacturers` (`IF NOT EXISTS`) to `public.race_results`. | **Missing.** All 4 columns exist live and `is_pole_position` is updated by `20261215140000`. | **Reconstruct local file** |
| `20260507060448` | `fix_imola_2026_bonus_points` | Data-only `UPDATE` setting bonus pts / `is_pole_position` / `is_fastest_lap` on `#51`, `#50`, `#35`, `#10` for Imola (`20000001-...0002`). | Data-only; no schema effect (partially overlapped by `20260507060824`). | **`migration repair --status reverted`** |
| `20260507060512` | `fix_standings_views_with_bonus` | Drops and recreates the 4 standings views with `season_id`, `wins`, `podiums`, `poles` (`is_pole_position`), `fastest_laps` (`is_fastest_lap`) + `GRANT SELECT`. | **Missing.** Matches live `pg_get_viewdef('public.v_hypercar_drivers_standings')` verbatim. | **Reconstruct local file** |
| `20260507060824` | `fix_imola_points_and_add_pole_fl_columns` | Adds `had_pole_position`, `had_fastest_lap` (`IF NOT EXISTS`) to `public.race_results`, plus updates `#51`, `#35`, `#50`, `#10` Imola rows. | **Missing.** Both columns exist live and `had_pole_position` is updated by `20261215140000`. | **Reconstruct local file** |
| `20260507110510` | `add_pole_fastest_lap_columns` | Adds `pole_position`, `fastest_lap` (**no `IF NOT EXISTS`**) to `public.race_results`. | **Missing.** Both columns exist live and are read by `v_car_season_stats`. *(Add `IF NOT EXISTS` if reconstructed defensively, though an empty-DB replay doesn't collide.)* | **Reconstruct local file** |
| `20260507110547` | `fix_team_names_and_drivers` | Data-only `UPDATE` of 8 car team names (including `'Aston Martin Thor Team'` — the exact typo later fixed by local `20261215150000`) and renames `'Matteo Cressoni'` → `'Roberto Pera'` on `#92`. | Data-only; no schema effect. | **`migration repair --status reverted`** |
| `20260507110607` | `create_car_season_stats_view` | Creates `public.v_car_season_stats` + `GRANT SELECT` to `anon, authenticated`. | **Missing.** Matches live `pg_get_viewdef('public.v_car_season_stats')` verbatim; `phase03` (`20261213203000:19-22`) explicitly comments that no tracked migration creates it. | **Reconstruct local file** |
| `20260510062750` | `seed_spa_2026_results` | Data-only `INSERT` of 16 Hypercar Spa 2026 `race_results` + marks Spa (`20000001-...0003`) `completed`. | Data-only; no schema effect. | **`migration repair --status reverted`** |
| `20260510062822` | `seed_spa_2026_lmgt3_results` | Data-only `INSERT` of 10 LMGT3 Spa 2026 `race_results` + sets `#92` `team_name = 'Manthey PureRxcing'`. **Hazard:** references car UUID `30000002-0000-0000-0000-000000000019` (`#46 WRT`). | Data-only; no schema effect. | **`migration repair --status reverted`** |
| `20260512035448` | `grant_view_access_to_anon` | `GRANT SELECT` on the 5 views and 7 base tables to `anon, authenticated` + a read-only verification `SELECT`. | Redundant with `20260503000003` + `20261213203000_phase03_views_and_rls.sql`. | **`migration repair --status reverted`** |

### Summary Split of the 19 Remote-Only Migrations

- **Reconstruct as local files (11):** `20260426081122`, `20260502162227`, `20260505083759`, `20260505083831`, `20260505083849`, `20260506112903`, `20260507060433`, `20260507060512`, `20260507060824`, `20260507110510`, `20260507110607`
  *(7 DDL/view migrations required for schema parity + 4 seed/scale migrations required for valid hex UUIDs and `points_scales` used by downstream local migrations.)*
- **Repair as reverted remotely (8):** `20260503125724`, `20260505084707`, `20260506112946`, `20260507060448`, `20260507110547`, `20260510062750`, `20260510062822`, `20260512035448`
  *(1 exact schema duplicate, 2 superseded intermediate views, 4 data-only patches, 1 redundant grant script.)*

> **Note on `20260503000002_seed_imola_2026.sql`:** Because local `20260503000002` contains invalid non-hex UUIDs (`m0000001-...`, `r0000001-...`, `c0000001-...`, `c0000002-...`), it must be replaced with a no-op comment (or removed + repaired) **before** running a shadow-database rebuild once `20260505083759`–`20260505083849` are reconstructed. Otherwise an empty-DB replay stops at `20260503000002` with `invalid input syntax for type uuid`.

---

## 5. Verification of All 3 Local-Only Migrations Against Live DB

All three local-only migrations are data-only and their effects are **already present** in `anwseucontumcwncsqnf`:

| Version | File | Expected Effect | Live Verification | Status |
| --- | --- | --- | --- | --- |
| `20261215121000` | `20261215121000_2026_crew_completion.sql` | Inserts `'Alex Lynn'` (`#12`) and `'Ross Gunn'` (`#007`) for 2026 (`a1b2c3d4-0001-...`) | 2026 `#12`: `Alex Lynn`, `Louis Delétraz`, `Norman Nato`, `Ricky Taylor`, `Will Stevens`. 2026 `#007`: `Harry Tincknell`, `Ross Gunn`, `Tom Gamble`. | **EFFECT PRESENT** |
| `20261215122000` | `20261215122000_crew_009_de_angelis.sql` | Inserts `'Roman De Angelis'` (`#009`) for 2026 (`a1b2c3d4-0001-...`) | 2026 `#009`: `Alex Riberas`, `Marco Sørensen`, `Roman De Angelis`. | **EFFECT PRESENT** |
| `20261215150000` | `20261215150000_normalise_team_names.sql` | `UPDATE cars SET team_name = 'Aston Martin THOR Team' WHERE team_name ILIKE 'Aston Martin Thor Team'` | All 6 live rows for `#007` and `#009` across 2025, 2026, and 2027 have `team_name = 'Aston Martin THOR Team'` (0 rows with `'Thor'`). | **EFFECT PRESENT** |

---

## 6. Proposed Reconciliation Command Sequence (Stop for Approval)

Do **not** run steps marked `WRITES TO REMOTE DB` until you have reviewed the reconstructed SQL files and approved the plan.
*(Note: current Supabase CLI docs use `--remote`; on older CLI releases use `--linked` as the equivalent flag.)*

```bash
# 1. Link CLI to remote project (local config/cache only)
#    [NO REMOTE WRITE — local/repo only]
supabase link --project-ref anwseucontumcwncsqnf

# 2. Extract verbatim SQL from remote schema_migrations into the 11 local files
#    (read-only SELECT against supabase_migrations.schema_migrations; writes local files only):
#      supabase/migrations/20260426081122_add_username_to_profiles.sql
#      supabase/migrations/20260502162227_add_marketing_emails_to_profiles.sql
#      supabase/migrations/20260505083759_seed_imola_2026_base_fixed.sql
#      supabase/migrations/20260505083831_seed_imola_cars_drivers_results.sql
#      supabase/migrations/20260505083849_seed_imola_drivers.sql
#      supabase/migrations/20260506112903_fix_qatar_duration_and_8h_scale.sql
#      supabase/migrations/20260507060433_add_pole_fastestlap_bonus_columns.sql
#      supabase/migrations/20260507060512_fix_standings_views_with_bonus.sql
#      supabase/migrations/20260507060824_fix_imola_points_and_add_pole_fl_columns.sql
#      supabase/migrations/20260507110510_add_pole_fastest_lap_columns.sql
#      supabase/migrations/20260507110607_create_car_season_stats_view.sql
#    [NO REMOTE WRITE — repo/local only]
psql "$SUPABASE_DB_URL" -Atc \
  "SELECT array_to_string(statements, E'\n')
   FROM supabase_migrations.schema_migrations
   WHERE version = '<VERSION>';" \
  > "supabase/migrations/<VERSION>_<NAME>.sql"

# 3. Neutralize the broken non-hex-UUID local seed file (in a follow-up PR) so
#    empty-DB replay uses 20260505083759–20260505083849 instead of failing on 'm0000001-...':
#      replace body of supabase/migrations/20260503000002_seed_imola_2026.sql
#      with a comment explaining it was superseded by 20260505083759–20260505083849
#    [NO REMOTE WRITE — repo/local only]

# 4. Mark the 8 duplicate / superseded / data-only remote-only versions as reverted
#    so they stop blocking Supabase Preview and db push:
#    [WRITES TO REMOTE DB — schema_migrations ledger only; no DDL/DML on app tables]
supabase migration repair --status reverted \
  20260503125724 \
  20260505084707 \
  20260506112946 \
  20260507060448 \
  20260507110547 \
  20260510062750 \
  20260510062822 \
  20260512035448 \
  --remote

# 5. Mark the 3 local-only migrations (effects already verified present) as applied:
#    [WRITES TO REMOTE DB — schema_migrations ledger only; no DDL/DML on app tables]
supabase migration repair --status applied \
  20261215121000 \
  20261215122000 \
  20261215150000 \
  --remote

# 6. Verify ledger parity (read-only)
#    [NO REMOTE WRITE — read-only comparison]
supabase migration list --remote
```

**Approval gate:** Steps 4 and 5 mutate `supabase_migrations.schema_migrations` on production project `anwseucontumcwncsqnf` (metadata only — no table schema or row data is modified). Do **not** run `supabase db push` as part of reconciliation.

---

## 7. Shadow-Database Proof (Verify Repo Rebuilds Production Schema)

Run these commands locally (requires Docker and `supabase` CLI) **after** reconstructing the 11 local files and neutralizing `20260503000002_seed_imola_2026.sql`. This builds a brand-new local Postgres shadow database from `supabase/migrations/` alone and diffs its `public` schema against live production:

```bash
# 1. Start local Supabase stack (shadow DB) and replay every local migration from empty
#    [NO REMOTE WRITE — local Docker only]
supabase start
supabase db reset --local

# 2. Diff the freshly migrated local DB schema against remote production
#    (on older CLI versions, replace --remote with --linked)
#    [NO REMOTE WRITE — read-only diff against remote]
supabase db diff --remote --schema public
```

### Expected Residual Diffs to Review (Known Beforehand)
- `public.v_historical_driver_standings` — created by local `20261215140000_history_standings_and_times.sql:340`, currently absent on remote. Decide whether to apply it or drop it from the schema baseline.
- `public.points_scales` data (`duration_hours = 10` is `2.00..38.00` live vs `1.00..25.00` in `20260506112903`) — data diff, not schema diff; verify if a follow-up migration should record it.
- Any `2026`/`2027` live data edits applied directly via SQL Editor outside `supabase/migrations/` (note: `db diff` compares schema DDL, not row data).
