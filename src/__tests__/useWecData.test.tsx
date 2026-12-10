import React from 'react';
import { render, renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useActiveSeasonId,
  useSeasonByYear,
  useRaces,
  useSeasonStats,
  useLastRace,
} from '@/hooks/useWecData';

interface RecordedQuery {
  table: string;
  selectArgs: unknown[];
  eqCalls: Array<[string, unknown]>;
  orderCalls: Array<[string, unknown?]>;
  limitCall?: number;
  terminal?: 'single' | 'maybeSingle' | 'await';
}

interface QueryResponse {
  data: unknown;
  error: { code?: string; message: string } | null;
  count?: number | null;
}

type QueryHandler = (query: RecordedQuery) => QueryResponse | Promise<QueryResponse>;

function createMockSupabase(handler: QueryHandler) {
  const calls: RecordedQuery[] = [];

  const from = jest.fn((table: string) => {
    const record: RecordedQuery = {
      table,
      selectArgs: [],
      eqCalls: [],
      orderCalls: [],
    };
    calls.push(record);

    const execute = (terminal: RecordedQuery['terminal']) => {
      record.terminal = terminal;
      return Promise.resolve(handler(record));
    };

    const builder = {
      select: jest.fn((...args: unknown[]) => {
        record.selectArgs = args;
        return builder;
      }),
      eq: jest.fn((column: string, value: unknown) => {
        record.eqCalls.push([column, value]);
        return builder;
      }),
      order: jest.fn((column: string, options?: unknown) => {
        record.orderCalls.push([column, options]);
        return builder;
      }),
      limit: jest.fn((count: number) => {
        record.limitCall = count;
        return builder;
      }),
      single: jest.fn(() => execute('single')),
      maybeSingle: jest.fn(() => execute('maybeSingle')),
      then: (
        onFulfilled?: (value: QueryResponse) => unknown,
        onRejected?: (reason: unknown) => unknown,
      ) => execute('await').then(onFulfilled, onRejected),
    };

    return builder;
  });

  return { from, calls };
}

let mockSupabaseClient: ReturnType<typeof createMockSupabase> | null = null;

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabaseClient;
  },
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );

  return { Wrapper, queryClient };
}

describe('useWecData hooks', () => {
  afterEach(() => {
    mockSupabaseClient = null;
    jest.clearAllMocks();
  });

  describe('useActiveSeasonId & useSeasonByYear', () => {
    it('deduplicates active season queries across multiple mounted components', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'seasons') {
          return { data: { id: 'season-2026', year: 2026 }, error: null };
        }
        return { data: null, error: null };
      });

      const SeasonConsumer = ({ label }: { label: string }) => {
        const { seasonId, loading } = useActiveSeasonId();
        return (
          <div data-testid={label}>
            {loading ? 'loading' : (seasonId ?? 'none')}
          </div>
        );
      };

      const { Wrapper } = createWrapper();
      const { getByTestId } = render(
        <Wrapper>
          <SeasonConsumer label="countdown" />
          <SeasonConsumer label="calendar" />
          <SeasonConsumer label="quick-stats" />
        </Wrapper>,
      );

      await waitFor(() => {
        expect(getByTestId('countdown')).toHaveTextContent('season-2026');
        expect(getByTestId('calendar')).toHaveTextContent('season-2026');
        expect(getByTestId('quick-stats')).toHaveTextContent('season-2026');
      });

      const seasonCalls = mockSupabaseClient.calls.filter((c) => c.table === 'seasons');
      expect(seasonCalls).toHaveLength(1);
      expect(seasonCalls[0].eqCalls).toContainEqual(['is_active', true]);
    });

    it('caches useSeasonByYear and skips querying when year is null', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'seasons') {
          return { data: { id: 'season-2025' }, error: null };
        }
        return { data: null, error: null };
      });

      const { Wrapper } = createWrapper();
      const { result: nullResult } = renderHook(() => useSeasonByYear(null), { wrapper: Wrapper });
      expect(nullResult.current).toEqual({ seasonId: null, loading: false });
      expect(mockSupabaseClient.calls).toHaveLength(0);

      const { result } = renderHook(() => useSeasonByYear(2025), { wrapper: Wrapper });
      await waitFor(() => {
        expect(result.current).toEqual({ seasonId: 'season-2025', loading: false });
      });

      const { result: cachedResult } = renderHook(() => useSeasonByYear(2025), { wrapper: Wrapper });
      expect(cachedResult.current).toEqual({ seasonId: 'season-2025', loading: false });
      expect(mockSupabaseClient.calls.filter((c) => c.table === 'seasons')).toHaveLength(1);
    });
  });

  describe('useRaces', () => {
    it('fetches races and embedded Hypercar winners in a single relational query while preserving all statuses', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'races') {
          return {
            data: [
              {
                id: 'race-imola',
                name: '6 Hours of Imola',
                circuit: 'Imola',
                country_code: 'IT',
                scheduled_date: '2026-04-19',
                duration_hours: 6,
                status: 'completed',
                race_results: [
                  {
                    finish_position: 1,
                    cars: {
                      car_number: '92',
                      team_name: 'Manthey PureRxcing',
                      category: 'LMGT3',
                      manufacturers: { name: 'Porsche' },
                    },
                  },
                  {
                    finish_position: 1,
                    cars: {
                      car_number: '51',
                      team_name: 'Ferrari AF Corse',
                      category: 'Hypercar',
                      manufacturers: { name: 'Ferrari' },
                    },
                  },
                ],
              },
              {
                id: 'race-lemans',
                name: '24 Hours of Le Mans',
                circuit: 'Circuit de la Sarthe',
                country_code: 'FR',
                scheduled_date: '2026-06-13',
                duration_hours: 24,
                status: 'scheduled',
                race_results: [],
              },
              {
                id: 'race-cancelled',
                name: 'Cancelled Round',
                circuit: 'TBD',
                country_code: 'QA',
                scheduled_date: '2026-10-17',
                duration_hours: 10,
                status: 'cancelled',
                race_results: [],
              },
            ],
            error: null,
          };
        }
        return { data: [], error: null };
      });

      const { Wrapper } = createWrapper();
      const { result } = renderHook(() => useRaces('season-2026'), { wrapper: Wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
        expect(result.current.data).toHaveLength(3);
      });

      expect(result.current.error).toBeNull();
      expect(result.current.data[0]).toMatchObject({
        id: 'race-imola',
        status: 'completed',
        winner: 'Ferrari #51',
        winningTeam: 'Ferrari AF Corse',
        date: '2026-04-19',
        duration: '6 Hours',
      });
      expect(result.current.data[1]).toMatchObject({
        id: 'race-lemans',
        status: 'scheduled',
        duration: '24 Hours',
      });
      expect((result.current.data[1] as Record<string, unknown>).winner).toBeUndefined();
      expect(result.current.data[2]).toMatchObject({
        id: 'race-cancelled',
        status: 'cancelled',
      });

      // Second consumer (e.g. navigating from / to /schedule) reuses cached races
      const { result: secondResult } = renderHook(() => useRaces('season-2026'), {
        wrapper: Wrapper,
      });
      expect(secondResult.current.loading).toBe(false);
      expect(secondResult.current.data).toHaveLength(3);

      const racesCalls = mockSupabaseClient.calls.filter((c) => c.table === 'races');
      const resultsCalls = mockSupabaseClient.calls.filter((c) => c.table === 'race_results');
      expect(racesCalls).toHaveLength(1);
      expect(resultsCalls).toHaveLength(0);
      expect(racesCalls[0].eqCalls).toContainEqual(['season_id', 'season-2026']);
      expect(racesCalls[0].eqCalls).toContainEqual(['race_results.finish_position', 1]);
    });
  });

  describe('useLastRace', () => {
    it('derives the most recent completed race from cached active-season races with zero extra requests', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'seasons') {
          return { data: { id: 'season-2026', year: 2026 }, error: null };
        }
        if (query.table === 'races') {
          return {
            data: [
              {
                id: 'race-imola',
                name: '6 Hours of Imola',
                country_code: 'IT',
                scheduled_date: '2026-04-19',
                duration_hours: 6,
                status: 'completed',
                race_results: [
                  {
                    finish_position: 1,
                    cars: {
                      car_number: '51',
                      team_name: 'Ferrari AF Corse',
                      category: 'Hypercar',
                      manufacturers: { name: 'Ferrari' },
                    },
                  },
                ],
              },
              {
                id: 'race-spa',
                name: '6 Hours of Spa',
                country_code: 'BE',
                scheduled_date: '2026-05-09',
                duration_hours: 6,
                status: 'completed',
                race_results: [
                  {
                    finish_position: 1,
                    cars: {
                      car_number: '8',
                      team_name: 'Toyota Gazoo Racing',
                      category: 'Hypercar',
                      manufacturers: { name: 'Toyota' },
                    },
                  },
                ],
              },
              {
                id: 'race-lemans',
                name: '24 Hours of Le Mans',
                country_code: 'FR',
                scheduled_date: '2026-06-13',
                duration_hours: 24,
                status: 'scheduled',
                race_results: [],
              },
            ],
            error: null,
          };
        }
        return { data: null, error: null };
      });

      const { Wrapper } = createWrapper();
      const { result } = renderHook(() => useLastRace(), { wrapper: Wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
        expect(result.current.data).not.toBeNull();
      });

      expect(result.current.data).toMatchObject({
        id: 'race-spa',
        name: '6 Hours of Spa',
        date: '2026-05-09',
        winner: 'Toyota #8',
        winningTeam: 'Toyota Gazoo Racing',
      });

      // Only 1 seasons query + 1 active-season races query; zero fallback or race_results queries
      expect(mockSupabaseClient.calls.filter((c) => c.table === 'seasons')).toHaveLength(1);
      expect(mockSupabaseClient.calls.filter((c) => c.table === 'races')).toHaveLength(1);
      expect(mockSupabaseClient.calls.filter((c) => c.table === 'race_results')).toHaveLength(0);
    });

    it('falls back to a single relational races query when the active season has no completed races', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'seasons') {
          return { data: { id: 'season-2026', year: 2026 }, error: null };
        }
        if (query.table === 'races' && query.terminal === 'single') {
          return {
            data: {
              id: 'race-bahrain-2025',
              name: '8 Hours of Bahrain',
              country_code: 'BH',
              scheduled_date: '2025-11-08',
              status: 'completed',
              race_results: [
                {
                  finish_position: 1,
                  cars: {
                    car_number: '7',
                    team_name: 'Toyota Gazoo Racing',
                    category: 'Hypercar',
                    manufacturers: { name: 'Toyota' },
                  },
                },
              ],
            },
            error: null,
          };
        }
        if (query.table === 'races') {
          return {
            data: [
              {
                id: 'race-qatar-2026',
                name: '1812 km of Qatar',
                country_code: 'QA',
                scheduled_date: '2026-10-17',
                duration_hours: 10,
                status: 'scheduled',
                race_results: [],
              },
            ],
            error: null,
          };
        }
        return { data: null, error: null };
      });

      const { Wrapper } = createWrapper();
      const { result } = renderHook(() => useLastRace(), { wrapper: Wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
        expect(result.current.data).not.toBeNull();
      });

      expect(result.current.data).toMatchObject({
        id: 'race-bahrain-2025',
        name: '8 Hours of Bahrain',
        date: '2025-11-08',
        winner: 'Toyota #7',
        winningTeam: 'Toyota Gazoo Racing',
      });

      // Fallback is a single relational query on races with zero standalone race_results queries
      const racesCalls = mockSupabaseClient.calls.filter((c) => c.table === 'races');
      expect(racesCalls).toHaveLength(2);
      expect(racesCalls[1].eqCalls).toContainEqual(['status', 'completed']);
      expect(racesCalls[1].eqCalls).toContainEqual(['race_results.finish_position', 1]);
      expect(mockSupabaseClient.calls.filter((c) => c.table === 'race_results')).toHaveLength(0);
    });
  });

  describe('useSeasonStats', () => {
    it('issues a single cars query with exact count to compute teams and unique manufacturers', async () => {
      mockSupabaseClient = createMockSupabase((query) => {
        if (query.table === 'races') {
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
        if (query.table === 'cars') {
          return {
            data: [
              { manufacturer_id: 'mfr-ferrari' },
              { manufacturer_id: 'mfr-ferrari' },
              { manufacturer_id: 'mfr-toyota' },
              { manufacturer_id: 'mfr-bmw' },
            ],
            count: 4,
            error: null,
          };
        }
        return { data: [], error: null };
      });

      const { Wrapper } = createWrapper();
      const { result } = renderHook(() => useSeasonStats('season-custom'), { wrapper: Wrapper });

      await waitFor(() => {
        expect(result.current.loading).toBe(false);
        expect(result.current.data).not.toBeNull();
      });

      expect(result.current.data).toEqual({
        totalRaces: 3,
        totalTeams: 4,
        totalManufacturers: 3,
        seasonHours: 38,
      });

      const carsCalls = mockSupabaseClient.calls.filter((c) => c.table === 'cars');
      expect(carsCalls).toHaveLength(1);
      expect(carsCalls[0].selectArgs).toEqual(['manufacturer_id', { count: 'exact' }]);
    });
  });

  describe('null supabase client handling', () => {
    it('returns safe defaults without throwing when supabase is null', () => {
      mockSupabaseClient = null;
      const { Wrapper } = createWrapper();

      const activeSeason = renderHook(() => useActiveSeasonId(), { wrapper: Wrapper });
      expect(activeSeason.result.current).toEqual({ seasonId: null, loading: false });

      const seasonByYear = renderHook(() => useSeasonByYear(2026), { wrapper: Wrapper });
      expect(seasonByYear.result.current).toEqual({ seasonId: null, loading: false });

      const races = renderHook(() => useRaces('season-2026'), { wrapper: Wrapper });
      expect(races.result.current).toEqual({ data: [], loading: false, error: null });

      const stats = renderHook(() => useSeasonStats('season-2026'), { wrapper: Wrapper });
      expect(stats.result.current).toEqual({ data: null, loading: false });

      const lastRace = renderHook(() => useLastRace(), { wrapper: Wrapper });
      expect(lastRace.result.current).toEqual({ data: null, loading: false, error: null });
    });
  });
});
