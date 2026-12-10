import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Championship from '@/pages/Championship';
import { standings2024, standings2025 } from '@/data/wecData';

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

jest.mock('framer-motion', () => ({
  motion: {
    div: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
      <div {...props}>{children}</div>
    ),
  },
}));

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

const mockHcMfg = [
  { position: 1, manufacturer: 'Ferrari', total_points: 68 },
  { position: 2, manufacturer: 'Toyota', total_points: 45 },
  { position: 2, manufacturer: 'BMW', total_points: 45 },
];

const mockHcDrivers = [
  { position: 1, car_number: '51', manufacturer: 'Ferrari', team_name: 'Ferrari AF Corse', total_points: 50 },
  { position: 2, car_number: '7', manufacturer: 'Toyota', team_name: 'Toyota Gazoo Racing', total_points: 36 },
];

const mockLmgt3Drivers = [
  { position: 1, car_number: '21', team_name: 'Vista AF Corse', total_points: 44 },
];

const mockDriverNamesMap: Record<string, string> = {
  '51': 'Pier Guidi / Calado / Giovinazzi',
  '21': 'Heriau / Mann / Rovera',
};

const mockRaces = [
  { id: 'r1', status: 'postponed' },
  { id: 'r2', status: 'completed' },
  { id: 'r3', status: 'completed' },
  { id: 'r4', status: 'scheduled' },
  { id: 'r5', status: 'scheduled' },
  { id: 'r6', status: 'scheduled' },
  { id: 'r7', status: 'scheduled' },
  { id: 'r8', status: 'scheduled' },
];

describe('Championship page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockUseHypercarManufacturersStandings.mockReturnValue({ data: mockHcMfg, loading: false, error: null });
    mockUseHypercarDriversStandings.mockReturnValue({ data: mockHcDrivers, loading: false, error: null });
    mockUseLmgt3DriversStandings.mockReturnValue({ data: mockLmgt3Drivers, loading: false, error: null });
    mockUseSeasonDrivers.mockReturnValue({ data: mockDriverNamesMap, loading: false, error: null });
    mockUseRaces.mockReturnValue({ data: mockRaces, loading: false, error: null });
  });

  it('never calls unused hooks useLmgt3TeamsStandings, useSeasonStats, or useCarSeasonStats', async () => {
    const user = userEvent.setup();
    render(<Championship />);

    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();

    expect(mockUseHypercarDriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseLmgt3DriversStandings).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseSeasonDrivers).toHaveBeenCalledWith(SEASON_2026_ID);
    expect(mockUseRaces).toHaveBeenCalledWith(SEASON_2026_ID);

    await user.click(screen.getByRole('tab', { name: '2025' }));
    await user.click(screen.getByRole('tab', { name: '2024' }));

    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();
  });

  it('renders 2026 standings tables and completed rounds counter', () => {
    render(<Championship />);

    expect(screen.getByText('Manufacturers Championship')).toBeInTheDocument();
    expect(screen.getByText('Ferrari')).toBeInTheDocument();
    expect(screen.getByText('68')).toBeInTheDocument();
    expect(screen.getAllByText('TIE')).toHaveLength(2);

    expect(screen.getByText('Hypercar Drivers Championship')).toBeInTheDocument();
    expect(screen.getByText('#51 Ferrari — Pier Guidi / Calado / Giovinazzi')).toBeInTheDocument();
    expect(screen.getByText('#7 Toyota — Toyota Gazoo Racing')).toBeInTheDocument();

    expect(screen.getByText('LMGT3 Drivers Championship')).toBeInTheDocument();
    expect(screen.getByText('#21 Vista AF Corse — Heriau / Mann / Rovera')).toBeInTheDocument();
    expect(screen.getByText('44')).toBeInTheDocument();

    expect(screen.getByText('After Round 2')).toBeInTheDocument();
    expect(screen.getByText('2 of 8 rounds completed')).toBeInTheDocument();
  });

  it('renders 2025 and 2024 standings and gates 2026 hooks on is2026', async () => {
    const user = userEvent.setup();
    render(<Championship />);

    await user.click(screen.getByRole('tab', { name: '2025' }));

    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseRaces).toHaveBeenLastCalledWith(null);

    expect(screen.getByText('Final Manufacturer Standings')).toBeInTheDocument();
    expect(screen.getByText('Final Driver Standings')).toBeInTheDocument();
    expect(screen.queryByText('LMGT3 Drivers Championship')).not.toBeInTheDocument();
    expect(screen.getByText(standings2025.hypercars.manufacturers[0].manufacturer)).toBeInTheDocument();
    expect(screen.getByText(standings2025.hypercars.drivers[0].drivers)).toBeInTheDocument();
    expect(screen.getByText('Rounds 5–8 data will be available after each race.')).toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '2024' }));

    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseRaces).toHaveBeenLastCalledWith(null);

    expect(screen.getByText(standings2024.hypercars.manufacturers[0].manufacturer)).toBeInTheDocument();
    expect(screen.getByText(standings2024.hypercars.drivers[0].drivers)).toBeInTheDocument();
    expect(screen.getByText('Final standings — Season complete.')).toBeInTheDocument();
  });
});
