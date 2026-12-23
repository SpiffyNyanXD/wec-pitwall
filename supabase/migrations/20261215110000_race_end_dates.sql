BEGIN;

ALTER TABLE public.races ADD COLUMN IF NOT EXISTS end_date date;

-- Filter by both row ID and existing schedule identity: do not seed races or
-- overwrite dates if these rows have been replaced with a different event.
WITH updated AS (
  UPDATE public.races AS race
  SET scheduled_date = facts.start_date, end_date = facts.end_date
  FROM (VALUES
    ('20000001-0000-0000-0000-000000000004'::uuid, DATE '2026-06-13', DATE '2026-06-13', DATE '2026-06-14'),
    ('20000004-0000-0000-0000-000000000005'::uuid, DATE '2027-06-13', DATE '2027-06-12', DATE '2027-06-13'),
    ('20000004-0000-0000-0000-000000000010'::uuid, DATE '2027-03-21', DATE '2027-03-21', DATE '2027-03-22')
  ) AS facts(id, old_date, start_date, end_date)
  WHERE race.id = facts.id AND race.scheduled_date = facts.old_date
  RETURNING race.id
), sources AS (
  SELECT * FROM (VALUES
    ('20000001-0000-0000-0000-000000000004'::uuid, 'end_date', 'ACO official 2026 Le Mans race start and finish report', 'https://www.24h-lemans.com/en/news/2026-24-hours-of-le-mans-xxx-60800'),
    ('20000004-0000-0000-0000-000000000005'::uuid, 'scheduled_date', 'ACO official Le Mans 2027 programme: race starts on Saturday 12 June', 'https://www.24h-lemans.com/en/schedule'),
    ('20000004-0000-0000-0000-000000000005'::uuid, 'end_date', 'ACO official Le Mans 2027 programme: 24-hour race ends on Sunday 13 June; Test Day is separately on Sunday 6 June', 'https://www.24h-lemans.com/en/schedule'),
    ('20000004-0000-0000-0000-000000000010'::uuid, 'end_date', 'Secondary: MotorSportRadar, American Motorspot and Wikipedia list 21-22 March; FIA confirms late March only. Exact dates unconfirmed.', 'https://motorsportradar.com/race/wec-official-prologue-qatar-2027/')
  ) AS facts(id, column_name, source_document, source_url)
)
INSERT INTO public.fact_provenance (table_name, row_id, column_name, source_document, source_url, source_read_at)
SELECT 'races', sources.id, sources.column_name, sources.source_document, sources.source_url, TIMESTAMPTZ '2026-12-15 05:18:00+00'
FROM sources JOIN updated USING (id)
ON CONFLICT (table_name, row_id, column_name) DO UPDATE SET
  source_document = EXCLUDED.source_document,
  source_url = EXCLUDED.source_url,
  source_read_at = EXCLUDED.source_read_at;

COMMIT;
