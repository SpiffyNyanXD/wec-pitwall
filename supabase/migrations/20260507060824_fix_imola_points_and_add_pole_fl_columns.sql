
-- Add pole position and fastest lap columns to race_results
ALTER TABLE public.race_results
ADD COLUMN IF NOT EXISTS had_pole_position BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS had_fastest_lap BOOLEAN NOT NULL DEFAULT FALSE;

-- Fix #51 Ferrari: 19 pts (18 race + 1 Hyperpole bonus) for drivers + manufacturers
UPDATE public.race_results
SET points_drivers = 19, points_manufacturers = 19
WHERE car_id = '30000001-0000-0000-0000-000000000003'::uuid
  AND race_id = '20000001-0000-0000-0000-000000000002'::uuid;

-- Fix Alpine manufacturer: 13 pts (source data confirmed)
UPDATE public.race_results
SET points_manufacturers = 13
WHERE car_id = '30000001-0000-0000-0000-000000000008'::uuid
  AND race_id = '20000001-0000-0000-0000-000000000002'::uuid;

-- Set Hyperpole: #51 Ferrari AF Corse
UPDATE public.race_results
SET had_pole_position = TRUE
WHERE car_id = '30000001-0000-0000-0000-000000000003'::uuid
  AND race_id = '20000001-0000-0000-0000-000000000002'::uuid;

-- Set Fastest Race Lap: #50 Ferrari AF Corse
UPDATE public.race_results
SET had_fastest_lap = TRUE
WHERE car_id = '30000001-0000-0000-0000-000000000004'::uuid
  AND race_id = '20000001-0000-0000-0000-000000000002'::uuid;

-- LMGT3 Pole: #10 Garage 59
UPDATE public.race_results
SET had_pole_position = TRUE
WHERE car_id = '30000002-0000-0000-0000-000000000013'::uuid
  AND race_id = '20000001-0000-0000-0000-000000000002'::uuid;
