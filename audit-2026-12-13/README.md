# Supabase snapshot before the 2026 data correction (13 Dec 2026)

Captured 2026-12-13 16:54 IST, before any write, from the `wec-pitwall` project
(`anwseucontumcwncsqnf`) through the REST API.

- `cars.json`, `drivers.json`, `races.json`, `race_results.json`, `manufacturers.json`,
  `points_scales.json`, `seasons.json`, and the five standings/stats views — the exact
  contents of every table that the correction touched.
- `supabase_restore.sql` — puts those rows back (race_results, drivers, cars, races).
- `supabase_fix.sql` — the correction that was applied.

`profiles`, `favorite_teams`, `notification_subscriptions` and `driver_profiles` are
user-owned tables and were not modified; they are not in the snapshot.
