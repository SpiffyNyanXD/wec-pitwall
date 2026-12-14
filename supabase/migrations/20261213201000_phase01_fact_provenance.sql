-- Phase 0.1: per-value provenance.
--
-- Additive and idempotent. Nothing dropped, nothing renamed.
--
-- Why: a row carries one provenance triple, but a row can hold facts from more
-- than one document. Imola car 50 has a pole time from the qualifying
-- classification and a fastest lap from the race classification, and the row's
-- single source_document can only name one of them. This table records the
-- document behind each individual value, keyed by table, row and column.
--
-- The row-level triple stays the default. When a value is listed here, this
-- entry wins. Values nobody can attribute stay absent rather than guessed.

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

-- Backfill: where a row's triple names a real document, that document becomes
-- the provenance for the columns that triple actually covers. Rows still on
-- 'pre-provenance' get nothing, because there is no document to name.
INSERT INTO public.fact_provenance (table_name, row_id, column_name, source_document, source_url, source_read_at)
SELECT 'race_results', id, c.col, source_document, source_url, source_read_at
FROM public.race_results
CROSS JOIN LATERAL (VALUES ('pole_time'), ('fastest_lap_time'), ('fastest_lap_car_id')) AS c(col)
WHERE source_document <> 'pre-provenance'
  AND CASE c.col
        WHEN 'pole_time'          THEN pole_time IS NOT NULL
        WHEN 'fastest_lap_time'   THEN fastest_lap_time IS NOT NULL
        WHEN 'fastest_lap_car_id' THEN fastest_lap_car_id IS NOT NULL
      END
ON CONFLICT (table_name, row_id, column_name) DO NOTHING;

-- ─────────────────────────────────────────────────────────────
-- ROLLBACK
-- ─────────────────────────────────────────────────────────────
-- DROP TABLE IF EXISTS public.fact_provenance;
