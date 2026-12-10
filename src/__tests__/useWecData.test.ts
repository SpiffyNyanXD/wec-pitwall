import React from 'react';
import { renderHook, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

let mockSupabase: Record<string, unknown> | null = null;

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabase;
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

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe('useWecData hooks — null supabase client safety', () => {
  beforeEach(() => {
    mockSupabase = null;
  });

  it('useActiveSeasonId returns null seasonId and loading: false when supabase is null', async () => {
    const { result } = renderHook(() => useActiveSeasonId());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seasonId).toBeNull();
  });

  it('useSeasonByYear returns null seasonId and loading: false when supabase is null', async () => {
    const { result } = renderHook(() => useSeasonByYear(2026));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seasonId).toBeNull();
  });

  it('useRaces returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useRaces('season-1'), { wrapper: createWrapper() });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useHypercarDriversStandings returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useHypercarDriversStandings('season-1'), {
      wrapper: createWrapper(),
    });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useHypercarManufacturersStandings returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useHypercarManufacturersStandings('season-1'), {
      wrapper: createWrapper(),
    });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useLmgt3TeamsStandings returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useLmgt3TeamsStandings('season-1'), {
      wrapper: createWrapper(),
    });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useLmgt3DriversStandings returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useLmgt3DriversStandings('season-1'), {
      wrapper: createWrapper(),
    });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useRaceResults returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useRaceResults('race-1'), { wrapper: createWrapper() });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useSeasonStats returns null data and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useSeasonStats('season-1'), { wrapper: createWrapper() });
    expect(result.current).toEqual({ data: null, loading: false });
  });

  it('useSeasonDrivers returns empty object and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useSeasonDrivers('season-1'), { wrapper: createWrapper() });
    expect(result.current).toEqual({ data: {}, loading: false, error: null });
  });

  it('useCarSeasonStats returns empty array and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useCarSeasonStats('season-1'), {
      wrapper: createWrapper(),
    });
    expect(result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('useLastRace returns null data and loading: false when supabase is null', () => {
    const { result } = renderHook(() => useLastRace(), { wrapper: createWrapper() });
    expect(result.current).toEqual({ data: null, loading: false, error: null });
  });
});

describe('useWecData hooks — rejected promise recovery', () => {
  let consoleErrorSpy: jest.SpyInstance;

  beforeEach(() => {
    consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    consoleErrorSpy.mockRestore();
  });

  it('useActiveSeasonId clears loading when query rejects', async () => {
    const single = jest.fn().mockRejectedValue(new Error('Network failure'));
    const eq = jest.fn().mockReturnValue({ single });
    const select = jest.fn().mockReturnValue({ eq });
    mockSupabase = { from: jest.fn().mockReturnValue({ select }) };

    const { result } = renderHook(() => useActiveSeasonId());
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seasonId).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });

  it('useSeasonByYear clears loading when query rejects', async () => {
    const maybeSingle = jest.fn().mockRejectedValue(new Error('Network failure'));
    const eq = jest.fn().mockReturnValue({ maybeSingle });
    const select = jest.fn().mockReturnValue({ eq });
    mockSupabase = { from: jest.fn().mockReturnValue({ select }) };

    const { result } = renderHook(() => useSeasonByYear(2026));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.seasonId).toBeNull();
    expect(consoleErrorSpy).toHaveBeenCalled();
  });
});
