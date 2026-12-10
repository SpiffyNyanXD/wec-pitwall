import React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

let mockCircuitId = 'imola';
const mockUseActiveSeasonId = jest.fn();
let mockSupabaseClient: { from: jest.Mock } | null = null;

jest.mock('react-router-dom', () => ({
  useParams: () => ({ id: mockCircuitId }),
  Link: ({ children, to }: { children: React.ReactNode; to: string }) => (
    <a href={to}>{children}</a>
  ),
}));

jest.mock('@/hooks/useWecData', () => ({
  useActiveSeasonId: () => mockUseActiveSeasonId(),
}));

jest.mock('@/integrations/supabase/client', () => ({
  get supabase() {
    return mockSupabaseClient;
  },
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

import CircuitDetail from '@/pages/CircuitDetail';

function renderCircuitDetail(circuitId = 'imola') {
  mockCircuitId = circuitId;
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <CircuitDetail />
    </QueryClientProvider>
  );
}

describe('CircuitDetail season-scoped race lookup', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSupabaseClient = null;
  });

  it('chains .eq("season_id", seasonId) before .ilike("circuit", ...) and renders the race', async () => {
    const callOrder: string[] = [];
    const maybeSingle = jest.fn().mockImplementation(() => {
      callOrder.push('maybeSingle');
      return Promise.resolve({
        data: {
          name: '6 Hours of Imola',
          scheduled_date: '2026-04-19',
          duration_hours: 6,
          status: 'completed',
          start_time_utc: '2026-04-19T11:00:00Z',
        },
        error: null,
      });
    });
    const ilike = jest.fn().mockImplementation(() => {
      callOrder.push('ilike');
      return { maybeSingle };
    });
    const eq = jest.fn().mockImplementation(() => {
      callOrder.push('eq');
      return { ilike };
    });
    const select = jest.fn().mockImplementation(() => {
      callOrder.push('select');
      return { eq };
    });
    const from = jest.fn().mockImplementation(() => {
      callOrder.push('from');
      return { select };
    });

    mockSupabaseClient = { from };
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: 'season-2026-uuid',
      loading: false,
    });

    renderCircuitDetail('imola');

    await waitFor(() => {
      expect(screen.getByText('6 Hours of Imola')).toBeInTheDocument();
    });

    expect(from).toHaveBeenCalledWith('races');
    expect(select).toHaveBeenCalledWith(
      'name, scheduled_date, duration_hours, status, start_time_utc'
    );
    expect(eq).toHaveBeenCalledWith('season_id', 'season-2026-uuid');
    expect(ilike).toHaveBeenCalledWith('circuit', '%Imola%');
    expect(maybeSingle).toHaveBeenCalledTimes(1);
    expect(callOrder).toEqual(['from', 'select', 'eq', 'ilike', 'maybeSingle']);
    expect(screen.getByText('Duration: 6 hours')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
  });

  it('does not query Supabase when seasonId is missing and renders fallback text', async () => {
    const from = jest.fn();
    mockSupabaseClient = { from };
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: null,
      loading: true,
    });

    renderCircuitDetail('imola');

    expect(
      await screen.findByText('Race information not available yet.')
    ).toBeInTheDocument();
    expect(from).not.toHaveBeenCalled();
  });

  it('degrades gracefully when supabase client is null', async () => {
    mockSupabaseClient = null;
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: 'season-2026-uuid',
      loading: false,
    });

    renderCircuitDetail('imola');

    expect(
      await screen.findByText('Race information not available yet.')
    ).toBeInTheDocument();
  });
});
