
-- Add bonus tracking columns to race_results
ALTER TABLE public.race_results
  ADD COLUMN IF NOT EXISTS is_pole_position BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_fastest_lap BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS bonus_points_drivers NUMERIC(6,2) NOT NULL DEFAULT 0,
  ADD COLUMN IF NOT EXISTS bonus_points_manufacturers NUMERIC(6,2) NOT NULL DEFAULT 0;
