import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Championship from '@/pages/Championship';

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

const mockUseHypercarDriversStandings = jest.fn();
const mockUseHypercarManufacturersStandings = jest.fn();
const mockUseLmgt3DriversStandings = jest.fn();
const mockUseLmgt3TeamsStandings = jest.fn();
const mockUseSeasonDrivers = jest.fn();
const mockUseRaces = jest.fn();
const mockUseSeasonStats = jest.fn();
const mockUseCarSeasonStats = jest.fn();

jest.mock('@/hooks/useWecData', () => ({
  useHypercarDriversStandings: (...args: unknown[]) => mockUseHypercarDriversStandings(...args),
  useHypercarManufacturersStandings: (...args: unknown[]) => mockUseHypercarManufacturersStandings(...args),
  useLmgt3DriversStandings: (...args: unknown[]) => mockUseLmgt3DriversStandings(...args),
  useLmgt3TeamsStandings: (...args: unknown[]) => mockUseLmgt3TeamsStandings(...args),
  useSeasonDrivers: (...args: unknown[]) => mockUseSeasonDrivers(...args),
  useRaces: (...args: unknown[]) => mockUseRaces(...args),
  useSeasonStats: (...args: unknown[]) => mockUseSeasonStats(...args),
  useCarSeasonStats: (...args: unknown[]) => mockUseCarSeasonStats(...args),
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

jest.mock('@/components/charts/ManufacturerProgressionChart', () => ({
  __esModule: true,
  default: () => null,
}));

describe('Championship page data hooks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseHypercarDriversStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseHypercarManufacturersStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseLmgt3DriversStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseLmgt3TeamsStandings.mockReturnValue({ data: [], loading: false, error: null });
    mockUseSeasonDrivers.mockReturnValue({ data: {}, loading: false, error: null });
    mockUseRaces.mockReturnValue({ data: [], loading: false, error: null });
    mockUseSeasonStats.mockReturnValue({ data: null, loading: false });
    mockUseCarSeasonStats.mockReturnValue({ data: [], loading: false, error: null });
  });

  it('skips unused hooks and queries only required 2026 hooks on mount', () => {
    render(<Championship />);

    expect(mockUseHypercarDriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseLmgt3DriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseSeasonDrivers).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseRaces).toHaveBeenCalledWith(SEASON_2026_ID);

    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();
  });

  it('disables useSeasonDrivers and useRaces when switching to a non-2026 season', async () => {
    const user = userEvent.setup();
    render(<Championship />);

    await user.click(screen.getByRole('tab', { name: '2025' }));

    expect(mockUseSeasonDrivers).toHaveBeenLastCalledWith(null);
    expect(mockUseRaces).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();
  });
});
