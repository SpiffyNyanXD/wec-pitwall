
-- Fix Qatar: distance-limited race ~10 hours, NOT 24h
UPDATE public.races
SET duration_hours = 10
WHERE name = '1812 km of Qatar';

-- Add 8h points scale for Bahrain (WEC ~1.5x multiplier)
INSERT INTO public.points_scales (duration_hours, finish_position, points) VALUES
  (8,  1, 38),
  (8,  2, 27),
  (8,  3, 23),
  (8,  4, 18),
  (8,  5, 15),
  (8,  6, 12),
  (8,  7,  9),
  (8,  8,  6),
  (8,  9,  3),
  (8, 10,  2);

-- Add 10h points scale for Qatar (same as 6h standard WEC scale)
INSERT INTO public.points_scales (duration_hours, finish_position, points) VALUES
  (10,  1, 25),
  (10,  2, 18),
  (10,  3, 15),
  (10,  4, 12),
  (10,  5, 10),
  (10,  6,  8),
  (10,  7,  6),
  (10,  8,  4),
  (10,  9,  2),
  (10, 10,  1);
