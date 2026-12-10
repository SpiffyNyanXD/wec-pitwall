import React from 'react';
import { render, renderHook, waitFor, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

jest.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: { children: React.ReactNode; to: string }) => (
    <a href={to} {...props}>{children}</a>
  ),
}));

type QueryResult = {
  data?: unknown;
  count?: number | null;
  error?: { code?: string; message: string } | null;
};

type FromCall = {
  table: string;
  selectArgs: unknown[];
  filters: Array<[string, ...unknown[]]>;
};

let fromCalls: FromCall[] = [];
let mockFromImpl: ((table: string, call: FromCall) => QueryResult) | null = null;

function createQueryBuilder(table: string) {
  const call: FromCall = { table, selectArgs: [], filters: [] };
  fromCalls.push(call);

  const resolve = (): Promise<QueryResult> => {
    const result = mockFromImpl ? mockFromImpl(table, call) : { data: [], count: 0, error: null };
    return Promise.resolve(result);
  };

  const builder: Record<string, unknown> = {
    select: (...args: unknown[]) => {
      call.selectArgs = args;
      return builder;
    },
    eq: (...args: unknown[]) => {
      call.filters.push(['eq', ...args]);
      return builder;
    },
    in: (...args: unknown[]) => {
      call.filters.push(['in', ...args]);
      return builder;
    },
    order: (...args: unknown[]) => {
      call.filters.push(['order', ...args]);
      return builder;
    },
    limit: (...args: unknown[]) => {
      call.filters.push(['limit', ...args]);
      return builder;
    },
    single: () => resolve(),
    maybeSingle: () => resolve(),
    then: (onFulfilled?: (value: QueryResult) => unknown, onRejected?: (reason: unknown) => unknown) =>
      resolve().then(onFulfilled, onRejected),
  };

  return builder;
}

const mockSupabaseClient = {
  from: jest.fn((table: string) => createQueryBuilder(table)),
};

let mockCurrentSupabase: typeof mockSupabaseClient | null = mockSupabaseClient;

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockCurrentSupabase;
  },
}));

import {
  useActiveSeasonId,
  useSeasonByYear,
  useRaces,
  useHypercarDriversStandings,
  useHypercarManufacturersStandings,
  useLmgt3TeamsStandings,
  useLmgt3DriversStandings,
  useRaceResults,
  useSeasonStats,
  useSeasonDrivers,
  useCarSeasonStats,
  useLastRace,
} from '@/hooks/useWecData';
import CountdownWidget from '@/components/widgets/CountdownWidget';
import CalendarWidget from '@/components/widgets/CalendarWidget';
import QuickStatsWidget from '@/components/widgets/QuickStatsWidget';

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function createWrapper(queryClient: QueryClient) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

describe('useWecData hooks', () => {
  beforeEach(() => {
    fromCalls = [];
    mockFromImpl = null;
    mockCurrentSupabase = mockSupabaseClient;
    mockSupabaseClient.from.mockClear();
  });

  it('deduplicates useActiveSeasonId across CountdownWidget, CalendarWidget, and QuickStatsWidget into 1 seasons query', async () => {
    const activeSeasonId = 'a1b2c3d4-0001-0001-0001-000000000001';

    mockFromImpl = (table) => {
      if (table === 'seasons') {
        return { data: { id: activeSeasonId, year: 2026 }, error: null };
      }
      if (table === 'races') {
        return { data: [], count: 8, error: null };
      }
      if (table === 'cars') {
        return {
          data: [
            { id: 'c1', manufacturer_id: 'm1' },
            { id: 'c2', manufacturer_id: 'm2' },
          ],
          count: 35,
          error: null,
        };
      }
      return { data: [], count: 0, error: null };
    };

    const queryClient = createTestQueryClient();
    const Wrapper = createWrapper(queryClient);

    render(
      <Wrapper>
        <CountdownWidget />
        <CalendarWidget />
        <QuickStatsWidget />
      </Wrapper>
    );

    await waitFor(() => {
      expect(screen.getByText('Season Stats')).toBeInTheDocument();
      expect(fromCalls.filter((c) => c.table === 'races').length).toBeGreaterThanOrEqual(1);
    });

    const seasonCalls = fromCalls.filter((c) => c.table === 'seasons');
    expect(seasonCalls).toHaveLength(1);

    // Warm navigation to another consumer (e.g. /schedule) reuses cached active season with 0 extra queries
    const { result } = renderHook(() => useActiveSeasonId(), { wrapper: Wrapper });
    await waitFor(() => {
      expect(result.current.seasonId).toBe(activeSeasonId);
      expect(result.current.loading).toBe(false);
    });
    expect(fromCalls.filter((c) => c.table === 'seasons')).toHaveLength(1);
  });

  it('caches useSeasonByYear in React Query and skips queries when year is null', async () => {
    mockFromImpl = (table) => {
      if (table === 'seasons') {
        return { data: { id: 'season-2025-id' }, error: null };
      }
      return { data: null, error: null };
    };

    const queryClient = createTestQueryClient();
    const Wrapper = createWrapper(queryClient);

    const nullHook = renderHook(() => useSeasonByYear(null), { wrapper: Wrapper });
    expect(nullHook.result.current).toEqual({ seasonId: null, loading: false });
    expect(fromCalls).toHaveLength(0);

    const first = renderHook(() => useSeasonByYear(2025), { wrapper: Wrapper });
    await waitFor(() => {
      expect(first.result.current.seasonId).toBe('season-2025-id');
      expect(first.result.current.loading).toBe(false);
    });

    const second = renderHook(() => useSeasonByYear(2025), { wrapper: Wrapper });
    await waitFor(() => {
      expect(second.result.current.seasonId).toBe('season-2025-id');
    });

    expect(fromCalls.filter((c) => c.table === 'seasons')).toHaveLength(1);
  });

  it('fetches useSeasonStats with 1 races query and 1 cars query and preserves stats and overrides', async () => {
    const seasonId = 'season-custom-id';
    mockFromImpl = (table) => {
      if (table === 'races') {
        return {
          data: [
            { id: 'r1', duration_hours: 6 },
            { id: 'r2', duration_hours: 24 },
            { id: 'r3', duration_hours: 8 },
          ],
          count: 3,
          error: null,
        };
      }
      if (table === 'cars') {
        return {
          data: [
            { id: 'c1', manufacturer_id: 'ferrari' },
            { id: 'c2', manufacturer_id: 'ferrari' },
            { id: 'c3', manufacturer_id: 'toyota' },
            { id: 'c4', manufacturer_id: 'porsche' },
          ],
          count: 4,
          error: null,
        };
      }
      return { data: [], count: 0, error: null };
    };

    const queryClient = createTestQueryClient();
    const Wrapper = createWrapper(queryClient);

    const { result } = renderHook(() => useSeasonStats(seasonId), { wrapper: Wrapper });

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
      expect(result.current.data).not.toBeNull();
    });

    const racesCalls = fromCalls.filter((c) => c.table === 'races');
    const carsCalls = fromCalls.filter((c) => c.table === 'cars');

    expect(racesCalls).toHaveLength(1);
    expect(carsCalls).toHaveLength(1);
    expect(carsCalls[0].selectArgs).toEqual(['id, manufacturer_id', { count: 'exact' }]);

    expect(result.current.data).toEqual({
      totalRaces: 3,
      totalTeams: 4,
      totalManufacturers: 3,
      seasonHours: 38,
    });
  });

  it('applies SEASON_STAT_OVERRIDES fallback in useSeasonStats when DB counts or hours are missing', async () => {
    const season2026Id = 'a1b2c3d4-0001-0001-0001-000000000001';
    mockFromImpl = (table) => {
      if (table === 'races') {
        return { data: [], count: 8, error: null };
      }
      if (table === 'cars') {
        return { data: [{ id: 'c1', manufacturer_id: 'm1' }], count: null, error: null };
      }
      return { data: [], count: 0, error: null };
    };

    const queryClient = createTestQueryClient();
    const Wrapper = createWrapper(queryClient);

    const { result } = renderHook(() => useSeasonStats(season2026Id), { wrapper: Wrapper });

    await waitFor(() => {
      expect(result.current.data).toEqual({
        totalRaces: 8,
        totalTeams: 35,
        totalManufacturers: 1,
        seasonHours: 66,
      });
    });
  });

  it('returns safe empty defaults without throwing across all 12 hooks when supabase is null', () => {
    mockCurrentSupabase = null;
    const queryClient = createTestQueryClient();
    const Wrapper = createWrapper(queryClient);

    const activeSeason = renderHook(() => useActiveSeasonId(), { wrapper: Wrapper });
    expect(activeSeason.result.current).toEqual({ seasonId: null, loading: false });

    const byYear = renderHook(() => useSeasonByYear(2026), { wrapper: Wrapper });
    expect(byYear.result.current).toEqual({ seasonId: null, loading: false });

    const races = renderHook(() => useRaces('season-1'), { wrapper: Wrapper });
    expect(races.result.current).toEqual({ data: [], loading: false, error: null });

    const hcDrivers = renderHook(() => useHypercarDriversStandings('season-1'), { wrapper: Wrapper });
    expect(hcDrivers.result.current).toEqual({ data: [], loading: false, error: null });

    const hcMfg = renderHook(() => useHypercarManufacturersStandings('season-1'), { wrapper: Wrapper });
    expect(hcMfg.result.current).toEqual({ data: [], loading: false, error: null });

    const lmgt3Teams = renderHook(() => useLmgt3TeamsStandings('season-1'), { wrapper: Wrapper });
    expect(lmgt3Teams.result.current).toEqual({ data: [], loading: false, error: null });

    const lmgt3Drivers = renderHook(() => useLmgt3DriversStandings('season-1'), { wrapper: Wrapper });
    expect(lmgt3Drivers.result.current).toEqual({ data: [], loading: false, error: null });

    const raceResults = renderHook(() => useRaceResults('race-1'), { wrapper: Wrapper });
    expect(raceResults.result.current).toEqual({ data: [], loading: false, error: null });

    const seasonStats = renderHook(() => useSeasonStats('season-1'), { wrapper: Wrapper });
    expect(seasonStats.result.current).toEqual({ data: null, loading: false });

    const seasonDrivers = renderHook(() => useSeasonDrivers('season-1'), { wrapper: Wrapper });
    expect(seasonDrivers.result.current).toEqual({ data: {}, loading: false, error: null });

    const carSeasonStats = renderHook(() => useCarSeasonStats('season-1'), { wrapper: Wrapper });
    expect(carSeasonStats.result.current).toEqual({ data: [], loading: false, error: null });

    const lastRace = renderHook(() => useLastRace(), { wrapper: Wrapper });
    expect(lastRace.result.current).toEqual({ data: null, loading: false, error: null });

    expect(mockSupabaseClient.from).not.toHaveBeenCalled();
  });
});
