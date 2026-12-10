import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useDriverProfileSummaries } from '@/hooks/useDriverProfile';
import { useTeamProfileSummaries } from '@/hooks/useTeamProfile';

const mockIn = jest.fn();
const mockSelect = jest.fn(() => ({ in: mockIn }));
const mockFrom = jest.fn(() => ({ select: mockSelect }));

let mockSupabaseClient: { from: typeof mockFrom } | null = { from: mockFrom };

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

  return function Wrapper({ children }: { children: React.ReactNode }) {
    return React.createElement(QueryClientProvider, { client: queryClient }, children);
  };
}

describe('batched profile summary hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabaseClient = { from: mockFrom };
  });

  it('batches driver profile summaries in a single .in() query with narrow columns and deduplicated names', async () => {
    mockIn.mockResolvedValueOnce({
      data: [
        { full_name: 'Antonio Giovinazzi', nationality_code: 'IT', total_wec_starts: 24 },
        { full_name: 'Sébastien Buemi', nationality_code: 'CH', total_wec_starts: 82 },
      ],
      error: null,
    });

    const { result } = renderHook(
      () =>
        useDriverProfileSummaries([
          'Sébastien Buemi',
          '',
          'Antonio Giovinazzi',
          'Sébastien Buemi',
          'Missing Driver',
        ]),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('driver_profiles');
    expect(mockSelect).toHaveBeenCalledTimes(1);
    expect(mockSelect).toHaveBeenCalledWith('full_name,nationality_code,total_wec_starts');
    expect(mockIn).toHaveBeenCalledTimes(1);
    expect(mockIn).toHaveBeenCalledWith('full_name', [
      'Antonio Giovinazzi',
      'Missing Driver',
      'Sébastien Buemi',
    ]);

    expect(result.current.data).toBeInstanceOf(Map);
    expect(result.current.data?.size).toBe(2);
    expect(result.current.data?.get('Antonio Giovinazzi')).toEqual({
      full_name: 'Antonio Giovinazzi',
      nationality_code: 'IT',
      total_wec_starts: 24,
    });
    expect(result.current.data?.get('Sébastien Buemi')).toEqual({
      full_name: 'Sébastien Buemi',
      nationality_code: 'CH',
      total_wec_starts: 82,
    });
    expect(result.current.data?.get('Missing Driver')).toBeUndefined();
  });

  it('batches team profile summaries in a single .in() query with narrow columns and Map indexing', async () => {
    mockIn.mockResolvedValueOnce({
      data: [
        { team_name: 'Ferrari AF Corse', founded_year: 1995, headquarters: 'Piacenza, Italy' },
      ],
      error: null,
    });

    const { result } = renderHook(
      () =>
        useTeamProfileSummaries([
          'Toyota Gazoo Racing',
          'Ferrari AF Corse',
          'Ferrari AF Corse',
        ]),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('team_profiles');
    expect(mockSelect).toHaveBeenCalledTimes(1);
    expect(mockSelect).toHaveBeenCalledWith('team_name,founded_year,headquarters');
    expect(mockIn).toHaveBeenCalledTimes(1);
    expect(mockIn).toHaveBeenCalledWith('team_name', [
      'Ferrari AF Corse',
      'Toyota Gazoo Racing',
    ]);

    expect(result.current.data?.get('Ferrari AF Corse')).toEqual({
      team_name: 'Ferrari AF Corse',
      founded_year: 1995,
      headquarters: 'Piacenza, Italy',
    });
    expect(result.current.data?.get('Toyota Gazoo Racing')).toBeUndefined();
  });

  it('returns an empty Map without calling Supabase when names list is empty or blank', async () => {
    const { result } = renderHook(
      () => useDriverProfileSummaries(['', '']),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result.current.data).toBeInstanceOf(Map);
    expect(result.current.data?.size).toBe(0);
  });

  it('returns an empty Map without calling Supabase when supabase client is null', async () => {
    mockSupabaseClient = null;

    const { result } = renderHook(
      () => useTeamProfileSummaries(['Ferrari AF Corse']),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result.current.data).toBeInstanceOf(Map);
    expect(result.current.data?.size).toBe(0);
  });

  it('surfaces Supabase query errors through React Query', async () => {
    mockIn.mockResolvedValueOnce({
      data: null,
      error: new Error('network failure'),
    });

    const { result } = renderHook(
      () => useDriverProfileSummaries(['Antonio Giovinazzi']),
      { wrapper: createWrapper() },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toEqual(new Error('network failure'));
  });
});
