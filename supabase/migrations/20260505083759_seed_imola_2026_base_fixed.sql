
-- Points scales
INSERT INTO public.points_scales (duration_hours, finish_position, points) VALUES
  (6,  1, 25), (6,  2, 18), (6,  3, 15), (6,  4, 12), (6,  5, 10),
  (6,  6,  8), (6,  7,  6), (6,  8,  4), (6,  9,  2), (6, 10,  1),
  (24,  1, 50), (24,  2, 38), (24,  3, 30), (24,  4, 24), (24,  5, 20),
  (24,  6, 16), (24,  7, 12), (24,  8,  8), (24,  9,  4), (24, 10,  2);

-- Season
INSERT INTO public.seasons (id, year, name, is_active) 
VALUES ('a1b2c3d4-0001-0001-0001-000000000001'::uuid, 2026, '2026 FIA WEC Season', true);

-- Manufacturers
INSERT INTO public.manufacturers (id, name) VALUES
  ('10000001-0000-0000-0000-000000000001'::uuid, 'Toyota'),
  ('10000001-0000-0000-0000-000000000002'::uuid, 'Ferrari'),
  ('10000001-0000-0000-0000-000000000003'::uuid, 'BMW'),
  ('10000001-0000-0000-0000-000000000004'::uuid, 'Alpine'),
  ('10000001-0000-0000-0000-000000000005'::uuid, 'Cadillac'),
  ('10000001-0000-0000-0000-000000000006'::uuid, 'Aston Martin'),
  ('10000001-0000-0000-0000-000000000007'::uuid, 'Peugeot'),
  ('10000001-0000-0000-0000-000000000008'::uuid, 'Genesis'),
  ('10000001-0000-0000-0000-000000000009'::uuid, 'Porsche'),
  ('10000001-0000-0000-0000-000000000010'::uuid, 'Lamborghini'),
  ('10000001-0000-0000-0000-000000000011'::uuid, 'McLaren'),
  ('10000001-0000-0000-0000-000000000012'::uuid, 'Lexus'),
  ('10000001-0000-0000-0000-000000000013'::uuid, 'Mercedes');

-- Races
INSERT INTO public.races (id, season_id, round_number, name, circuit, country_code, scheduled_date, duration_hours, status) VALUES
  ('20000001-0000-0000-0000-000000000001'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 1, '1812 km of Qatar', 'Lusail International Circuit', 'QA', '2026-03-28', 24, 'completed'),
  ('20000001-0000-0000-0000-000000000002'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 2, '6 Hours of Imola', 'Autodromo Enzo e Dino Ferrari', 'IT', '2026-04-19', 6, 'completed'),
  ('20000001-0000-0000-0000-000000000003'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 3, '6 Hours of Spa', 'Circuit de Spa-Francorchamps', 'BE', '2026-05-10', 6, 'scheduled'),
  ('20000001-0000-0000-0000-000000000004'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 4, '24 Hours of Le Mans', 'Circuit de la Sarthe', 'FR', '2026-06-13', 24, 'scheduled'),
  ('20000001-0000-0000-0000-000000000005'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 5, '6 Hours of São Paulo', 'Interlagos', 'BR', '2026-07-12', 6, 'scheduled'),
  ('20000001-0000-0000-0000-000000000006'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 6, '6 Hours of Fuji', 'Fuji Speedway', 'JP', '2026-09-13', 6, 'scheduled'),
  ('20000001-0000-0000-0000-000000000007'::uuid, 'a1b2c3d4-0001-0001-0001-000000000001'::uuid, 7, '8 Hours of Bahrain', 'Bahrain International Circuit', 'BH', '2026-11-07', 8, 'scheduled');
