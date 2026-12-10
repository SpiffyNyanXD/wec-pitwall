import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Standings from '@/pages/Standings';

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>{children}</a>
  ),
}));

const mockUseHypercarDriversStandings = jest.fn();
const mockUseHypercarManufacturersStandings = jest.fn();
const mockUseLmgt3DriversStandings = jest.fn();
const mockUseLmgt3TeamsStandings = jest.fn();

jest.mock('@/hooks/useWecData', () => ({
  useHypercarDriversStandings: (...args: unknown[]) => mockUseHypercarDriversStandings(...args),
  useHypercarManufacturersStandings: (...args: unknown[]) => mockUseHypercarManufacturersStandings(...args),
  useLmgt3DriversStandings: (...args: unknown[]) => mockUseLmgt3DriversStandings(...args),
  useLmgt3TeamsStandings: (...args: unknown[]) => mockUseLmgt3TeamsStandings(...args),
}));

jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="header" />,
}));

jest.mock('@/components/AuthGate', () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

function renderStandings() {
  return render(<Standings />);
}

describe('Standings page lazy tab queries', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseHypercarDriversStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseHypercarManufacturersStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseLmgt3DriversStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseLmgt3TeamsStandings.mockReturnValue({ data: [], loading: false, error: null });
  });

  it('defers hidden manufacturers and LMGT3 teams queries until those tabs are selected', async () => {
    const user = userEvent.setup();
    renderStandings();

    // Initial mount: only visible Drivers tabs should be enabled
    expect(mockUseHypercarDriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseLmgt3DriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenCalledWith(null);
    expect(mockUseLmgt3TeamsStandings).toHaveBeenCalledWith(null);

    // Select Hypercar Manufacturers tab
    await user.click(screen.getByRole('tab', { name: /Manufacturers/i }));
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(SEASON_2026_ID);
    expect(mockUseLmgt3TeamsStandings).toHaveBeenLastCalledWith(null);

    // Select LMGT3 Teams tab
    await user.click(screen.getByRole('tab', { name: /Teams/i }));
    expect(mockUseLmgt3TeamsStandings).toHaveBeenLastCalledWith(SEASON_2026_ID);
  });

  it('shows a loading state instead of StandingsEmptyState while lazy tabs are fetching', async () => {
    const user = userEvent.setup();
    mockUseHypercarManufacturersStandings.mockImplementation((seasonId: string | null) => ({
      data: [],
      loading: Boolean(seasonId),
      error: null,
    }));
    mockUseLmgt3TeamsStandings.mockImplementation((seasonId: string | null) => ({
      data: [],
      loading: Boolean(seasonId),
      error: null,
    }));

    renderStandings();

    await user.click(screen.getByRole('tab', { name: /Manufacturers/i }));
    expect(screen.getByRole('status', { name: /Loading manufacturers standings/i })).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: /Teams/i }));
    expect(screen.getByRole('status', { name: /Loading LMGT3 teams standings/i })).toBeInTheDocument();
  });
});
