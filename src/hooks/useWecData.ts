import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { SeasonStats } from '@/types/wec';

interface EmbeddedRaceWinnerRow {
  finish_position: number | null;
  cars: {
    car_number: string;
    team_name: string;
    category: 'Hypercar' | 'LMGT3' | string;
    manufacturers: {
      name: string;
    } | null;
  } | null;
}

interface RawRaceWithResultsRow {
  id: string;
  season_id: string;
  round_number?: number;
  round?: number | null;
  season?: number;
  name: string;
  circuit: string;
  country_code?: string;
  scheduled_date: string;
  date?: string;
  endDate?: string;
  duration_hours?: number;
  duration?: string;
  status: string;
  created_at?: string;
  sessions?: Array<{ type: string; date: string; startTime: string; endTime: string }>;
  race_results?: EmbeddedRaceWinnerRow[] | null;
}

interface NormalizedRace extends Omit<RawRaceWithResultsRow, 'race_results'> {
  flag: string;
  date: string;
  duration?: string;
  winner?: string | null;
  winningTeam?: string | null;
}

const RACE_WITH_WINNER_SELECT = `
  *,
  race_results (
    finish_position,
    cars!inner (
      car_number,
      team_name,
      category,
      manufacturers!inner (
        name
      )
    )
  )
`;

function extractWinnerInfo(
  raceResults?: EmbeddedRaceWinnerRow[] | null
): { winner: string | null; winningTeam: string | null } | null {
  if (!Array.isArray(raceResults) || raceResults.length === 0) return null;
  const winnerRow = raceResults.find(
    (r) => r.finish_position === 1 && r.cars?.category === 'Hypercar'
  );
  const car = winnerRow?.cars;
  if (!car) return null;
  const mfrName = car.manufacturers?.name ?? '';
  const winnerName = car.car_number ? `${mfrName} #${car.car_number}`.trim() : null;
  return {
    winner: winnerName,
    winningTeam: car.team_name ?? null,
  };
}

interface RawRaceResultRow {
  id: string;
  race_id: string;
  car_id: string;
  finish_position: number | null;
  classified: boolean;
  status: 'finished' | 'dnf' | 'dsq' | 'dns';
  laps_completed: number | null;
  points_drivers: string | number;
  points_teams: string | number;
  points_manufacturers: string | number;
  created_at: string;
  cars: {
    car_number: string;
    team_name: string;
    category: 'Hypercar' | 'LMGT3';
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
export const SEASON_STAT_OVERRIDES: Record<string, Partial<SeasonStats>> = {
  'a1b2c3d4-0001-0001-0001-000000000001': { totalTeams: 35, seasonHours: 66 },
  '2026': { totalTeams: 35, seasonHours: 66 },
};

export function getStaleTimeForSeason(seasonId: string | null, defaultStaleTime: number): number {
  if (!seasonId) return defaultStaleTime;
  const year = seasonYearMap[seasonId];
  if (year === 2024 || year === 2025) {
    return Infinity;
  }
  return defaultStaleTime;
}

// Active season ID hook
export function useActiveSeasonId() {
  const { data = null, isLoading } = useQuery({
    queryKey: ['active-season'],
    queryFn: async () => {
      if (!supabase) return null;
      const { data: seasonData, error } = await supabase
        .from('seasons')
        .select('id, year')
        .eq('is_active', true)
        .single();
      if (error && error.code !== 'PGRST116') throw error;
      if (seasonData) {
        seasonYearMap[seasonData.id] = seasonData.year;
        return seasonData.id as string;
      }
      return null;
    },
    enabled: !!supabase,
    staleTime: 1000 * 60 * 60 * 24,
    gcTime: 1000 * 60 * 60 * 48,
  });
  return { seasonId: data, loading: isLoading };
}

// Season by year hook
export function useSeasonByYear(year: number | null) {
  const isHistorical = year === 2024 || year === 2025;
  const { data = null, isLoading } = useQuery({
    queryKey: ['season-by-year', year],
    queryFn: async () => {
      if (!supabase) return null;
      const { data: seasonData, error } = await supabase
        .from('seasons')
        .select('id')
        .eq('year', year!)
        .maybeSingle();
      if (error) throw error;
      if (seasonData) {
        seasonYearMap[seasonData.id] = year!;
        return seasonData.id as string;
      }
      return null;
    },
    enabled: !!supabase && !!year,
    staleTime: isHistorical ? Infinity : 1000 * 60 * 60 * 24,
    gcTime: isHistorical ? Infinity : 1000 * 60 * 60 * 48,
  });
  return { seasonId: data, loading: isLoading };
}

// Races hook
export function useRaces(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery<NormalizedRace[]>({
    queryKey: ['races', seasonId],
    queryFn: async () => {
      if (!supabase) return [];
      const { data: racesData, error: racesError } = await supabase
        .from('races')
        .select(RACE_WITH_WINNER_SELECT)
        .eq('season_id', seasonId!)
        .eq('race_results.finish_position', 1)
        .eq('race_results.cars.category', 'Hypercar')
        .order('scheduled_date');
      if (racesError) throw racesError;

      const races = (racesData ?? []) as unknown as RawRaceWithResultsRow[];

      return races.map((race): NormalizedRace => {
        const { race_results, ...raceFields } = race;
        const base: NormalizedRace = {
          ...raceFields,
          flag: raceFields.country_code ? getFlagEmoji(raceFields.country_code) : '🏁',
          date: raceFields.scheduled_date || raceFields.date || '',
          duration: raceFields.duration || (raceFields.duration_hours ? `${raceFields.duration_hours} Hours` : undefined),
        };

        if (raceFields.status === 'completed') {
          const winnerInfo = extractWinnerInfo(race_results);
          if (winnerInfo) {
            return { ...base, ...winnerInfo };
          }
        }

        return base;
      });
    },
    enabled: !!supabase && !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 48),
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
      return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, total_points: Number(r.total_points) }));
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
      return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, total_points: Number(r.total_points) }));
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
      return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, total_points: Number(r.total_points) }));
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
      return (data ?? []).map((r: Record<string, unknown>) => ({ ...r, total_points: Number(r.total_points) }));
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Race results hook (for a specific race)
export function useRaceResults(raceId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['race-results', raceId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('race_results')
        .select(`*, cars!inner(car_number, team_name, category, manufacturers!inner(name))`)
        .eq('race_id', raceId!)
        .order('finish_position', { ascending: true, nullsFirst: false });
      if (error) throw error;

      const typed = (data ?? []) as unknown as RawRaceResultRow[];
      return typed.map(r => ({
        id: r.id,
        race_id: r.race_id,
        car_id: r.car_id,
        finish_position: r.finish_position,
        classified: r.classified,
        status: r.status,
        points_drivers: Number(r.points_drivers),
        points_teams: Number(r.points_teams),
        points_manufacturers: Number(r.points_manufacturers),
        car_number: r.cars.car_number,
        team_name: r.cars.team_name,
        category: r.cars.category,
        manufacturer: r.cars.manufacturers.name,
      }));
    },
    enabled: !!raceId,
    staleTime: 1000 * 60 * 10,
    gcTime: 1000 * 60 * 60,
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Season stats hook
export function useSeasonStats(seasonId: string | null) {
  const { data: races, loading: racesLoading } = useRaces(seasonId);
  const { data: carsStats, isLoading: carsLoading } = useQuery({
    queryKey: ['season-cars-stats', seasonId],
    queryFn: async () => {
      if (!supabase) return { totalTeams: null as number | null, totalManufacturers: 0 };
      const { data, count, error } = await supabase
        .from('cars')
        .select('id, manufacturer_id', { count: 'exact' })
        .eq('season_id', seasonId!);
      if (error) throw error;

      const rows = (data ?? []) as Array<{ id: string; manufacturer_id: string | null }>;
      const uniqueMfrs = new Set(rows.map((c) => c.manufacturer_id).filter(Boolean)).size;
      const totalTeams =
        count !== null && count !== undefined
          ? count
          : rows.length > 0
            ? rows.length
            : null;

      return {
        totalTeams,
        totalManufacturers: uniqueMfrs,
      };
    },
    enabled: !!supabase && !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 24),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60 * 48),
  });

  const data = useMemo<SeasonStats | null>(() => {
    if (!seasonId || !carsStats || racesLoading) return null;
    const calculatedHours = races.reduce((sum, r) => sum + (r.duration_hours ?? 0), 0);
    const year = seasonYearMap[seasonId];
    const override =
      SEASON_STAT_OVERRIDES[seasonId] ||
      (year ? SEASON_STAT_OVERRIDES[String(year)] : null) ||
      {};

    return {
      totalRaces: races.length || override.totalRaces || 0,
      totalTeams: carsStats.totalTeams ?? override.totalTeams ?? 0,
      totalManufacturers: carsStats.totalManufacturers || override.totalManufacturers || 0,
      seasonHours: calculatedHours || override.seasonHours || 0,
    };
  }, [seasonId, carsStats, races, racesLoading]);

  return { data, loading: racesLoading || carsLoading };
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
      (rows as Record<string, unknown>[] ?? []).forEach((r) => {
        const num = (r?.cars as Record<string, unknown>)?.car_number;
        if (!num) return;
        if (!map[num]) map[num] = [];
        if (r?.full_name) {
          map[num].push(abbreviateName(r.full_name as string));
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

// Car season stats hook - fetches from v_car_season_stats
export function useCarSeasonStats(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['car-season-stats', seasonId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_car_season_stats')
        .select('*')
        .eq('season_id', seasonId!);
      if (error) throw error;
      return data ?? [];
    },
    enabled: !!seasonId,
    staleTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 10),
    gcTime: getStaleTimeForSeason(seasonId, 1000 * 60 * 60),
  });
  return { data, loading: isLoading, error: error?.message ?? null };
}

// Last race hook
export function useLastRace() {
  const { seasonId, loading: seasonLoading } = useActiveSeasonId();
  const { data: activeSeasonRaces, loading: racesLoading, error: racesError } = useRaces(seasonId);

  const activeCompletedRace = useMemo(() => {
    const completed = activeSeasonRaces.filter((r) => r.status === 'completed');
    if (completed.length === 0) return null;

    const latest = completed.reduce((acc, race) => {
      const accDate = acc.scheduled_date || acc.date || '';
      const raceDate = race.scheduled_date || race.date || '';
      return raceDate >= accDate ? race : acc;
    });

    return {
      id: latest.id,
      name: latest.name,
      date: latest.scheduled_date || latest.date,
      flag: latest.flag || (latest.country_code ? getFlagEmoji(latest.country_code) : '🏁'),
      winner: latest.winner ?? null,
      winningTeam: latest.winningTeam ?? null,
    };
  }, [activeSeasonRaces]);

  const activeSeasonResolved = !seasonLoading && (!seasonId || (!racesLoading && !racesError));
  const needsFallback = !!supabase && activeSeasonResolved && !activeCompletedRace;

  const {
    data: fallbackRace = null,
    isLoading: fallbackLoading,
    error: fallbackError,
  } = useQuery({
    queryKey: ['last-race', 'fallback'],
    queryFn: async () => {
      if (!supabase) return null;
      const { data: raceData, error: raceError } = await supabase
        .from('races')
        .select(RACE_WITH_WINNER_SELECT)
        .eq('status', 'completed')
        .eq('race_results.finish_position', 1)
        .eq('race_results.cars.category', 'Hypercar')
        .order('scheduled_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (raceError && raceError.code !== 'PGRST116') throw raceError;
      if (!raceData) return null;

      const typedRace = raceData as unknown as RawRaceWithResultsRow;
      const winnerInfo = extractWinnerInfo(typedRace.race_results);

      return {
        id: typedRace.id,
        name: typedRace.name,
        date: typedRace.scheduled_date,
        flag: typedRace.country_code ? getFlagEmoji(typedRace.country_code) : '🏁',
        winner: winnerInfo?.winner ?? null,
        winningTeam: winnerInfo?.winningTeam ?? null,
      };
    },
    enabled: needsFallback,
    staleTime: 5 * 60 * 1000,
  });

  const data = activeCompletedRace ?? fallbackRace;
  const loading = seasonLoading || racesLoading || (needsFallback && fallbackLoading);
  const error = racesError ?? fallbackError?.message ?? null;

  return { data, loading, error };
}

function getFlagEmoji(countryCode: string) {
  if (!countryCode) return '🏁';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char =>  127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
