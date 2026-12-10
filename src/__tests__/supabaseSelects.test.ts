import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

interface QueryCall {
  table: string;
  selectArg: string;
}

const queryCalls: QueryCall[] = [];
let mockResponseByTable: Record<string, { data: unknown; error: null }> = {};
let mockSupabaseClient: { from: jest.Mock } | null = null;

function createMockSupabase() {
  return {
    from: jest.fn((table: string) => {
      const chain = {
        select: jest.fn((columns: string) => {
          queryCalls.push({ table, selectArg: columns });
          return chain;
        }),
        eq: jest.fn(() => chain),
        in: jest.fn(() => chain),
        order: jest.fn(() => chain),
        limit: jest.fn(() => chain),
        single: jest.fn(() =>
          Promise.resolve(mockResponseByTable[table] ?? { data: null, error: null })
        ),
        maybeSingle: jest.fn(() =>
          Promise.resolve(mockResponseByTable[table] ?? { data: null, error: null })
        ),
        then: (
          resolve: (val: { data: unknown; error: null }) => unknown,
          reject?: (err: unknown) => unknown
        ) =>
          Promise.resolve(mockResponseByTable[table] ?? { data: [], error: null }).then(
            resolve,
            reject
          ),
      };
      return chain;
    }),
  };
}

jest.mock('@/integrations/supabase/client', () => ({
  __esModule: true,
  get supabase() {
    return mockSupabaseClient;
  },
}));

import {
  useRaces,
  useHypercarDriversStandings,
  useHypercarManufacturersStandings,
  useLmgt3TeamsStandings,
  useLmgt3DriversStandings,
  useRaceResults,
  useCarSeasonStats,
  useLastRace,
} from '@/hooks/useWecData';
import { useProfileQuery } from '@/hooks/useProfileQuery';
import { useDriverProfile } from '@/hooks/useDriverProfile';
import { useTeamProfile } from '@/hooks/useTeamProfile';

function createWrapper(existingClient?: QueryClient) {
  const queryClient =
    existingClient ??
    new QueryClient({
      defaultOptions: {
        queries: {
          retry: false,
        },
      },
    });

  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children);

  return { Wrapper, queryClient };
}

describe('Explicit Supabase column projections', () => {
  beforeEach(() => {
    queryCalls.length = 0;
    mockResponseByTable = {};
    mockSupabaseClient = createMockSupabase();
  });

  it('useRaces selects explicit race columns without wildcard', async () => {
    mockResponseByTable.races = {
      data: [
        {
          id: 'r1',
          name: '6 Hours of Imola',
          circuit: 'Imola',
          country_code: 'IT',
          scheduled_date: '2026-04-19',
          duration_hours: 6,
          status: 'scheduled',
        },
      ],
      error: null,
    };

    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useRaces('season-2026'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(queryCalls).toContainEqual({
      table: 'races',
      selectArg: 'id, name, circuit, country_code, scheduled_date, duration_hours, status',
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
    expect(result.current.data).toHaveLength(1);
  });

  it('standings hooks select explicit columns without wildcard', async () => {
    const { Wrapper } = createWrapper();

    const hcDrivers = renderHook(() => useHypercarDriversStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const hcMfrs = renderHook(() => useHypercarManufacturersStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const lmgt3Teams = renderHook(() => useLmgt3TeamsStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const lmgt3Drivers = renderHook(() => useLmgt3DriversStandings('season-2026'), {
      wrapper: Wrapper,
    });

    await waitFor(() => {
      expect(hcDrivers.result.current.loading).toBe(false);
      expect(hcMfrs.result.current.loading).toBe(false);
      expect(lmgt3Teams.result.current.loading).toBe(false);
      expect(lmgt3Drivers.result.current.loading).toBe(false);
    });

    expect(queryCalls).toContainEqual({
      table: 'v_hypercar_drivers_standings',
      selectArg: 'car_number, team_name, manufacturer, total_points, position',
    });
    expect(queryCalls).toContainEqual({
      table: 'v_hypercar_manufacturers_standings',
      selectArg: 'manufacturer, total_points, position',
    });
    expect(queryCalls).toContainEqual({
      table: 'v_lmgt3_teams_standings',
      selectArg: 'car_number, team_name, total_points, position',
    });
    expect(queryCalls).toContainEqual({
      table: 'v_lmgt3_drivers_standings',
      selectArg: 'car_number, team_name, total_points, position',
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
  });

  it('useRaceResults selects explicit columns plus cars relation without wildcard', async () => {
    mockResponseByTable.race_results = {
      data: [
        {
          id: 'res-1',
          race_id: 'race-1',
          car_id: 'car-1',
          finish_position: 1,
          classified: true,
          status: 'finished',
          points_drivers: '25',
          points_teams: '25',
          points_manufacturers: '25',
          cars: {
            car_number: '51',
            team_name: 'Ferrari AF Corse',
            category: 'Hypercar',
            manufacturers: { name: 'Ferrari' },
          },
        },
      ],
      error: null,
    };

    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useRaceResults('race-1'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(queryCalls).toContainEqual({
      table: 'race_results',
      selectArg:
        'id, race_id, car_id, finish_position, classified, status, points_drivers, points_teams, points_manufacturers, cars!inner(car_number, team_name, category, manufacturers!inner(name))',
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
    expect(result.current.data[0]).toMatchObject({
      car_number: '51',
      manufacturer: 'Ferrari',
      points_drivers: 25,
    });
  });

  it('useCarSeasonStats selects explicit stats columns without wildcard', async () => {
    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useCarSeasonStats('season-2026'), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(queryCalls).toContainEqual({
      table: 'v_car_season_stats',
      selectArg:
        'car_id, car_number, team_name, category, manufacturer, wins, podiums, poles, fastest_laps, total_points, races_entered',
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
  });

  it('useLastRace selects explicit race columns without wildcard', async () => {
    mockResponseByTable.races = {
      data: {
        id: 'race-spa',
        name: '6 Hours of Spa',
        scheduled_date: '2026-05-09',
        country_code: 'BE',
      },
      error: null,
    };
    mockResponseByTable.race_results = {
      data: {
        finish_position: 1,
        cars: {
          car_number: '50',
          team_name: 'Ferrari AF Corse',
          category: 'Hypercar',
          manufacturers: { name: 'Ferrari' },
        },
      },
      error: null,
    };

    const { Wrapper } = createWrapper();
    const { result } = renderHook(() => useLastRace(), { wrapper: Wrapper });

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(queryCalls).toContainEqual({
      table: 'races',
      selectArg: 'id, name, scheduled_date, country_code',
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
    expect(result.current.data).toMatchObject({
      id: 'race-spa',
      name: '6 Hours of Spa',
      winner: 'Ferrari #50',
      winningTeam: 'Ferrari AF Corse',
    });
  });

  it('profile hooks pass explicit default and custom columns and key cache by columns', async () => {
    const fullDriverColumns =
      'nationality, nationality_code, date_of_birth, bio, total_wec_starts, total_wec_wins, total_wec_podiums, total_le_mans_starts, total_le_mans_wins, career_highlights';
    const narrowDriverColumns = 'nationality_code, total_wec_starts';
    const fullTeamColumns =
      'founded_year, headquarters, bio, principal, total_wec_wins, total_le_mans_wins';
    const narrowTeamColumns = 'founded_year, headquarters';

    mockResponseByTable.driver_profiles = {
      data: { nationality_code: 'CH', total_wec_starts: 80 },
      error: null,
    };

    const { Wrapper, queryClient } = createWrapper();

    // First fetch narrow card projection
    const narrowDriver = renderHook(
      () => useDriverProfile('Sébastien Buemi', narrowDriverColumns),
      { wrapper: Wrapper }
    );
    await waitFor(() => expect(narrowDriver.result.current.isSuccess).toBe(true));

    // Now simulate navigating to detail page with full projection on the SAME QueryClient
    mockResponseByTable.driver_profiles = {
      data: {
        nationality: 'Swiss',
        nationality_code: 'CH',
        bio: 'Four-time WEC champion',
        total_wec_starts: 80,
      },
      error: null,
    };

    const fullDriver = renderHook(() => useDriverProfile('Sébastien Buemi'), {
      wrapper: Wrapper,
    });
    await waitFor(() => expect(fullDriver.result.current.isSuccess).toBe(true));

    expect(queryCalls).toContainEqual({
      table: 'driver_profiles',
      selectArg: narrowDriverColumns,
    });
    expect(queryCalls).toContainEqual({
      table: 'driver_profiles',
      selectArg: fullDriverColumns,
    });
    expect(fullDriver.result.current.data).toMatchObject({ bio: 'Four-time WEC champion' });
    expect(
      queryClient.getQueryData(['driver_profiles-profile', 'Sébastien Buemi', narrowDriverColumns])
    ).toEqual({ nationality_code: 'CH', total_wec_starts: 80 });
    expect(
      queryClient.getQueryData(['driver_profiles-profile', 'Sébastien Buemi', fullDriverColumns])
    ).toMatchObject({ bio: 'Four-time WEC champion' });

    // Team profile default and narrow projections
    mockResponseByTable.team_profiles = {
      data: { founded_year: 1947, headquarters: 'Maranello' },
      error: null,
    };

    const narrowTeam = renderHook(() => useTeamProfile('Ferrari AF Corse', narrowTeamColumns), {
      wrapper: Wrapper,
    });
    const fullTeam = renderHook(() => useTeamProfile('Ferrari AF Corse'), {
      wrapper: Wrapper,
    });

    await waitFor(() => {
      expect(narrowTeam.result.current.isSuccess).toBe(true);
      expect(fullTeam.result.current.isSuccess).toBe(true);
    });

    expect(queryCalls).toContainEqual({
      table: 'team_profiles',
      selectArg: narrowTeamColumns,
    });
    expect(queryCalls).toContainEqual({
      table: 'team_profiles',
      selectArg: fullTeamColumns,
    });
    expect(queryCalls.every((c) => !c.selectArg.includes('*'))).toBe(true);
  });

  it('handles supabase === null safely across all touched hooks', () => {
    mockSupabaseClient = null;
    const { Wrapper } = createWrapper();

    const races = renderHook(() => useRaces('season-2026'), { wrapper: Wrapper });
    const hcDrivers = renderHook(() => useHypercarDriversStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const hcMfrs = renderHook(() => useHypercarManufacturersStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const lmgt3Teams = renderHook(() => useLmgt3TeamsStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const lmgt3Drivers = renderHook(() => useLmgt3DriversStandings('season-2026'), {
      wrapper: Wrapper,
    });
    const raceResults = renderHook(() => useRaceResults('race-1'), { wrapper: Wrapper });
    const carStats = renderHook(() => useCarSeasonStats('season-2026'), { wrapper: Wrapper });
    const lastRace = renderHook(() => useLastRace(), { wrapper: Wrapper });
    const profileQuery = renderHook(
      () => useProfileQuery('driver_profiles', 'full_name', 'Sébastien Buemi', 'nationality_code'),
      { wrapper: Wrapper }
    );
    const driverProfile = renderHook(() => useDriverProfile('Sébastien Buemi'), {
      wrapper: Wrapper,
    });
    const teamProfile = renderHook(() => useTeamProfile('Ferrari AF Corse'), {
      wrapper: Wrapper,
    });

    expect(races.result.current.data).toEqual([]);
    expect(hcDrivers.result.current.data).toEqual([]);
    expect(hcMfrs.result.current.data).toEqual([]);
    expect(lmgt3Teams.result.current.data).toEqual([]);
    expect(lmgt3Drivers.result.current.data).toEqual([]);
    expect(raceResults.result.current.data).toEqual([]);
    expect(carStats.result.current.data).toEqual([]);
    expect(lastRace.result.current.data).toBeNull();
    expect(profileQuery.result.current.data).toBeUndefined();
    expect(driverProfile.result.current.data).toBeUndefined();
    expect(teamProfile.result.current.data).toBeUndefined();
    expect(queryCalls).toHaveLength(0);
  });
});
