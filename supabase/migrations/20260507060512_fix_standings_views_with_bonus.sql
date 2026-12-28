
DROP VIEW IF EXISTS public.v_hypercar_drivers_standings;
DROP VIEW IF EXISTS public.v_hypercar_manufacturers_standings;
DROP VIEW IF EXISTS public.v_lmgt3_teams_standings;
DROP VIEW IF EXISTS public.v_lmgt3_drivers_standings;

-- Hypercar Drivers (race pts already include bonus for drivers)
CREATE VIEW public.v_hypercar_drivers_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  m.name AS manufacturer,
  COALESCE(SUM(rr.points_drivers), 0) AS total_points,
  COUNT(rr.id) AS races_entered,
  SUM(CASE WHEN rr.finish_position = 1 THEN 1 ELSE 0 END) AS wins,
  SUM(CASE WHEN rr.finish_position <= 3 AND rr.classified = TRUE THEN 1 ELSE 0 END) AS podiums,
  SUM(CASE WHEN rr.is_pole_position = TRUE THEN 1 ELSE 0 END) AS poles,
  SUM(CASE WHEN rr.is_fastest_lap = TRUE THEN 1 ELSE 0 END) AS fastest_laps,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_drivers), 0) DESC
  ) AS position
FROM public.cars c
JOIN public.manufacturers m ON m.id = c.manufacturer_id
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'Hypercar'
GROUP BY c.season_id, c.id, c.car_number, c.team_name, m.name;

-- Hypercar Manufacturers (uses points_manufacturers which already includes bonus)
CREATE VIEW public.v_hypercar_manufacturers_standings AS
SELECT
  c.season_id,
  m.name AS manufacturer,
  COALESCE(SUM(rr.points_manufacturers), 0) AS total_points,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_manufacturers), 0) DESC
  ) AS position
FROM public.cars c
JOIN public.manufacturers m ON m.id = c.manufacturer_id
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'Hypercar'
GROUP BY c.season_id, m.id, m.name;

-- LMGT3 Teams
CREATE VIEW public.v_lmgt3_teams_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  COALESCE(SUM(rr.points_teams), 0) AS total_points,
  COUNT(rr.id) AS races_entered,
  SUM(CASE WHEN rr.finish_position = 1 THEN 1 ELSE 0 END) AS wins,
  SUM(CASE WHEN rr.finish_position <= 3 AND rr.classified = TRUE THEN 1 ELSE 0 END) AS podiums,
  SUM(CASE WHEN rr.is_pole_position = TRUE THEN 1 ELSE 0 END) AS poles,
  SUM(CASE WHEN rr.is_fastest_lap = TRUE THEN 1 ELSE 0 END) AS fastest_laps,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_teams), 0) DESC
  ) AS position
FROM public.cars c
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'LMGT3'
GROUP BY c.season_id, c.id, c.car_number, c.team_name;

-- LMGT3 Drivers
CREATE VIEW public.v_lmgt3_drivers_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  COALESCE(SUM(rr.points_drivers), 0) AS total_points,
  COUNT(rr.id) AS races_entered,
  SUM(CASE WHEN rr.finish_position = 1 THEN 1 ELSE 0 END) AS wins,
  SUM(CASE WHEN rr.finish_position <= 3 AND rr.classified = TRUE THEN 1 ELSE 0 END) AS podiums,
  SUM(CASE WHEN rr.is_pole_position = TRUE THEN 1 ELSE 0 END) AS poles,
  SUM(CASE WHEN rr.is_fastest_lap = TRUE THEN 1 ELSE 0 END) AS fastest_laps,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_drivers), 0) DESC
  ) AS position
FROM public.cars c
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'LMGT3'
GROUP BY c.season_id, c.id, c.car_number, c.team_name;

GRANT SELECT ON public.v_hypercar_drivers_standings TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_manufacturers_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_teams_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_drivers_standings TO anon, authenticated;
