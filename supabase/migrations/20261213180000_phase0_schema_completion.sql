-- Phase 0: schema completion, provenance, and drift repair.
--
-- Additive only. Nothing is dropped or renamed, so the whole migration can be
-- reversed by dropping what it adds (see the rollback block at the bottom).
--
-- Two things this fixes:
--   1. driver_profiles and team_profiles exist in the live database but in no
--      migration, so the repo cannot rebuild the database from scratch.
--   2. No content table records where a value came from. Every content table
--      gets source_document, source_url and source_read_at.
--
-- Applying this requires DDL access (psql or the Supabase SQL editor). It is
-- written to be idempotent: safe to run twice.

-- ─────────────────────────────────────────────────────────────
-- 1. Provenance helper
-- ─────────────────────────────────────────────────────────────
-- Existing rows predate provenance tracking and take the value
-- 'pre-provenance'. It is a marker, not a source: any row carrying it has no
-- document behind it yet and must be re-sourced before it is treated as fact.

-- ─────────────────────────────────────────────────────────────
-- 2. Drifted tables: driver_profiles, team_profiles
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.driver_profiles (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name             TEXT NOT NULL UNIQUE,
  nationality           TEXT,
  nationality_code      TEXT,
  date_of_birth         DATE,
  bio                   TEXT,
  photo_url             TEXT,
  total_wec_starts      INTEGER,
  total_wec_wins        INTEGER,
  total_wec_podiums     INTEGER,
  total_le_mans_starts  INTEGER,
  total_le_mans_wins    INTEGER,
  career_highlights     TEXT[],
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.team_profiles (
  id                 UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name          TEXT NOT NULL UNIQUE,
  founded_year       INTEGER,
  headquarters       TEXT,
  bio                TEXT,
  logo_url           TEXT,
  principal          TEXT,
  total_wec_wins     INTEGER,
  total_le_mans_wins INTEGER,
  created_at         TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.driver_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.team_profiles   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS public_read_driver_profiles ON public.driver_profiles;
CREATE POLICY public_read_driver_profiles ON public.driver_profiles FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_team_profiles ON public.team_profiles;
CREATE POLICY public_read_team_profiles   ON public.team_profiles   FOR SELECT USING (true);

-- Career totals the profile page needs and the table cannot hold today.
ALTER TABLE public.driver_profiles
  ADD COLUMN IF NOT EXISTS championships        INTEGER,
  ADD COLUMN IF NOT EXISTS le_mans_wins         INTEGER,
  ADD COLUMN IF NOT EXISTS wec_wins             INTEGER;

-- ─────────────────────────────────────────────────────────────
-- 3. New tables: circuits, race_sessions, driver_lineups
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.circuits (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name           TEXT NOT NULL UNIQUE,
  short_name     TEXT,
  location       TEXT,
  country        TEXT,
  country_code   TEXT,
  length_km      NUMERIC(6,3),
  turns          INTEGER,
  first_wec_year INTEGER,
  description    TEXT,
  timezone       TEXT,
  lap_record     TEXT,          -- WEC race lap only; NULL until a WEC/FIA source is found
  lap_record_year INTEGER,
  lap_record_car TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.race_sessions (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id          UUID NOT NULL REFERENCES public.races(id) ON DELETE CASCADE,
  session_type     TEXT NOT NULL CHECK (session_type IN ('FP1','FP2','FP3','Qualifying','Hyperpole','Warm Up','Race')),
  starts_at        TIMESTAMPTZ,     -- NULL unless a timing sheet gives it
  ends_at          TIMESTAMPTZ,
  duration_minutes INTEGER,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (race_id, session_type)
);

CREATE TABLE IF NOT EXISTS public.driver_lineups (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  race_id      UUID NOT NULL REFERENCES public.races(id) ON DELETE CASCADE,
  car_id       UUID NOT NULL REFERENCES public.cars(id) ON DELETE CASCADE,
  driver_id    UUID NOT NULL REFERENCES public.drivers(id) ON DELETE CASCADE,
  lineup_order INTEGER,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (race_id, car_id, driver_id)
);

ALTER TABLE public.circuits       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.race_sessions  ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.driver_lineups ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_read_circuits ON public.circuits;
CREATE POLICY public_read_circuits       ON public.circuits       FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_race_sessions ON public.race_sessions;
CREATE POLICY public_read_race_sessions  ON public.race_sessions  FOR SELECT USING (true);
DROP POLICY IF EXISTS public_read_driver_lineups ON public.driver_lineups;
CREATE POLICY public_read_driver_lineups ON public.driver_lineups FOR SELECT USING (true);

CREATE INDEX IF NOT EXISTS idx_race_sessions_race  ON public.race_sessions (race_id);
CREATE INDEX IF NOT EXISTS idx_driver_lineups_race  ON public.driver_lineups (race_id, car_id);
CREATE INDEX IF NOT EXISTS idx_driver_lineups_driver ON public.driver_lineups (driver_id);

-- ─────────────────────────────────────────────────────────────
-- 4. Pole and fastest-lap detail on race_results
-- ─────────────────────────────────────────────────────────────
-- Today only booleans exist, so a pole time and its driver cannot be stored.
ALTER TABLE public.race_results
  ADD COLUMN IF NOT EXISTS pole_time          TEXT,
  ADD COLUMN IF NOT EXISTS fastest_lap_time   TEXT,
  ADD COLUMN IF NOT EXISTS fastest_lap_car_id UUID REFERENCES public.cars(id);

-- ─────────────────────────────────────────────────────────────
-- 5. Provenance on every content table
-- ─────────────────────────────────────────────────────────────
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'seasons','manufacturers','cars','drivers','races','race_results','points_scales',
    'circuits','race_sessions','driver_lineups','driver_profiles','team_profiles'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS source_document TEXT', t);
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS source_url TEXT', t);
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS source_read_at TIMESTAMPTZ', t);
    EXECUTE format($f$UPDATE public.%I SET source_document = 'pre-provenance' WHERE source_document IS NULL$f$, t);
    EXECUTE format('ALTER TABLE public.%I ALTER COLUMN source_document SET NOT NULL', t);
  END LOOP;
END $$;

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK (run by hand if this needs reversing)
-- ─────────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS public.driver_lineups, public.race_sessions, public.circuits;
-- ALTER TABLE public.race_results DROP COLUMN IF EXISTS pole_time,
--   DROP COLUMN IF EXISTS fastest_lap_time, DROP COLUMN IF EXISTS fastest_lap_car_id;
-- ALTER TABLE public.driver_profiles DROP COLUMN IF EXISTS championships,
--   DROP COLUMN IF EXISTS le_mans_wins, DROP COLUMN IF EXISTS wec_wins;
-- ALTER TABLE <each content table> DROP COLUMN source_document, DROP COLUMN source_url, DROP COLUMN source_read_at;
-- driver_profiles and team_profiles are NOT dropped by the rollback: they hold live data.
