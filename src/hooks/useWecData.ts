import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { SeasonStats } from '@/types/wec';

interface EmbeddedManufacturer {
  name?: string | null;
}

interface EmbeddedCar {
  car_number?: string | null;
  team_name?: string | null;
  category?: string | null;
  manufacturers?: EmbeddedManufacturer | EmbeddedManufacturer[] | null;
}

interface EmbeddedRaceResult {
  finish_position?: number | null;
  cars?: EmbeddedCar | EmbeddedCar[] | null;
}

interface RawRaceWithResults extends Record<string, unknown> {
  id: string;
  name: string;
  country_code?: string | null;
  scheduled_date?: string | null;
  date?: string | null;
  duration?: string | null;
  duration_hours?: number | null;
  status?: string | null;
  race_results?: EmbeddedRaceResult[] | null;
}

const RACE_WITH_WINNER_SELECT = `
  *,
  race_results (
    finish_position,
    cars (
      car_number,
      team_name,
      category,
      manufacturers (name)
    )
  )
`;

function extractHypercarWinner(
  results: EmbeddedRaceResult[] | null | undefined,
): { winner: string | null; winningTeam: string | null } | null {
  if (!Array.isArray(results) || results.length === 0) return null;

  const hypercarResults = results
    .map((result) => {
      const car = Array.isArray(result.cars) ? result.cars[0] : result.cars;
      return { finish_position: result.finish_position, car };
    })
    .filter((entry) => entry.car?.category === 'Hypercar')
    .sort(
      (a, b) =>
        (a.finish_position ?? Number.MAX_SAFE_INTEGER) -
        (b.finish_position ?? Number.MAX_SAFE_INTEGER),
    );

  const top = hypercarResults[0];
  if (!top?.car) return null;

  const manufacturer = Array.isArray(top.car.manufacturers)
    ? top.car.manufacturers[0]
    : top.car.manufacturers;
  const mfrName = manufacturer?.name ?? '';
  const winnerName = top.car.car_number ? `${mfrName} #${top.car.car_number}`.trim() : null;
  const winningTeam = top.car.team_name ?? null;

  return {
    winner: winnerName,
    winningTeam,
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
    queryKey: ['active-season-id'],
    queryFn: async () => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from('seasons')
        .select('id, year')
        .eq('is_active', true)
        .single();
      if (error) {
        if (error.code === 'PGRST116') return null;
        throw error;
      }
      if (data) {
        seasonYearMap[data.id] = data.year;
        return data.id as string;
      }
      return null;
    },
    enabled: !!supabase,
    staleTime: 1000 * 60 * 60,
    gcTime: 1000 * 60 * 60 * 24,
  });
  return { seasonId: data, loading: isLoading };
}

// Season by year hook
export function useSeasonByYear(year: number | null) {
  const { data = null, isLoading } = useQuery({
    queryKey: ['season-by-year', year],
    queryFn: async () => {
      if (!supabase || !year) return null;
      const { data, error } = await supabase
        .from('seasons')
        .select('id')
        .eq('year', year)
        .maybeSingle();
      if (error) throw error;
      if (data) {
        seasonYearMap[data.id] = year;
        return data.id as string;
      }
      return null;
    },
    enabled: !!supabase && !!year,
    staleTime: year === 2024 || year === 2025 ? Infinity : 1000 * 60 * 60,
    gcTime: year === 2024 || year === 2025 ? Infinity : 1000 * 60 * 60 * 24,
  });
  return { seasonId: data, loading: isLoading };
}

// Races hook
export function useRaces(seasonId: string | null) {
  const { data = [], isLoading, error } = useQuery({
    queryKey: ['races', seasonId],
    queryFn: async () => {
      if (!supabase || !seasonId) return [];
      const { data: racesData, error: racesError } = await supabase
        .from('races')
        .select(RACE_WITH_WINNER_SELECT)
        .eq('season_id', seasonId)
        .eq('race_results.finish_position', 1)
        .order('scheduled_date');
      if (racesError) throw racesError;

      const races = (racesData ?? []) as unknown as RawRaceWithResults[];

      return races.map((race) => {
        const { race_results: embeddedResults, ...raceFields } = race;
        const normalized = {
          ...raceFields,
          flag: raceFields.country_code ? getFlagEmoji(raceFields.country_code) : '🏁',
          date: raceFields.scheduled_date || raceFields.date,
          duration:
            raceFields.duration ||
            (raceFields.duration_hours ? `${raceFields.duration_hours} Hours` : undefined),
        };
        const winnerInfo =
          raceFields.status === 'completed' ? extractHypercarWinner(embeddedResults) : null;
        return winnerInfo ? { ...normalized, ...winnerInfo } : normalized;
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
  const { data = null, isLoading } = useQuery({
    queryKey: ['season-stats', seasonId],
    queryFn: async () => {
      if (!supabase || !seasonId) return null;
      const [racesRes, carsRes] = await Promise.all([
        supabase.from('races').select('id, duration_hours', { count: 'exact' }).eq('season_id', seasonId),
        supabase.from('cars').select('manufacturer_id', { count: 'exact' }).eq('season_id', seasonId),
      ]);
      const calculatedHours = (racesRes.data ?? []).reduce((sum, r) => sum + (r.duration_hours ?? 0), 0);
      const uniqueMfrs = new Set(
        (carsRes.data ?? [])
          .map((c) => c.manufacturer_id)
          .filter((id): id is string => Boolean(id)),
      ).size;

      const year = seasonYearMap[seasonId];
      const override = SEASON_STAT_OVERRIDES[seasonId] || (year ? SEASON_STAT_OVERRIDES[String(year)] : null) || {};

      return {
        totalRaces: racesRes.count ?? override.totalRaces ?? 0,
        totalTeams: carsRes.count ?? override.totalTeams ?? 0,
        totalManufacturers: uniqueMfrs || override.totalManufacturers || 0,
        seasonHours: calculatedHours || override.seasonHours || 0,
      };
    },
    enabled: !!supabase && !!seasonId,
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
  const { data: activeRaces, loading: racesLoading, error: racesError } = useRaces(seasonId);

  const derivedLastRace = useMemo(() => {
    const completedRaces = activeRaces
      .filter((r) => r.status === 'completed')
      .sort((a, b) => {
        const dateA = String(a.scheduled_date ?? a.date ?? '');
        const dateB = String(b.scheduled_date ?? b.date ?? '');
        return dateB.localeCompare(dateA);
      });

    const latest = completedRaces[0] as
      | (RawRaceWithResults & { flag?: string; winner?: string | null; winningTeam?: string | null })
      | undefined;
    if (!latest) return null;

    return {
      id: latest.id,
      name: latest.name,
      date: latest.scheduled_date || latest.date,
      flag: latest.flag ?? (latest.country_code ? getFlagEmoji(latest.country_code) : '🏁'),
      winner: latest.winner ?? null,
      winningTeam: latest.winningTeam ?? null,
    };
  }, [activeRaces]);

  const shouldFetchFallback =
    !!supabase && !seasonLoading && !racesLoading && !racesError && !derivedLastRace;

  const {
    data: fallbackData = null,
    isLoading: fallbackLoading,
    error: fallbackError,
  } = useQuery({
    queryKey: ['last-race-fallback'],
    queryFn: async () => {
      if (!supabase) return null;
      const { data: raceData, error: raceError } = await supabase
        .from('races')
        .select(RACE_WITH_WINNER_SELECT)
        .eq('status', 'completed')
        .eq('race_results.finish_position', 1)
        .order('scheduled_date', { ascending: false })
        .limit(1)
        .single();

      if (raceError) {
        if (raceError.code === 'PGRST116') return null;
        throw raceError;
      }
      if (!raceData) return null;

      const typedRace = raceData as unknown as RawRaceWithResults;
      const winnerInfo = extractHypercarWinner(typedRace.race_results);

      return {
        id: typedRace.id,
        name: typedRace.name,
        date: typedRace.scheduled_date,
        flag: typedRace.country_code ? getFlagEmoji(typedRace.country_code) : '🏁',
        winner: winnerInfo?.winner ?? null,
        winningTeam: winnerInfo?.winningTeam ?? null,
      };
    },
    enabled: shouldFetchFallback,
    staleTime: 5 * 60 * 1000,
  });

  if (!supabase) {
    return { data: null, loading: false, error: null };
  }

  if (derivedLastRace) {
    return { data: derivedLastRace, loading: false, error: null };
  }

  return {
    data: fallbackData,
    loading: seasonLoading || racesLoading || fallbackLoading,
    error: racesError ?? fallbackError?.message ?? null,
  };
}

function getFlagEmoji(countryCode: string) {
  if (!countryCode) return '🏁';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char =>  127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}
