import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import CountdownWidget from '@/components/widgets/CountdownWidget';
import CalendarWidget from '@/components/widgets/CalendarWidget';
import QuickStatsWidget from '@/components/widgets/QuickStatsWidget';
import LastRaceWidget from '@/components/widgets/LastRaceWidget';
import {
  useLastRace,
  useRaces,
  useSeasonByYear,
  useSeasonStats,
} from '@/hooks/useWecData';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

interface RecordedQuery {
  table: string;
  selectClause?: string;
  selectOptions?: Record<string, unknown>;
  filters: Array<{ method: string; args: unknown[] }>;
}

interface MockResponse {
  data: unknown;
  count?: number | null;
  error: { message: string; code?: string } | null;
}

type TableHandler = (query: RecordedQuery) => MockResponse;

const recordedQueries: RecordedQuery[] = [];
let tableHandlers: Record<string, TableHandler> = {};

function mockCreateQueryBuilder(table: string) {
  const query: RecordedQuery = { table, filters: [] };

  const resolve = (): Promise<MockResponse> => {
    recordedQueries.push(query);
    const handler = tableHandlers[table];
    if (!handler) {
      return Promise.resolve({ data: null, error: null });
    }
    return Promise.resolve(handler(query));
  };

  const builder: Record<string, unknown> = {
    select: (clause: string, options?: Record<string, unknown>) => {
      query.selectClause = clause;
      query.selectOptions = options;
      return builder;
    },
    eq: (...args: unknown[]) => {
      query.filters.push({ method: 'eq', args });
      return builder;
    },
    in: (...args: unknown[]) => {
      query.filters.push({ method: 'in', args });
      return builder;
    },
    order: (...args: unknown[]) => {
      query.filters.push({ method: 'order', args });
      return builder;
    },
    limit: (...args: unknown[]) => {
      query.filters.push({ method: 'limit', args });
      return builder;
    },
    single: () => resolve(),
    maybeSingle: () => resolve(),
    then: (onFulfilled: (value: MockResponse) => unknown, onRejected?: (reason: unknown) => unknown) =>
      resolve().then(onFulfilled, onRejected),
  };

  return builder;
}

jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (table: string) => mockCreateQueryBuilder(table),
  },
}));

function createTestQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
}

function renderWithProviders(ui: React.ReactElement, queryClient = createTestQueryClient()) {
  return render(
    <QueryClientProvider client={queryClient}>
      {ui}
    </QueryClientProvider>
  );
}

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

const activeSeasonRacesWithCompleted = [
  {
    id: 'race-imola-2026',
    season_id: SEASON_2026_ID,
    round_number: 2,
    name: '6 Hours of Imola',
    circuit: 'Autodromo Enzo e Dino Ferrari',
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
    id: 'race-spa-2026',
    season_id: SEASON_2026_ID,
    round_number: 3,
    name: '6 Hours of Spa-Francorchamps',
    circuit: 'Circuit de Spa-Francorchamps',
    country_code: 'BE',
    scheduled_date: '2026-05-09',
    duration_hours: 6,
    status: 'completed',
    race_results: [
      {
        finish_position: 1,
        cars: {
          car_number: '83',
          team_name: 'AF Corse',
          category: 'Hypercar',
          manufacturers: { name: 'Ferrari' },
        },
      },
    ],
  },
  {
    id: 'race-lemans-2026',
    season_id: SEASON_2026_ID,
    round_number: 4,
    name: '24 Hours of Le Mans',
    circuit: 'Circuit de la Sarthe',
    country_code: 'FR',
    scheduled_date: '2099-06-13',
    duration_hours: 24,
    status: 'scheduled',
    race_results: [],
  },
];

const seasonCars = [
  { id: 'car-1', manufacturer_id: 'mfr-ferrari' },
  { id: 'car-2', manufacturer_id: 'mfr-ferrari' },
  { id: 'car-3', manufacturer_id: 'mfr-toyota' },
  { id: 'car-4', manufacturer_id: 'mfr-bmw' },
];

beforeEach(() => {
  recordedQueries.length = 0;
  tableHandlers = {};
});

describe('Consolidated dashboard Supabase queries', () => {
  it('mounts all four dashboard widgets with 1 seasons, 1 embedded races, and 1 cars call', async () => {
    tableHandlers = {
      seasons: () => ({
        data: { id: SEASON_2026_ID, year: 2026 },
        error: null,
      }),
      races: () => ({
        data: activeSeasonRacesWithCompleted,
        error: null,
      }),
      cars: () => ({
        data: seasonCars,
        count: 35,
        error: null,
      }),
    };

    renderWithProviders(
      <>
        <CountdownWidget />
        <CalendarWidget />
        <QuickStatsWidget />
        <LastRaceWidget />
      </>
    );

    // Wait for all four widgets to display data from Supabase
    await waitFor(() => {
      expect(screen.getByText('Ferrari #83')).toBeInTheDocument();
      expect(screen.getByText('35')).toBeInTheDocument();
      expect(screen.getByText('36')).toBeInTheDocument(); // 6 + 6 + 24 hours
    });

    // CountdownWidget renders the scheduled future race
    expect(screen.getAllByText('24 Hours of Le Mans').length).toBeGreaterThanOrEqual(1);
    // LastRaceWidget renders the latest completed race and winning team
    expect(screen.getAllByText('6 Hours of Spa-Francorchamps').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('AF Corse')).toBeInTheDocument();

    const byTable = recordedQueries.reduce<Record<string, number>>((acc, q) => {
      acc[q.table] = (acc[q.table] ?? 0) + 1;
      return acc;
    }, {});

    expect(byTable.seasons).toBe(1);
    expect(byTable.races).toBe(1);
    expect(byTable.cars).toBe(1);
    expect(byTable.race_results ?? 0).toBe(0);

    // Verify embedded winner join and single cars select clause
    const racesQuery = recordedQueries.find((q) => q.table === 'races');
    expect(racesQuery?.selectClause).toContain('race_results');
    expect(racesQuery?.selectClause).toContain('cars!inner');
    expect(racesQuery?.selectClause).toContain('manufacturers!inner');

    const carsQuery = recordedQueries.find((q) => q.table === 'cars');
    expect(carsQuery?.selectClause).toBe('id, manufacturer_id');
    expect(carsQuery?.selectOptions).toEqual({ count: 'exact' });
  });

  it('runs a single embedded fallback races query in useLastRace when active season has zero completed races', async () => {
    const preSeasonRaces = [
      {
        id: 'race-qatar-2027',
        season_id: 'season-2027',
        round_number: 1,
        name: '1812 km of Qatar',
        circuit: 'Lusail International Circuit',
        country_code: 'QA',
        scheduled_date: '2027-03-28',
        duration_hours: 10,
        status: 'scheduled',
        race_results: [],
      },
    ];

    const previousSeasonFinalRace = {
      id: 'race-bahrain-2026',
      season_id: SEASON_2026_ID,
      round_number: 8,
      name: '8 Hours of Bahrain',
      circuit: 'Bahrain International Circuit',
      country_code: 'BH',
      scheduled_date: '2026-11-07',
      duration_hours: 8,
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
    };

    tableHandlers = {
      seasons: () => ({
        data: { id: 'season-2027', year: 2027 },
        error: null,
      }),
      races: (query) => {
        const isCompletedFallback = query.filters.some(
          (f) => f.method === 'eq' && f.args[0] === 'status' && f.args[1] === 'completed'
        );
        if (isCompletedFallback) {
          return { data: previousSeasonFinalRace, error: null };
        }
        return { data: preSeasonRaces, error: null };
      },
    };

    const LastRaceProbe = () => {
      const { data, loading, error } = useLastRace();
      if (loading) return <div>loading</div>;
      if (error) return <div>error:{error}</div>;
      if (!data) return <div>empty</div>;
      return (
        <div>
          <span data-testid="race-name">{data.name}</span>
          <span data-testid="race-winner">{data.winner}</span>
          <span data-testid="race-team">{data.winningTeam}</span>
        </div>
      );
    };

    renderWithProviders(<LastRaceProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('race-name')).toHaveTextContent('8 Hours of Bahrain');
    });
    expect(screen.getByTestId('race-winner')).toHaveTextContent('Toyota #8');
    expect(screen.getByTestId('race-team')).toHaveTextContent('Toyota Gazoo Racing');

    const racesQueries = recordedQueries.filter((q) => q.table === 'races');
    expect(racesQueries).toHaveLength(2); // 1 active-season races + 1 embedded fallback
    expect(recordedQueries.filter((q) => q.table === 'race_results')).toHaveLength(0);
    expect(racesQueries[1].selectClause).toContain('race_results');
  });

  it('reuses cached races in useSeasonStats and preserves SEASON_STAT_OVERRIDES', async () => {
    tableHandlers = {
      races: () => ({
        data: [
          {
            id: 'race-1',
            season_id: SEASON_2026_ID,
            name: '6 Hours of Imola',
            circuit: 'Imola',
            country_code: 'IT',
            scheduled_date: '2026-04-19',
            duration_hours: 0,
            status: 'scheduled',
            race_results: [],
          },
        ],
        error: null,
      }),
      cars: () => ({
        data: [],
        count: null,
        error: null,
      }),
    };

    const StatsProbe = () => {
      const { data: races } = useRaces(SEASON_2026_ID);
      const { data: stats } = useSeasonStats(SEASON_2026_ID);
      if (!stats) return <div>loading</div>;
      return (
        <div>
          <span data-testid="races-len">{races.length}</span>
          <span data-testid="total-races">{stats.totalRaces}</span>
          <span data-testid="total-teams">{stats.totalTeams}</span>
          <span data-testid="season-hours">{stats.seasonHours}</span>
        </div>
      );
    };

    renderWithProviders(<StatsProbe />);

    await waitFor(() => {
      expect(screen.getByTestId('total-races')).toHaveTextContent('1');
    });
    // Overrides applied when DB count/hours are missing or 0
    expect(screen.getByTestId('total-teams')).toHaveTextContent('35');
    expect(screen.getByTestId('season-hours')).toHaveTextContent('66');

    expect(recordedQueries.filter((q) => q.table === 'races')).toHaveLength(1);
    expect(recordedQueries.filter((q) => q.table === 'cars')).toHaveLength(1);
  });

  it('deduplicates concurrent useSeasonByYear calls via React Query', async () => {
    tableHandlers = {
      seasons: () => ({
        data: { id: 'season-2025-id' },
        error: null,
      }),
    };

    const SeasonByYearProbe = ({ label }: { label: string }) => {
      const { seasonId } = useSeasonByYear(2025);
      return <span data-testid={label}>{seasonId ?? 'pending'}</span>;
    };

    renderWithProviders(
      <>
        <SeasonByYearProbe label="first" />
        <SeasonByYearProbe label="second" />
      </>
    );

    await waitFor(() => {
      expect(screen.getByTestId('first')).toHaveTextContent('season-2025-id');
      expect(screen.getByTestId('second')).toHaveTextContent('season-2025-id');
    });

    expect(recordedQueries.filter((q) => q.table === 'seasons')).toHaveLength(1);
  });
});
