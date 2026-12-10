import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useParams } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import TeamProfile from '@/pages/TeamProfile';
import { getTeamById, getDriverById } from '@/data/wecData';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

jest.mock('react-router-dom', () => ({
  useParams: jest.fn(),
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>
      {children}
    </a>
  ),
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="header" />,
}));

jest.mock('@/components/BackButton', () => ({
  __esModule: true,
  default: ({ label }: { label: string }) => <button type="button">{label}</button>,
}));

jest.mock('@/pages/NotFound', () => ({
  __esModule: true,
  default: () => <div data-testid="not-found-page">404 Not Found</div>,
}));

jest.mock('@/hooks/useTeamProfile', () => ({
  useTeamProfile: () => ({ data: null }),
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: jest.fn(),
}));

jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: jest.fn(),
  },
}));

jest.mock('sonner', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/data/wecData', () => ({
  getTeamById: jest.fn(),
  getDriverById: jest.fn(),
}));

jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

const mockedUseParams = useParams as jest.Mock;
const mockedGetTeamById = getTeamById as jest.Mock;
const mockedGetDriverById = getDriverById as jest.Mock;
const mockedUseAuth = useAuth as jest.Mock;
const mockedSupabaseFrom = (supabase as unknown as { from: jest.Mock }).from;
const mockedToastError = toast.error as jest.Mock;

const baseTeam = {
  id: 'ferrari-af-corse',
  name: 'Ferrari AF Corse',
  carNumber: '#50',
  class: 'HYPERCAR',
  manufacturer: 'Ferrari',
  country: 'Italy',
  countryFlag: '🇮🇹',
  color: '#E8002D',
  points: 120,
  position: 1,
  drivers: ['antonio-fuoco'],
};

function renderTeamProfile(teamId = 'ferrari-af-corse') {
  mockedUseParams.mockReturnValue({ id: teamId });

  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <TeamProfile />
    </QueryClientProvider>
  );
}

describe('TeamProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockedUseAuth.mockReturnValue({ user: null });
    mockedGetTeamById.mockReturnValue(baseTeam);
    mockedGetDriverById.mockReturnValue({
      id: 'antonio-fuoco',
      name: 'Antonio Fuoco',
      nationality: 'Italian',
      countryFlag: '🇮🇹',
      championships: 0,
      leMansWins: 1,
    });
  });

  it('renders NotFound for an invalid team ID', () => {
    mockedGetTeamById.mockReturnValue(undefined);

    renderTeamProfile('does-not-exist');

    expect(mockedGetTeamById).toHaveBeenCalledWith('does-not-exist');
    expect(screen.getByTestId('not-found-page')).toBeInTheDocument();
  });

  it('queries drivers with only valid schema columns and defaults mapped fields', async () => {
    const eqMock = jest.fn().mockResolvedValue({
      data: [{ full_name: 'Antonio Fuoco', cars: { team_name: 'Ferrari AF Corse', car_number: '50' } }],
      error: null,
    });
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
    mockedSupabaseFrom.mockReturnValue({ select: selectMock });

    renderTeamProfile('ferrari-af-corse');

    await waitFor(() => {
      expect(mockedSupabaseFrom).toHaveBeenCalledWith('drivers');
    });

    const selectArg = selectMock.mock.calls[0][0] as string;
    expect(selectArg).toContain('full_name');
    expect(selectArg).toContain('cars!inner(team_name, car_number)');
    expect(selectArg).not.toContain('nationality');
    expect(selectArg).not.toContain('nationality_code');
    expect(eqMock).toHaveBeenCalledWith('cars.team_name', 'Ferrari AF Corse');

    await waitFor(() => {
      expect(screen.getByText('Unknown')).toBeInTheDocument();
      expect(screen.getByText('🏁')).toBeInTheDocument();
    });
  });

  it('falls back to static drivers when Supabase returns PGRST116', async () => {
    const eqMock = jest.fn().mockResolvedValue({
      data: null,
      error: { code: 'PGRST116', message: 'No rows found' },
    });
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
    mockedSupabaseFrom.mockReturnValue({ select: selectMock });

    renderTeamProfile('ferrari-af-corse');

    await waitFor(() => {
      expect(eqMock).toHaveBeenCalled();
    });

    expect(screen.queryByText('2026 Driver Lookup Failed')).not.toBeInTheDocument();
    expect(screen.getAllByText('Antonio Fuoco').length).toBeGreaterThan(0);
  });

  it('shows an error toast and does not call Supabase when signed-out user toggles favorite', async () => {
    const eqMock = jest.fn().mockResolvedValue({ data: [], error: null });
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
    mockedSupabaseFrom.mockReturnValue({ select: selectMock });

    renderTeamProfile('ferrari-af-corse');

    const favButton = screen.getByRole('button', { name: /add to favorites/i });
    fireEvent.click(favButton);

    expect(mockedToastError).toHaveBeenCalledWith('Please sign in to add favorites');
    expect(mockedSupabaseFrom).not.toHaveBeenCalledWith('favorite_teams');
  });

  it('renders safely when team.carNumber and team.drivers are missing', async () => {
    mockedGetTeamById.mockReturnValue({
      ...baseTeam,
      carNumber: undefined,
      drivers: undefined,
    });
    const eqMock = jest.fn().mockResolvedValue({ data: [], error: null });
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
    mockedSupabaseFrom.mockReturnValue({ select: selectMock });

    renderTeamProfile('ferrari-af-corse');

    expect(screen.getByRole('heading', { name: 'Ferrari AF Corse' })).toBeInTheDocument();
  });
});
