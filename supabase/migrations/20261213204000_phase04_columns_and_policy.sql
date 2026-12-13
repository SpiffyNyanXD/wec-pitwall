-- Phase 0.4: the columns phases 2 and 3 need, plus the last drifted policy.
--
-- Additive and idempotent. Safe to run twice. No data touched, nothing dropped.
--
-- Columns: everything the pages render that the database cannot hold yet, so
-- RaceProfile, Timeline, DriverProfile and TeamProfile can move off the static
-- file without going blank.
--
-- Policy: notification_subscriptions has a DELETE policy in the live database
-- that exists in no migration ("Users can delete their own subscriptions",
-- qual (auth.uid()) = user_id). It is committed here for the first time and
-- rewritten with the subselect form so it stops being both drift and an
-- Advisor warning.

-- ── race_results: the classification prints these per car ──
ALTER TABLE public.race_results
  ADD COLUMN IF NOT EXISTS total_time TEXT,   -- "6:00:10.939"
  ADD COLUMN IF NOT EXISTS gap        TEXT;   -- "+13.352" / "+1 Lap" / NULL for the winner

-- ── races: round-level facts the schedule and race page show ──
ALTER TABLE public.races
  ADD COLUMN IF NOT EXISTS laps            INTEGER,
  ADD COLUMN IF NOT EXISTS track_length_km NUMERIC(6,3);

-- ── cars: the model the entry list prints, and the livery/team presentation ──
ALTER TABLE public.cars
  ADD COLUMN IF NOT EXISTS model   TEXT,      -- "GR010 Hybrid", "499P", "V-Series.R"
  ADD COLUMN IF NOT EXISTS color   TEXT,      -- team colour used by the UI
  ADD COLUMN IF NOT EXISTS country TEXT;      -- entrant nationality, e.g. "Japan"

-- ── team_profiles: the rest of the static Team type the profile page renders ──
ALTER TABLE public.team_profiles
  ADD COLUMN IF NOT EXISTS chassis    TEXT,
  ADD COLUMN IF NOT EXISTS engine     TEXT,
  ADD COLUMN IF NOT EXISTS wec_debut  INTEGER,
  ADD COLUMN IF NOT EXISTS about      TEXT,
  ADD COLUMN IF NOT EXISTS facts      TEXT[],
  ADD COLUMN IF NOT EXISTS color      TEXT,
  ADD COLUMN IF NOT EXISTS country    TEXT,
  ADD COLUMN IF NOT EXISTS country_flag TEXT;

-- ── driver_profiles: place of birth is rendered from the static entry today ──
ALTER TABLE public.driver_profiles
  ADD COLUMN IF NOT EXISTS place_of_birth TEXT;

-- ── circuits: the flag the circuit cards render ──
ALTER TABLE public.circuits
  ADD COLUMN IF NOT EXISTS flag TEXT;

-- ── the last drifted policy, committed and rewritten ──
DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.notification_subscriptions;
CREATE POLICY "Users can delete their own subscriptions"
  ON public.notification_subscriptions
  FOR DELETE USING ((select auth.uid()) = user_id);

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK
-- ─────────────────────────────────────────────────────────────
-- ALTER TABLE public.race_results DROP COLUMN IF EXISTS total_time, DROP COLUMN IF EXISTS gap;
-- ALTER TABLE public.races DROP COLUMN IF EXISTS laps, DROP COLUMN IF EXISTS track_length_km;
-- ALTER TABLE public.cars DROP COLUMN IF EXISTS model, DROP COLUMN IF EXISTS color, DROP COLUMN IF EXISTS country;
-- ALTER TABLE public.team_profiles DROP COLUMN IF EXISTS chassis, DROP COLUMN IF EXISTS engine,
--   DROP COLUMN IF EXISTS wec_debut, DROP COLUMN IF EXISTS about, DROP COLUMN IF EXISTS facts,
--   DROP COLUMN IF EXISTS color, DROP COLUMN IF EXISTS country, DROP COLUMN IF EXISTS country_flag;
-- ALTER TABLE public.driver_profiles DROP COLUMN IF EXISTS place_of_birth;
-- ALTER TABLE public.circuits DROP COLUMN IF EXISTS flag;
-- DROP POLICY IF EXISTS "Users can delete their own subscriptions" ON public.notification_subscriptions;
