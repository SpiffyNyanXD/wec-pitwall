import type { ReactNode } from 'react';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useBatchProfileQuery } from '@/hooks/useProfileQuery';
import { useDriverProfilesSummary } from '@/hooks/useDriverProfile';
import { useTeamProfilesSummary } from '@/hooks/useTeamProfile';
import Drivers from '@/pages/Drivers';
import Teams from '@/pages/Teams';

interface MockSupabaseResult {
  data: unknown[] | null;
  error: Error | null;
}

const mockIn = jest.fn<Promise<MockSupabaseResult>, [string, string[]]>();
const mockSelect = jest.fn(() => ({ in: mockIn }));
const mockFrom = jest.fn(() => ({ select: mockSelect }));

const mockClient = {
  from: mockFrom,
};

let mockSupabaseClient: typeof mockClient | null = mockClient;

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabaseClient;
  },
}));

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: ReactNode; [key: string]: unknown }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
  useSearchParams: () => [new URLSearchParams(), jest.fn()],
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return function Wrapper({ children }: { children: ReactNode }) {
    return (
      <QueryClientProvider client={queryClient}>
        {children}
      </QueryClientProvider>
    );
  };
}

describe('Batch profile summary hooks', () => {
  beforeEach(() => {
    mockSupabaseClient = mockClient;
    mockFrom.mockClear();
    mockSelect.mockClear();
    mockIn.mockReset();
  });

  it('deduplicates and sorts values and builds a lookup map keyed by keyColumn', async () => {
    mockIn.mockResolvedValueOnce({
      data: [
        { full_name: 'Antonio Fuoco', nationality_code: 'IT', total_wec_starts: 24 },
        { full_name: 'Alessandro Pier Guidi', nationality_code: 'IT', total_wec_starts: 58 },
      ],
      error: null,
    });

    const { result } = renderHook(
      () =>
        useBatchProfileQuery<{
          full_name: string;
          nationality_code: string | null;
          total_wec_starts: number | null;
        }>(
          'driver_profiles',
          'full_name',
          'full_name, nationality_code, total_wec_starts',
          ['Antonio Fuoco', '', 'Alessandro Pier Guidi', 'Antonio Fuoco']
        ),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('driver_profiles');
    expect(mockSelect).toHaveBeenCalledWith('full_name, nationality_code, total_wec_starts');
    expect(mockIn).toHaveBeenCalledWith('full_name', ['Alessandro Pier Guidi', 'Antonio Fuoco']);

    expect(result.current.data).toEqual({
      'Antonio Fuoco': { full_name: 'Antonio Fuoco', nationality_code: 'IT', total_wec_starts: 24 },
      'Alessandro Pier Guidi': {
        full_name: 'Alessandro Pier Guidi',
        nationality_code: 'IT',
        total_wec_starts: 58,
      },
    });
  });

  it('useDriverProfilesSummary requests only driver summary columns', async () => {
    mockIn.mockResolvedValueOnce({
      data: [{ full_name: 'Kevin Estre', nationality_code: 'FR', total_wec_starts: 61 }],
      error: null,
    });

    const { result } = renderHook(
      () => useDriverProfilesSummary(['Kevin Estre', 'Kevin Estre']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockFrom).toHaveBeenCalledWith('driver_profiles');
    expect(mockSelect).toHaveBeenCalledWith('full_name, nationality_code, total_wec_starts');
    expect(mockIn).toHaveBeenCalledWith('full_name', ['Kevin Estre']);
    expect(result.current.data['Kevin Estre']?.total_wec_starts).toBe(61);
  });

  it('useTeamProfilesSummary requests only team summary columns', async () => {
    mockIn.mockResolvedValueOnce({
      data: [{ team_name: 'Ferrari AF Corse', founded_year: 2023, headquarters: 'Maranello, Italy' }],
      error: null,
    });

    const { result } = renderHook(
      () => useTeamProfilesSummary(['Ferrari AF Corse', 'Ferrari AF Corse']),
      { wrapper: createWrapper() }
    );

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });

    expect(mockFrom).toHaveBeenCalledWith('team_profiles');
    expect(mockSelect).toHaveBeenCalledWith('team_name, founded_year, headquarters');
    expect(mockIn).toHaveBeenCalledWith('team_name', ['Ferrari AF Corse']);
    expect(result.current.data['Ferrari AF Corse']).toEqual({
      team_name: 'Ferrari AF Corse',
      founded_year: 2023,
      headquarters: 'Maranello, Italy',
    });
  });

  it('skips querying and returns an empty map when supabase is null', () => {
    mockSupabaseClient = null;

    const { result } = renderHook(
      () => useDriverProfilesSummary(['Antonio Fuoco']),
      { wrapper: createWrapper() }
    );

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.data).toEqual({});
  });

  it('skips querying and returns an empty map when values is empty', () => {
    const { result } = renderHook(
      () => useTeamProfilesSummary([]),
      { wrapper: createWrapper() }
    );

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result.current.fetchStatus).toBe('idle');
    expect(result.current.data).toEqual({});
  });
});

describe('Drivers page batching and card stability', () => {
  beforeEach(() => {
    mockSupabaseClient = mockClient;
    mockFrom.mockClear();
    mockSelect.mockClear();
    mockIn.mockReset();
  });

  it('executes a single driver_profiles query across all tabs and populates cards', async () => {
    const user = userEvent.setup();
    mockIn.mockResolvedValueOnce({
      data: [
        { full_name: 'Antonio Fuoco', nationality_code: 'IT', total_wec_starts: 32 },
      ],
      error: null,
    });

    const Wrapper = createWrapper();
    render(<Drivers />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(screen.getByText('32 WEC starts')).toBeInTheDocument();
    });

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('driver_profiles');
    expect(mockSelect).toHaveBeenCalledWith('full_name, nationality_code, total_wec_starts');

    await user.click(screen.getByRole('tab', { name: 'LMP2' }));
    await user.click(screen.getByRole('tab', { name: 'LMGT3' }));
    await user.click(screen.getByRole('tab', { name: 'Hypercar' }));

    expect(mockFrom).toHaveBeenCalledTimes(1);
  });

  it('keeps DriverCard DOM nodes mounted across search input updates', async () => {
    const user = userEvent.setup();
    mockIn.mockResolvedValueOnce({ data: [], error: null });

    const Wrapper = createWrapper();
    render(<Drivers />, { wrapper: Wrapper });

    const driverHeadingBefore = await screen.findByText('Antonio Fuoco');
    const cardLinkBefore = driverHeadingBefore.closest('a');
    expect(cardLinkBefore).not.toBeNull();

    const searchInput = screen.getByPlaceholderText('Search drivers, teams, car numbers...');
    await user.type(searchInput, 'Fuoco');

    const driverHeadingAfter = screen.getByText('Antonio Fuoco');
    const cardLinkAfter = driverHeadingAfter.closest('a');

    expect(cardLinkAfter).toBe(cardLinkBefore);
  });

  it('renders static fallback data cleanly when supabase is null', () => {
    mockSupabaseClient = null;

    const Wrapper = createWrapper();
    render(<Drivers />, { wrapper: Wrapper });

    expect(screen.getByText('Antonio Fuoco')).toBeInTheDocument();
    expect(mockFrom).not.toHaveBeenCalled();
  });
});

describe('Teams page batching', () => {
  beforeEach(() => {
    mockSupabaseClient = mockClient;
    mockFrom.mockClear();
    mockSelect.mockClear();
    mockIn.mockReset();
  });

  it('executes a single team_profiles query across all tabs and populates cards', async () => {
    const user = userEvent.setup();
    mockIn.mockResolvedValueOnce({
      data: [
        { team_name: 'Ferrari AF Corse', founded_year: 2023, headquarters: 'Maranello, Italy' },
      ],
      error: null,
    });

    const Wrapper = createWrapper();
    render(<Teams />, { wrapper: Wrapper });

    await waitFor(() => {
      expect(screen.getAllByText('Est. 2023').length).toBeGreaterThan(0);
    });
    expect(screen.getAllByText('Maranello, Italy').length).toBeGreaterThan(0);

    expect(mockFrom).toHaveBeenCalledTimes(1);
    expect(mockFrom).toHaveBeenCalledWith('team_profiles');
    expect(mockSelect).toHaveBeenCalledWith('team_name, founded_year, headquarters');

    await user.click(screen.getByRole('tab', { name: 'LMP2' }));
    await user.click(screen.getByRole('tab', { name: 'LMGT3' }));
    await user.click(screen.getByRole('tab', { name: 'Hypercar' }));

    expect(mockFrom).toHaveBeenCalledTimes(1);
  });

  it('renders static fallback data cleanly when supabase is null', () => {
    mockSupabaseClient = null;

    const Wrapper = createWrapper();
    render(<Teams />, { wrapper: Wrapper });

    expect(screen.getAllByText('Ferrari AF Corse').length).toBeGreaterThan(0);
    expect(mockFrom).not.toHaveBeenCalled();
  });
});
