-- ============================================================
-- WEC PITWALL — INDEX OPTIMIZATION & SEASON-PARTITIONED STANDINGS VIEWS
-- ============================================================

-- 1. Drop duplicate indexes already backed by UNIQUE constraints:
--    - public.race_results UNIQUE (race_id, car_id) already covers (race_id)
--    - public.races UNIQUE (season_id, round_number) already covers (season_id, round_number)
DROP INDEX IF EXISTS public.race_results_race_id_idx;
DROP INDEX IF EXISTS public.races_season_id_round_number_idx;

-- 2. Create targeted indexes for unindexed foreign keys and active query predicates
CREATE INDEX IF NOT EXISTS idx_drivers_car_id
  ON public.drivers (car_id);

CREATE INDEX IF NOT EXISTS idx_cars_manufacturer_id
  ON public.cars (manufacturer_id);

CREATE INDEX IF NOT EXISTS idx_cars_team_name
  ON public.cars (team_name);

CREATE INDEX IF NOT EXISTS idx_races_season_id_scheduled_date
  ON public.races (season_id, scheduled_date);

CREATE INDEX IF NOT EXISTS idx_races_status_scheduled_date_desc
  ON public.races (status, scheduled_date DESC);

CREATE INDEX IF NOT EXISTS idx_race_results_race_id_finish_position
  ON public.race_results (race_id, finish_position);

CREATE INDEX IF NOT EXISTS idx_seasons_is_active_true
  ON public.seasons (is_active)
  WHERE is_active = true;

-- ============================================================
-- 3. Recreate standings views with season_id projection,
--    GROUP BY season_id, and PARTITION BY season_id for predicate pushdown
-- ============================================================

-- VIEW: Hypercar Drivers Championship
DROP VIEW IF EXISTS public.v_hypercar_drivers_standings;
CREATE VIEW public.v_hypercar_drivers_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  m.name AS manufacturer,
  COALESCE(SUM(rr.points_drivers), 0) AS total_points,
  COUNT(rr.id) AS races_entered,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_drivers), 0) DESC
  ) AS position
FROM public.cars c
JOIN public.manufacturers m ON m.id = c.manufacturer_id
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'Hypercar'
GROUP BY c.season_id, c.id, c.car_number, c.team_name, m.name;

-- VIEW: Hypercar Manufacturers Championship
-- Top 2 cars per manufacturer per race only
DROP VIEW IF EXISTS public.v_hypercar_manufacturers_standings;
CREATE VIEW public.v_hypercar_manufacturers_standings AS
WITH ranked_per_race AS (
  SELECT
    c.season_id,
    rr.race_id,
    m.name AS manufacturer,
    rr.points_manufacturers,
    ROW_NUMBER() OVER (
      PARTITION BY c.season_id, rr.race_id, m.id
      ORDER BY rr.finish_position ASC NULLS LAST
    ) AS car_rank_in_race
  FROM public.race_results rr
  JOIN public.cars c ON c.id = rr.car_id
  JOIN public.manufacturers m ON m.id = c.manufacturer_id
  WHERE c.category = 'Hypercar'
)
SELECT
  season_id,
  manufacturer,
  SUM(CASE WHEN car_rank_in_race <= 2 THEN points_manufacturers ELSE 0 END) AS total_points,
  RANK() OVER (
    PARTITION BY season_id
    ORDER BY SUM(CASE WHEN car_rank_in_race <= 2 THEN points_manufacturers ELSE 0 END) DESC
  ) AS position
FROM ranked_per_race
GROUP BY season_id, manufacturer;

-- VIEW: LMGT3 Teams Championship (primary trophy)
DROP VIEW IF EXISTS public.v_lmgt3_teams_standings;
CREATE VIEW public.v_lmgt3_teams_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  COALESCE(SUM(rr.points_teams), 0) AS total_points,
  COUNT(rr.id) AS races_entered,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_teams), 0) DESC
  ) AS position
FROM public.cars c
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'LMGT3'
GROUP BY c.season_id, c.id, c.car_number, c.team_name;

-- VIEW: LMGT3 Drivers Championship (secondary)
DROP VIEW IF EXISTS public.v_lmgt3_drivers_standings;
CREATE VIEW public.v_lmgt3_drivers_standings AS
SELECT
  c.season_id,
  c.car_number,
  c.team_name,
  COALESCE(SUM(rr.points_drivers), 0) AS total_points,
  RANK() OVER (
    PARTITION BY c.season_id
    ORDER BY COALESCE(SUM(rr.points_drivers), 0) DESC
  ) AS position
FROM public.cars c
LEFT JOIN public.race_results rr ON rr.car_id = c.id
WHERE c.category = 'LMGT3'
GROUP BY c.season_id, c.id, c.car_number, c.team_name;

-- 4. Preserve read permissions on all four recreated views
GRANT SELECT ON public.v_hypercar_drivers_standings TO anon, authenticated;
GRANT SELECT ON public.v_hypercar_manufacturers_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_teams_standings TO anon, authenticated;
GRANT SELECT ON public.v_lmgt3_drivers_standings TO anon, authenticated;
