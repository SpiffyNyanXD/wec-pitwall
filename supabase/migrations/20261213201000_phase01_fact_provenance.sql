-- Phase 0.1: per-value provenance, plus the columns phase 2 and 3 need.
--
-- Additive and idempotent. Nothing dropped, nothing renamed.
--
-- Why this exists: a row has one provenance triple, but a row can hold facts
-- from several documents. Imola car 50 carries a pole time from the qualifying
-- classification and a fastest lap from the race classification, and the row's
-- single source_document can only name one of them. fact_provenance records the
-- document behind each individual value, keyed by table, row and column.
--
-- The row-level triple stays as the default for values not listed here; when a
-- value is listed in fact_provenance, that entry wins.

CREATE TABLE IF NOT EXISTS public.fact_provenance (
  table_name      TEXT        NOT NULL,
  row_id          UUID        NOT NULL,
  column_name     TEXT        NOT NULL,
  source_document TEXT        NOT NULL,
  source_url      TEXT,
  source_read_at  TIMESTAMPTZ,
  recorded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (table_name, row_id, column_name)
);

CREATE INDEX IF NOT EXISTS idx_fact_provenance_row ON public.fact_provenance (table_name, row_id);

ALTER TABLE public.fact_provenance ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS public_read_fact_provenance ON public.fact_provenance;
CREATE POLICY public_read_fact_provenance ON public.fact_provenance FOR SELECT USING (true);

-- ── Columns the pages render that the database cannot hold yet ──
-- race results: the classification prints a total time and a gap per car.
ALTER TABLE public.race_results
  ADD COLUMN IF NOT EXISTS total_time TEXT,
  ADD COLUMN IF NOT EXISTS gap        TEXT;

-- races: the round's lap count and the circuit length as used that weekend.
ALTER TABLE public.races
  ADD COLUMN IF NOT EXISTS laps            INTEGER,
  ADD COLUMN IF NOT EXISTS track_length_km NUMERIC(6,3);

-- cars: the model name the entry list prints ("TR010 Hybrid", "499P", ...).
ALTER TABLE public.cars
  ADD COLUMN IF NOT EXISTS model TEXT;

-- team profiles: the fields the static Team type carries and the page renders.
ALTER TABLE public.team_profiles
  ADD COLUMN IF NOT EXISTS chassis   TEXT,
  ADD COLUMN IF NOT EXISTS engine    TEXT,
  ADD COLUMN IF NOT EXISTS wec_debut INTEGER,
  ADD COLUMN IF NOT EXISTS about     TEXT,
  ADD COLUMN IF NOT EXISTS facts     TEXT[];

-- driver profiles: the page renders place of birth from the static entry today.
ALTER TABLE public.driver_profiles
  ADD COLUMN IF NOT EXISTS place_of_birth TEXT;

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK
-- ─────────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS public.fact_provenance;
-- ALTER TABLE public.race_results DROP COLUMN IF EXISTS total_time, DROP COLUMN IF EXISTS gap;
-- ALTER TABLE public.races DROP COLUMN IF EXISTS laps, DROP COLUMN IF EXISTS track_length_km;
-- ALTER TABLE public.cars DROP COLUMN IF EXISTS model;
-- ALTER TABLE public.team_profiles DROP COLUMN IF EXISTS chassis, DROP COLUMN IF EXISTS engine,
--   DROP COLUMN IF EXISTS wec_debut, DROP COLUMN IF EXISTS about, DROP COLUMN IF EXISTS facts;
-- ALTER TABLE public.driver_profiles DROP COLUMN IF EXISTS place_of_birth;
