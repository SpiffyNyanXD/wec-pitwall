
CREATE VIEW public.v_car_season_stats AS
SELECT
  c.season_id,
  c.id AS car_id,
  c.car_number,
  c.team_name,
  c.category,
  m.name AS manufacturer,
  COUNT(CASE WHEN rr.finish_position = 1 AND rr.classified = true THEN 1 END) AS wins,
  COUNT(CASE WHEN rr.finish_position <= 3 AND rr.classified = true THEN 1 END) AS podiums,
  COUNT(CASE WHEN rr.pole_position = true THEN 1 END) AS poles,
  COUNT(CASE WHEN rr.fastest_lap = true THEN 1 END) AS fastest_laps,
  COALESCE(SUM(rr.points_drivers), 0) AS total_points,
  COUNT(rr.id) AS races_entered
FROM public.cars c
JOIN public.manufacturers m ON m.id = c.manufacturer_id
LEFT JOIN public.race_results rr ON rr.car_id = c.id
GROUP BY c.season_id, c.id, c.car_number, c.team_name, c.category, m.name;

GRANT SELECT ON public.v_car_season_stats TO anon, authenticated;
