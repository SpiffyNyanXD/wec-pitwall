-- Complete the 2026 crew row for car #009.
--
-- Source: the official FIA WEC 2026 provisional entry list (season-level document,
-- not a per-race classification), retrieved 2026-12-15:
--   https://www.fiawec.com/umbrella_media/wec26-entrylist-a4-6936d72065269710536636.pdf
--   "009 ASTON MARTIN THOR TEAM ... Alex RIBERAS (ESP) G  Marco SORENSEN (DEN) P
--    Roman DE ANGELIS (CAN) G"
-- and the car page, same date:
--   https://www.fiawec.com/en/car/2026/009
--
-- The database held Riberas and Sorensen, so the driver standings omitted De Angelis.
-- Only the missing name is inserted; existing rows are untouched.

INSERT INTO drivers (id, car_id, full_name, created_at)
SELECT gen_random_uuid(), c.id, 'Roman De Angelis', now()
FROM cars c
WHERE c.car_number = '009'
  AND c.season_id = 'a1b2c3d4-0001-0001-0001-000000000001'
  AND NOT EXISTS (
    SELECT 1
    FROM drivers d
    WHERE d.car_id = c.id
      AND lower(d.full_name) = lower('Roman De Angelis')
  );
