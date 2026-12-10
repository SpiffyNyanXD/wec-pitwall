import type { ReactNode } from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import SettingsPage from '@/pages/Settings';
import FavoritesPage from '@/pages/Favorites';
import TeamProfile from '@/pages/TeamProfile';
import AuthCallback from '@/pages/AuthCallback';
import { teams } from '@/data/wecData';

const mockNavigate = jest.fn();
let mockLocation = { search: '', hash: '' };
let mockTeamId = '';

const mockToastError = jest.fn();
const mockToastSuccess = jest.fn();
const mockSupabaseFrom = jest.fn();
const mockSupabaseFunctionsInvoke = jest.fn();
const mockExchangeCodeForSession = jest.fn();

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
  useNavigate: () => mockNavigate,
  useLocation: () => mockLocation,
  useParams: () => ({ id: mockTeamId }),
}));

jest.mock('sonner', () => ({
  toast: {
    error: (...args: unknown[]) => mockToastError(...args),
    success: (...args: unknown[]) => mockToastSuccess(...args),
  },
}));

jest.mock('react-toastify', () => ({
  toast: {
    error: jest.fn(),
    success: jest.fn(),
  },
}));

jest.mock('@/contexts/AuthContext', () => ({
  useAuth: () => ({
    user: null,
    profile: null,
    loading: false,
    refreshProfile: jest.fn(),
    signOut: jest.fn(),
  }),
}));

jest.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: (...args: unknown[]) => mockSupabaseFrom(...args),
    functions: {
      invoke: (...args: unknown[]) => mockSupabaseFunctionsInvoke(...args),
    },
    auth: {
      exchangeCodeForSession: (...args: unknown[]) => mockExchangeCodeForSession(...args),
    },
  },
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'dark', setTheme: jest.fn() }),
}));

jest.mock('@/hooks/useTeamProfile', () => ({
  useTeamProfile: () => ({ data: null }),
}));

describe('Unauthenticated user guards (decoupled from AUTH_ENABLED)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockLocation = { search: '', hash: '' };
    mockTeamId = teams[0].id;
    mockExchangeCodeForSession.mockResolvedValue({ error: null });
  });

  it('shows Sign In Required on Settings and hides Danger Zone when signed out', () => {
    render(<SettingsPage />);

    expect(screen.getByText('Sign In Required')).toBeInTheDocument();
    expect(screen.queryByText('Danger Zone')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /delete account/i })).not.toBeInTheDocument();
    expect(mockSupabaseFunctionsInvoke).not.toHaveBeenCalled();
  });

  it('shows Sign In Required on Favorites and does not query favorite_teams when signed out', () => {
    render(<FavoritesPage />);

    expect(screen.getByText('Sign In Required')).toBeInTheDocument();
    expect(mockSupabaseFrom).not.toHaveBeenCalled();
  });

  it('shows sign-in toast without crashing when clicking Add to Favorites on TeamProfile while signed out', () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    render(
      <QueryClientProvider client={queryClient}>
        <TeamProfile />
      </QueryClientProvider>,
    );

    const favoriteButton = screen.getByRole('button', { name: /add to favorites/i });
    expect(() => fireEvent.click(favoriteButton)).not.toThrow();
    expect(mockToastError).toHaveBeenCalledWith('Please sign in to add favorites');
  });

  it('redirects unsafe next query params in AuthCallback to /', async () => {
    mockLocation = { search: '?next=//evil.com', hash: '' };
    render(<AuthCallback />);

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/', { replace: true });
    });
  });

  it('redirects safe relative next query params in AuthCallback after code exchange', async () => {
    mockLocation = { search: '?code=abc123&next=/settings', hash: '' };
    render(<AuthCallback />);

    await waitFor(() => {
      expect(mockExchangeCodeForSession).toHaveBeenCalledWith('abc123');
      expect(mockNavigate).toHaveBeenCalledWith('/settings', { replace: true });
    });
  });
});
