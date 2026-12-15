-- Complete the 2026 crew rows for cars #12 and #007.
--
-- Source: the official FIA WEC 2026 car pages, retrieved 2026-12-15:
--   https://www.fiawec.com/en/car/2026/12   CADILLAC HERTZ TEAM JOTA
--     Alex LYNN / Will STEVENS / Norman NATO
--   https://www.fiawec.com/en/car/2026/007  ASTON MARTIN THOR TEAM
--     Harry TINCKNELL / Tom GAMBLE / Ross GUNN
--
-- The database held two names per car, so the driver standings silently dropped
-- Lynn and Gunn. Only the missing names are inserted; existing rows are untouched.

INSERT INTO drivers (id, car_id, full_name, created_at)
SELECT gen_random_uuid(), c.id, v.full_name, now()
FROM (VALUES
  ('12',  'Alex Lynn'),
  ('007', 'Ross Gunn')
) AS v(car_number, full_name)
JOIN cars c
  ON c.car_number = v.car_number
 AND c.season_id = 'a1b2c3d4-0001-0001-0001-000000000001'
WHERE NOT EXISTS (
  SELECT 1
  FROM drivers d
  WHERE d.car_id = c.id
    AND lower(d.full_name) = lower(v.full_name)
);
