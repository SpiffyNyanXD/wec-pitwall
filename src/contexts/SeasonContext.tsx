import { createContext, useContext, useState, useEffect, useCallback, useMemo, ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import {
  readStoredSeasonYear,
  selectActiveSeason,
  sortActiveSeasonsNewestFirst,
  writeStoredSeasonYear,
  type ActiveSeasonRow,
} from '@/lib/activeSeasons';

export type SeasonYear = 2024 | 2025 | 2026 | 2027;

export interface SeasonInfo {
  year: SeasonYear;
  status: 'completed' | 'in-progress' | 'upcoming';
  label: string;
}

export const SEASONS: Record<SeasonYear, SeasonInfo> = {
  2024: { year: 2024, status: 'completed', label: '2024 Season' },
  2025: { year: 2025, status: 'completed', label: '2025 Season' },
  2026: { year: 2026, status: 'completed', label: '2026 Season' },
  2027: { year: 2027, status: 'upcoming', label: '2027 Season' },
};

const ALL_SEASON_YEARS: SeasonYear[] = [2024, 2025, 2026, 2027];

const isSeasonYear = (value: number): value is SeasonYear =>
  value === 2024 || value === 2025 || value === 2026 || value === 2027;

interface SeasonContextType {
  currentSeason: SeasonYear;
  setCurrentSeason: (season: SeasonYear) => void;
  seasonInfo: SeasonInfo;
  availableSeasons: SeasonYear[];
  activeSeasons: ActiveSeasonRow[];
  activeSeasonId: string | null;
  activeSeasonYear: number | null;
  activeSeasonsLoading: boolean;
  activeSeasonsError: string | null;
}

const SeasonContext = createContext<SeasonContextType | undefined>(undefined);

export const SeasonProvider = ({ children }: { children: ReactNode }) => {
  const [storedYear, setStoredYear] = useState<number | null>(() => readStoredSeasonYear());

  const {
    data: fetchedActiveSeasons = [],
    isLoading: activeSeasonsLoading,
    error: activeSeasonsQueryError,
  } = useQuery({
    queryKey: ['active-seasons'],
    queryFn: async (): Promise<ActiveSeasonRow[]> => {
      const { data, error } = await supabase
        .from('seasons')
        .select('id, year')
        .eq('is_active', true)
        .order('year', { ascending: false });
      if (error) throw error;
      return sortActiveSeasonsNewestFirst(
        (data ?? []).filter(
          (row): row is ActiveSeasonRow =>
            typeof row?.id === 'string' && typeof row?.year === 'number',
        ),
      );
    },
    staleTime: 5 * 60 * 1000,
  });

  const resolvedActive = useMemo(
    () => selectActiveSeason(fetchedActiveSeasons, storedYear),
    [fetchedActiveSeasons, storedYear],
  );

  // Sync a stored choice that is no longer active when multiple active seasons exist
  // (or if the stored value is not a recognized season year).
  useEffect(() => {
    if (activeSeasonsLoading || fetchedActiveSeasons.length === 0 || storedYear === null) return;
    const isStaleMultiple =
      fetchedActiveSeasons.length > 1 &&
      !fetchedActiveSeasons.some((s) => s.year === storedYear);
    if ((!isSeasonYear(storedYear) || isStaleMultiple) && resolvedActive) {
      writeStoredSeasonYear(resolvedActive.year);
      setStoredYear(resolvedActive.year);
    }
  }, [activeSeasonsLoading, fetchedActiveSeasons, storedYear, resolvedActive]);

  const currentSeason: SeasonYear = useMemo(() => {
    if (storedYear !== null && isSeasonYear(storedYear)) {
      // When active seasons are loaded and >1, only honor storedYear if it is active;
      // if only 1 active season exists, allow browsing stored historical years explicitly
      // chosen on season-switching pages while activeSeasonId still resolves to the active row.
      if (fetchedActiveSeasons.length <= 1 || fetchedActiveSeasons.some((s) => s.year === storedYear)) {
        return storedYear;
      }
    }
    if (resolvedActive && isSeasonYear(resolvedActive.year)) {
      return resolvedActive.year;
    }
    return 2026;
  }, [storedYear, fetchedActiveSeasons, resolvedActive]);

  const setCurrentSeason = useCallback((season: SeasonYear) => {
    setStoredYear(season);
    writeStoredSeasonYear(season);
  }, []);

  const availableSeasons: SeasonYear[] = useMemo(() => {
    if (fetchedActiveSeasons.length > 0) {
      const years = fetchedActiveSeasons
        .map((s) => s.year)
        .filter(isSeasonYear);
      if (years.length > 0) return years;
    }
    return ALL_SEASON_YEARS;
  }, [fetchedActiveSeasons]);

  const seasonInfo = SEASONS[currentSeason];

  return (
    <SeasonContext.Provider
      value={{
        currentSeason,
        setCurrentSeason,
        seasonInfo,
        availableSeasons,
        activeSeasons: fetchedActiveSeasons,
        activeSeasonId: resolvedActive?.id ?? null,
        activeSeasonYear: resolvedActive?.year ?? null,
        activeSeasonsLoading,
        activeSeasonsError: activeSeasonsQueryError?.message ?? null,
      }}
    >
      {children}
    </SeasonContext.Provider>
  );
};

export const useSeasonOptional = () => useContext(SeasonContext);

export const useSeason = () => {
  const context = useContext(SeasonContext);
  if (!context) {
    throw new Error('useSeason must be used within a SeasonProvider');
  }
  return context;
};
