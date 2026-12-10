import React from 'react';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  useRaces,
  useHypercarDriversStandings,
  useHypercarManufacturersStandings,
  useLmgt3TeamsStandings,
  useLmgt3DriversStandings,
  useSeasonDrivers,
} from '@/hooks/useWecData';

jest.mock('@/integrations/supabase/client', () => ({
  supabase: null,
}));

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
}

describe('useWecData hooks when supabase client is null', () => {
  it('returns empty array defaults without throwing for list hooks', () => {
    const wrapper = createWrapper();

    const racesResult = renderHook(() => useRaces(SEASON_2026_ID), { wrapper });
    expect(racesResult.result.current).toEqual({ data: [], loading: false, error: null });

    const hcDriversResult = renderHook(() => useHypercarDriversStandings(SEASON_2026_ID), { wrapper });
    expect(hcDriversResult.result.current).toEqual({ data: [], loading: false, error: null });

    const hcMfgResult = renderHook(() => useHypercarManufacturersStandings(SEASON_2026_ID), { wrapper });
    expect(hcMfgResult.result.current).toEqual({ data: [], loading: false, error: null });

    const lmgt3TeamsResult = renderHook(() => useLmgt3TeamsStandings(SEASON_2026_ID), { wrapper });
    expect(lmgt3TeamsResult.result.current).toEqual({ data: [], loading: false, error: null });

    const lmgt3DriversResult = renderHook(() => useLmgt3DriversStandings(SEASON_2026_ID), { wrapper });
    expect(lmgt3DriversResult.result.current).toEqual({ data: [], loading: false, error: null });
  });

  it('returns an empty object default without throwing for useSeasonDrivers', () => {
    const wrapper = createWrapper();
    const driversResult = renderHook(() => useSeasonDrivers(SEASON_2026_ID), { wrapper });
    expect(driversResult.result.current).toEqual({ data: {}, loading: false, error: null });
  });
});
