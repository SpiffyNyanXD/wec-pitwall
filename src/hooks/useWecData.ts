import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useSeasonOptional } from '@/contexts/SeasonContext';
import {
  readStoredSeasonYear,
  selectActiveSeason,
  sortActiveSeasonsNewestFirst,
} from '@/lib/activeSeasons';
import type { SeasonStats } from '@/types/wec';
import {
  mergeSplitHypercarDrivers,
  rankHypercarDriversByCountback,
  type HypercarDriverStandingRow,
} from '@/utils/driverStandings';
import {
  formatWinnerLabel,
  type RaceCategory,
  type RaceResultStatus,
} from '@/lib/raceUtils';

interface RawRaceResultRow {
  id: string;
  race_id: string;
  car_id: string;
  finish_position: number | null;
  classified: boolean;
  status: RaceResultStatus;
  laps_completed: number | null;
  total_time: string | null;
  gap: string | null;
  is_pole_position: boolean;
  pole_time: string | null;
  is_fastest_lap: boolean;
  fastest_lap_time: string | null;
  source_document: string | null;
  source_url: string | null;
  points_drivers: string | number;
  points_teams: string | number;
  points_manufacturers: string | number;
  created_at: string;
  cars: {
    car_number: string;
    team_name: string;
    category: RaceCategory;
    color: string | null;
    country: string | null;
    manufacturers: {
      name: string;
    };
  };
}


// Module-level map to track season year by season ID
const seasonYearMap: Record<string, number> = {};

// Winner map with explicit key and value types
export type WinnerMap = Record<string, { winner: string | null; winningTeam: string | null }>;
export const winnerMap: WinnerMap = {};

// Season statistics overrides constant when DB entries are incomplete
// 2026: 20 teams (9 Hypercar entries + 11 LMGT3 teams) over eight rounds totalling 66 race hours
// (seven six-hour races plus the 24 Hours of Le Mans). The table row count is 35 cars, not teams.
export const SEASON_STAT_OVERRIDES: Record<string, Partial<SeasonStats>> = {
  'a1b2c3d4-0001-0001-0001-000000000001': { totalTeams: 20, seasonHours: 66 },
  '2026': { totalTeams: 20, seasonHours: 66 },
};

export function getStaleTimeForSeason(seasonId: string | null, defaultStaleTime: number): number {
  if (!seasonId) return defaultStaleTime;
  const year = seasonYearMap[seasonId];
  if (year === 2024 || year === 2025) {
    return Infinity;
  }
  return defaultStaleTime;
}

// Active season ID hook — safely handles zero, one, or multiple active seasons (no .single()).
export function useActiveSeasonId() {
  const ctx = useSeasonOptional();
  const [fallbackSeasons, setFallbackSeasons] = useState<{ id: string; year: number }[]>([]);
  const [fallbackLoading, setFallbackLoading] = useState(!ctx);

  useEffect(() => {
    if (ctx) return;
    let cancelled = false;
    supabase
      .from('seasons')
      .select('id, year')
      .eq('is_active', true)
      .order('year', { ascending: false })
      .then(({ data }) => {
        if (cancelled) return;
        const rows = sortActiveSeasonsNewestFirst(
          (data ?? []).filter(
            (row): row is { id: string; year: number } =>
              typeof row?.id === 'string' && typeof row?.year === 'number',
          ),
        );
        rows.forEach((row) => {
          seasonYearMap[row.id] = row.year;
        });
        setFallbackSeasons(rows);
        setFallbackLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [ctx]);

  useEffect(() => {
    if (!ctx) return;
    ctx.activeSeasons.forEach((row) => {
      seasonYearMap[row.id] = row.year;
    });
  }, [ctx]);

  if (ctx) {
    return {
      seasonId: ctx.activeSeasonId,
      year: ctx.activeSeasonYear,
      activeSeasons: ctx.activeSeasons,
      loading: ctx.activeSeasonsLoading,
      error: ctx.activeSeasonsError,
    };
  }

  const chosen = selectActiveSeason(fallbackSeasons, readStoredSeasonYear());
  return {
    seasonId: chosen?.id ?? null,
    year: chosen?.year ?? null,
    activeSeasons: fallbackSeasons,
    loading: fallbackLoading,
    error: null,
  };
}

// Season by year hook
export function useSeasonByYear(year: number | null) {
  const { data, isLoading, error } = useQuery({
    queryKey: ['season-by-year', year],
    queryFn: async () => {
      const { data, error } = await supabase.from('seasons').select('id').eq('year', year!).maybeSingle();
      if (error) throw error;
      if (data) seasonYearMap[data.id] = year!;
      return data?.id ?? null;
    },
    enabled: year !== null,
  });
  return { seasonId: data ?? null, loading: isLoading, error: error?.message ?? null };
}

// Races hook
export function useRaces(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['races', seasonId],
    queryFn: async () => {
      const { data: racesData, error: racesError } = await supabase
        .from('races')
        .select('*')
        .eq('season_id', seasonId!)
        .order('scheduled_date');
      if (racesError) throw racesError;

      const races = racesData ?? [];

      // Races that run past midnight carry an end date so the page can show a
      // two-day range. The table stores no end date, so derive it from the
      // start date and the published duration.
      const endDateFor = (race: typeof races[number]) => {
        const start = race.scheduled_date;
        const days = Math.floor((race.duration_hours ?? 0) / 24);
        if (!start || days < 1) return undefined;
        const end = new Date(`${start}T00:00:00Z`);
        end.setUTCDate(end.getUTCDate() + days);
        return end.toISOString().slice(0, 10);
      };

      const normalize = (race: typeof races[number]) => ({
        ...race,
        round: race.round_number ?? null,
        flag: race.country_code ? getFlagEmoji(race.country_code) : '🏁',
        date: race.scheduled_date,
        duration: race.duration_hours ? `${race.duration_hours} Hours` : undefined,
        endDate: race.end_date ?? undefined,
      });

      // Fetch winners for completed races
      const completedRaceIds = races.filter(r => r.status === 'completed').map(r => r.id);
      if (completedRaceIds.length > 0) {
        const { data: resultsData, error: resultsError } = await supabase
          .from('race_results')
          .select(`
            race_id,
            finish_position,
            cars!race_results_car_id_fkey!inner (
              car_number,
              team_name,
              category,
              manufacturers!inner(name)
            )
          `)
          .in('race_id', completedRaceIds)
          .eq('classified', true)
          .eq('finish_position', 1)
          .eq('cars.category', 'Hypercar');

        if (!resultsError && resultsData) {
          const winnerMap = new Map();
          for (const result of resultsData) {
            const car = result.cars as Record<string, unknown>;
            const mfrName = car?.manufacturers ? String((car.manufacturers as Record<string, unknown>).name ?? '') : '';
            const winnerName = formatWinnerLabel(mfrName, car?.car_number as string | undefined);
            winnerMap.set(result.race_id, {
              winner: winnerName,
              winningTeam: car?.team_name
            });
          }

          return races.map(race => {
            const winnerInfo = winnerMap.get(race.id);
            return winnerInfo ? { ...normalize(race), ...winnerInfo } : normalize(race);
          });
        }
      }

      return races.map(normalize);
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 48),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Full entry list for a season: every car with its team, manufacturer and the
// drivers as published. No standings and no points, so it works before the
// season starts, which is what 2027 needs.
export function useSeasonEntryList(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['entry-list', seasonId],
    queryFn: async () => {
      const { data: carsData, error: carsError } = await supabase
        .from('cars')
        .select('id, car_number, team_name, category, model, country, manufacturers(name)')
        .eq('season_id', seasonId!)
        .order('car_number');
      if (carsError) throw carsError;

      const cars = carsData ?? [];
      if (cars.length === 0) return [];

      const { data: driversData, error: driversError } = await supabase
        .from('drivers')
        .select('car_id, full_name')
        .in('car_id', cars.map(c => c.id));
      if (driversError) throw driversError;

      const crews = new Map<string, string[]>();
      for (const d of driversData ?? []) {
        const list = crews.get(d.car_id) ?? [];
        list.push(d.full_name);
        crews.set(d.car_id, list);
      }

      return cars.map(car => {
        const manufacturer = (car.manufacturers as Record<string, unknown> | null)?.name;
        return {
          id: car.id,
          carNumber: car.car_number,
          name: car.team_name,
          manufacturer: (manufacturer as string) ?? '',
          model: car.model ?? '',
          country: car.country ?? '',
          class: car.category === 'Hypercar' ? 'HYPERCAR' : 'LMGT3',
          drivers: crews.get(car.id) ?? [],
        };
      });
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Hypercar Drivers standings hook
export function useHypercarDriversStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['hypercar-drivers', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_hypercar_drivers_standings')
        .select('*')
        .eq('season_id', seasonId!)
        .order('position');
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, total_points: Number(r.total_points) }));
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Hypercar driver-level standings (one row per driver, ranked by FIA countback)
export function useHypercarDriverStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery<HypercarDriverStandingRow[]>({
    queryKey: ['hypercar-driver-standings', seasonId],
    queryFn: async () => {
      const [standingsRes, racesRes] = await Promise.all([
        supabase
          .from('v_hypercar_driver_standings')
          .select('*')
          .eq('season_id', seasonId!)
          .order('position'),
        supabase
          .from('races')
          .select('id')
          .eq('season_id', seasonId!),
      ]);
      if (standingsRes.error) throw standingsRes.error;
      if (racesRes.error) throw racesRes.error;

      const baseRows: HypercarDriverStandingRow[] = (standingsRes.data ?? []).map((r) => ({
        season_id: r.season_id,
        driver_id: r.driver_id,
        driver_name: r.driver_name,
        car_number: r.car_number,
        team_name: r.team_name,
        manufacturer: r.manufacturer,
        total_points: Number(r.total_points ?? 0),
        rounds_scored: r.rounds_scored,
        position: Number(r.position ?? 0),
      }));

      const raceIds = (racesRes.data ?? []).map((r) => r.id);
      const driverIds = baseRows.map((r) => r.driver_id).filter((id): id is string => !!id);
      if (raceIds.length === 0 || driverIds.length === 0) {
        return mergeSplitHypercarDrivers(baseRows, [], new Map()).rows;
      }

      const [roundPointsRes, raceResultsRes, driversRes] = await Promise.all([
        supabase
          .from('driver_round_points')
          .select('driver_id, race_id, car_id')
          .in('race_id', raceIds)
          .in('driver_id', driverIds),
        supabase
          .from('race_results')
          .select('race_id, car_id, finish_position')
          .in('race_id', raceIds),
        supabase
          .from('drivers')
          .select('id, car_id')
          .in('id', driverIds),
      ]);
      if (roundPointsRes.error) throw roundPointsRes.error;
      if (raceResultsRes.error) throw raceResultsRes.error;
      if (driversRes.error) throw driversRes.error;

      const defaultCarMap = new Map<string, string>();
      for (const d of driversRes.data ?? []) {
        defaultCarMap.set(d.id, d.car_id);
      }

      const merged = mergeSplitHypercarDrivers(
        baseRows,
        roundPointsRes.data ?? [],
        defaultCarMap,
      );

      return rankHypercarDriversByCountback(
        merged.rows,
        merged.roundEntries,
        raceResultsRes.data ?? [],
        defaultCarMap,
      );
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Hypercar Manufacturers standings hook
export function useHypercarManufacturersStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['manufacturers', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_hypercar_manufacturers_standings')
        .select('*')
        .eq('season_id', seasonId!)
        .order('position');
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, total_points: Number(r.total_points) }));
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

export interface HypercarTeamCupStandingRow {
  season_id: string;
  car_number: string;
  team_name: string;
  manufacturer: string;
  color: string;
  total_points: number;
  position: number;
  source_document: string;
  source_url: string;
}

// Official FIA Endurance Trophy / World Cup for Hypercar Teams (from championship_positions)
export function useHypercarTeamCupStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery<HypercarTeamCupStandingRow[]>({
    queryKey: ['hypercar-team-cup', seasonId],
    queryFn: async () => {
      const [positionsRes, carsRes] = await Promise.all([
        supabase
          .from('championship_positions')
          .select('season_id, subject_key, position, points, source_document, source_url')
          .eq('season_id', seasonId!)
          .eq('category', 'Hypercar')
          .eq('subject', 'team')
          .order('position'),
        supabase
          .from('cars')
          .select('car_number, team_name, color, manufacturers(name)')
          .eq('season_id', seasonId!)
          .eq('category', 'Hypercar'),
      ]);
      if (positionsRes.error) throw positionsRes.error;
      if (carsRes.error) throw carsRes.error;

      const carByNumber = new Map<string, { teamName: string; manufacturer: string; color: string }>();
      for (const car of carsRes.data ?? []) {
        const mfr = car.manufacturers as { name?: string } | null;
        carByNumber.set(car.car_number, {
          teamName: car.team_name,
          manufacturer: mfr?.name ?? '',
          color: car.color ?? '#E8002D',
        });
      }

      return (positionsRes.data ?? []).map((row) => {
        const car = carByNumber.get(row.subject_key);
        return {
          season_id: row.season_id,
          car_number: row.subject_key,
          team_name: car?.teamName ?? `Car #${row.subject_key}`,
          manufacturer: car?.manufacturer ?? '',
          color: car?.color ?? '#E8002D',
          total_points: Number(row.points),
          position: Number(row.position),
          source_document: row.source_document,
          source_url: row.source_url,
        };
      });
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// LMGT3 Teams standings hook
export function useLmgt3TeamsStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['lmgt3-teams', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_lmgt3_teams_standings')
        .select('*')
        .eq('season_id', seasonId!)
        .order('position');
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, total_points: Number(r.total_points) }));
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// LMGT3 Drivers standings hook
export function useLmgt3DriversStandings(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['lmgt3-drivers', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_lmgt3_drivers_standings')
        .select('*')
        .eq('season_id', seasonId!)
        .order('position');
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, total_points: Number(r.total_points) }));
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

export interface RaceResultRow {
  id: string;
  race_id: string;
  car_id: string;
  finish_position: number | null;
  classified: boolean;
  status: RaceResultStatus;
  laps_completed: number | null;
  total_time: string | null;
  gap: string | null;
  is_pole_position: boolean;
  pole_time: string | null;
  is_fastest_lap: boolean;
  fastest_lap_time: string | null;
  source_document: string | null;
  source_url: string | null;
  points_drivers: number;
  points_teams: number;
  points_manufacturers: number;
  car_number: string;
  team_name: string;
  category: RaceCategory;
  manufacturer: string;
  color: string | null;
  country: string | null;
}

// Race results hook (for a specific race)
export function useRaceResults(raceId: string | null) {
  const { data = [], isLoading, error, refetch } = useQuery<RaceResultRow[]>({
    queryKey: ['race-results', raceId],
    queryFn: async () => {
      if (!supabase) return [];
      const { data, error } = await supabase
        .from('race_results')
        .select(
          `id, race_id, car_id, finish_position, classified, status, laps_completed, total_time, gap, is_pole_position, pole_time, is_fastest_lap, fastest_lap_time, source_document, source_url, points_drivers, points_teams, points_manufacturers, created_at, cars!race_results_car_id_fkey(car_number, team_name, category, color, country, manufacturers!inner(name))`,
        )
        .eq('race_id', raceId!)
        .order('finish_position', { ascending: true, nullsFirst: false });
      if (error) throw error;

      const typed = (data ?? []) as unknown as RawRaceResultRow[];
      return typed.map((r) => ({
        id: r.id,
        race_id: r.race_id,
        car_id: r.car_id,
        finish_position: r.finish_position,
        classified: r.classified,
        status: r.status,
        laps_completed: r.laps_completed,
        total_time: r.total_time,
        gap: r.gap,
        is_pole_position: r.is_pole_position,
        pole_time: r.pole_time,
        is_fastest_lap: r.is_fastest_lap,
        fastest_lap_time: r.fastest_lap_time,
        source_document: r.source_document,
        source_url: r.source_url,
        points_drivers: Number(r.points_drivers),
        points_teams: Number(r.points_teams),
        points_manufacturers: Number(r.points_manufacturers),
        car_number: r.cars.car_number,
        team_name: r.cars.team_name,
        category: r.cars.category,
        manufacturer: r.cars.manufacturers.name,
        color: r.cars.color,
        country: r.cars.country,
      }));
    },
    enabled: !!raceId && !!supabase,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
  });
  return { data, loading: isLoading, error: error?.message ?? null, refetch };
}

// Per-race driver lineups keyed by car_id, ordered as published in driver_lineups
export function useRaceLineups(raceId: string | null) {
  const { data = {}, isLoading, error } = useQuery<Record<string, string[]>>({
    queryKey: ['race-lineups', raceId],
    queryFn: async () => {
      if (!supabase) return {};
      const { data, error } = await supabase
        .from('driver_lineups')
        .select('car_id, lineup_order, drivers(full_name)')
        .eq('race_id', raceId!)
        .order('lineup_order', { ascending: true });
      if (error) throw error;

      const byCar: Record<string, string[]> = {};
      for (const row of data ?? []) {
        const driver = row.drivers as { full_name?: string } | null;
        if (!row.car_id || !driver?.full_name) continue;
        if (!byCar[row.car_id]) byCar[row.car_id] = [];
        byCar[row.car_id].push(driver.full_name);
      }
      return byCar;
    },
    enabled: !!raceId && !!supabase,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Total number of registered cars for a season (used to verify classification completeness)
export function useSeasonCarCount(seasonId: string | null) {
  const { data = 0 } = useQuery<number>({
    queryKey: ['season-car-count', seasonId],
    queryFn: async () => {
      if (!supabase) return 0;
      const { count, error } = await supabase
        .from('cars')
        .select('id', { count: 'exact', head: true })
        .eq('season_id', seasonId!);
      if (error) throw error;
      return count ?? 0;
    },
    enabled: !!seasonId && !!supabase,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 6),
  });
  return data;
}

// Season stats hook
export function useSeasonStats(seasonId: string | null) {
  const { data = null, isLoading } = useQuery({
    queryKey: ['season-stats', seasonId],
    queryFn: async () => {
      const [racesRes, carsRes, mfrsRes] = await Promise.all([
        supabase.from('races').select('id, duration_hours', { count: 'exact' }).eq('season_id', seasonId!),
        supabase.from('cars').select('id', { count: 'exact' }).eq('season_id', seasonId!),
        supabase.from('cars').select('manufacturer_id').eq('season_id', seasonId!),
      ]);
      const calculatedHours = (racesRes.data ?? []).reduce((sum, r) => sum + (r.duration_hours ?? 0), 0);
      const uniqueMfrs = new Set((mfrsRes.data ?? []).map(c => c.manufacturer_id)).size;

      const year = seasonId ? seasonYearMap[seasonId] : null;
      const override = (seasonId ? SEASON_STAT_OVERRIDES[seasonId] : null) || (year ? SEASON_STAT_OVERRIDES[String(year)] : null) || {};

      return {
        totalRaces: racesRes.count ?? override.totalRaces ?? 0,
        totalTeams: override.totalTeams ?? carsRes.count ?? 0,
        totalManufacturers: uniqueMfrs || override.totalManufacturers || 0,
        seasonHours: calculatedHours || override.seasonHours || 0,
      };
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 48),
  });
  return { data, loading: isLoading };
}

// Helper to abbreviate driver names: "Sébastien Buemi" -> "S. Buemi"
function abbreviateName(fullName: string) {
  if (!fullName) return '';
  const parts = fullName.trim().split(' ');
  if (parts.length === 1) return parts[0];
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
}

// Season drivers hook - fetches drivers, joins cars, groups by car_number and returns abbreviated names
export function useSeasonDrivers(seasonId: string | null) {
  const { data = {}, isLoading, error } = useQuery({
    queryKey: ['drivers', seasonId],
    queryFn: async () => {
      const { data: rows, error: err } = await supabase
        .from('drivers')
        .select('full_name, cars!inner(season_id, car_number, team_name)')
        .eq('cars.season_id', seasonId!);
      if (err) throw err;

      const map: Record<string, string[]> = {};
      (rows ?? []).forEach((r) => {
        const num = r?.cars?.car_number;
        if (!num) return;
        if (!map[num]) map[num] = [];
        if (r?.full_name) {
          map[num].push(abbreviateName(r.full_name));
        }
      });

      const result: Record<string, string> = {};
      for (const num in map) {
        result[num] = map[num].join(' / ');
      }
      return result;
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 6),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
  });

  return { data, loading: isLoading, error: error?.message ?? null };
}

// Last race hook
export function useLastRace() {
  const { data = null, isLoading, error } = useQuery({
    queryKey: ['last-race'],
    queryFn: async () => {
      // Find the most recent completed race
      const { data: raceData, error: raceError } = await supabase
        .from('races')
        .select('*')
        .eq('status', 'completed')
        .order('scheduled_date', { ascending: false })
        .limit(1)
        .single();

      if (raceError && raceError.code !== 'PGRST116') throw raceError;
      if (!raceData) return null;

      // Find the winner (first position) for this race
      const { data: resultData, error: resultError } = await supabase
        .from('race_results')
        .select(`
          finish_position,
          cars!race_results_car_id_fkey!inner (
            car_number,
            team_name,
            category,
            manufacturers!inner(name)
          )
        `)
        .eq('race_id', raceData.id)
        .eq('cars.category', 'Hypercar')
        .order('finish_position', { ascending: true })
        .limit(1)
        .single();

      if (resultError) {
        if (resultError.code !== 'PGRST116') {
          console.error('Winner query failed:', resultError.message);
        }
      }

      const winnerCar = resultData?.cars as Record<string, unknown> | null;
      const mfrName = winnerCar?.manufacturers ? (winnerCar.manufacturers as Record<string, unknown>).name : '';
      const winnerName = winnerCar?.car_number ? `${mfrName} #${winnerCar.car_number}`.trim() : null;
      const winningTeam = winnerCar?.team_name as string | null;

      return {
        id: raceData.id,
        name: raceData.name,
        date: raceData.scheduled_date,
        flag: raceData.country_code ? getFlagEmoji(raceData.country_code) : '🏁',
        winner: winnerName,
        winningTeam: winningTeam,
      };
    },
    staleTime: 5 * 60 * 1000,
  });

  return { data, loading: isLoading, error: error?.message ?? null };
}

export interface SeasonCarRow {
  id: string;
  carNumber: string;
  teamName: string;
  category: string;
  manufacturer: string;
  color: string | null;
  country: string | null;
  model: string | null;
  driverCount: number;
  drivers: string[];
}

export function useSeasonCars(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['season-cars', seasonId],
    queryFn: async (): Promise<SeasonCarRow[]> => {
      const { data: rows, error: err } = await supabase
        .from('cars')
        .select('id, car_number, team_name, category, color, country, model, manufacturers(name), drivers(id, full_name)')
        .eq('season_id', seasonId!)
        .order('category')
        .order('car_number');
      if (err) throw err;

      return (rows ?? []).map((row) => {
        const mfr = row.manufacturers as { name?: string } | null;
        const drv = row.drivers as Array<{ id: string; full_name?: string }> | null;
        const driverNames = (drv ?? [])
          .map((d) => d.full_name)
          .filter((name): name is string => Boolean(name));
        return {
          id: row.id,
          carNumber: row.car_number,
          teamName: row.team_name,
          category: (row.category ?? '').toUpperCase(),
          manufacturer: mfr?.name ?? '',
          color: row.color ?? null,
          country: row.country ?? null,
          model: row.model ?? null,
          driverCount: drv?.length ?? 0,
          drivers: driverNames,
        };
      });
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 6),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
  });

  return { data, loading: isLoading, error: error?.message ?? null };
}

function getFlagEmoji(countryCode: string) {
  if (!countryCode) return '🏁';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char =>  127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
