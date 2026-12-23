-- The 2027 import did not supply start times. Clear the database's 11:00 UTC
-- default for this season, including the Prologue. Preserve any sourced start.
UPDATE public.races AS r
SET start_time_utc = NULL
FROM public.seasons AS s
WHERE r.season_id = s.id AND s.year = 2027 AND r.start_time_utc = TIME '11:00:00'
  AND NOT EXISTS (
    SELECT 1 FROM public.fact_provenance AS p
    WHERE p.table_name = 'races' AND p.row_id = r.id
      AND p.column_name = 'start_time_utc'
  );
