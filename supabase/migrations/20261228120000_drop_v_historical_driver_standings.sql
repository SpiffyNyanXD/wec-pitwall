-- Drop unused, ungranted reconciliation view v_historical_driver_standings.
-- Standings.tsx reads live 2024/2025 driver standings from v_hypercar_driver_standings
-- (via useHypercarDriverStandings with FIA countback) and v_lmgt3_drivers_standings.
DROP VIEW IF EXISTS public.v_historical_driver_standings;
