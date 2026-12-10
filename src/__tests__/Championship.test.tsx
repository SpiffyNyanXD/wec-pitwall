import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const mockUseHypercarDriversStandings = jest.fn(() => ({ data: [], loading: false, error: null }));
const mockUseHypercarManufacturersStandings = jest.fn(() => ({ data: [], loading: false, error: null }));
const mockUseLmgt3DriversStandings = jest.fn(() => ({ data: [], loading: false, error: null }));
const mockUseLmgt3TeamsStandings = jest.fn(() => ({ data: [], loading: false, error: null }));
const mockUseSeasonDrivers = jest.fn(() => ({ data: {}, loading: false, error: null }));
const mockUseRaces = jest.fn(() => ({ data: [], loading: false, error: null }));
const mockUseSeasonStats = jest.fn(() => ({ data: null, loading: false }));
const mockUseCarSeasonStats = jest.fn(() => ({ data: [], loading: false, error: null }));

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
  default: () => <header />,
}));

jest.mock('@/components/AuthGate', () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/components/charts/ManufacturerProgressionChart', () => ({
  __esModule: true,
  default: () => null,
}));

import Championship from '@/pages/Championship';

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

describe('Championship page query gating', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('does not invoke discarded hooks on 2026 tab and gates useSeasonDrivers on 2025 and 2024 tabs', async () => {
    const user = userEvent.setup();
    render(<Championship />);

    // Initial 2026 tab: discarded hooks are never called
    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();

    // Active 2026 tab calls the 5 active hooks with SEASON_2026_ID
    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(SEASON_2026_ID);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(SEASON_2026_ID);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(SEASON_2026_ID);
    expect(mockUseSeasonDrivers).toHaveBeenLastCalledWith(SEASON_2026_ID);
    expect(mockUseRaces).toHaveBeenLastCalledWith(SEASON_2026_ID);

    // Switch to 2025 tab: all live hooks receive null
    await user.click(screen.getByRole('tab', { name: '2025' }));
    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseSeasonDrivers).toHaveBeenLastCalledWith(null);
    expect(mockUseRaces).toHaveBeenLastCalledWith(null);

    // Switch to 2024 tab: all live hooks continue to receive null
    await user.click(screen.getByRole('tab', { name: '2024' }));
    expect(mockUseHypercarDriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseHypercarManufacturersStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseLmgt3DriversStandings).toHaveBeenLastCalledWith(null);
    expect(mockUseSeasonDrivers).toHaveBeenLastCalledWith(null);
    expect(mockUseRaces).toHaveBeenLastCalledWith(null);

    // Discarded hooks were still never invoked across all tab switches
    expect(mockUseLmgt3TeamsStandings).not.toHaveBeenCalled();
    expect(mockUseSeasonStats).not.toHaveBeenCalled();
    expect(mockUseCarSeasonStats).not.toHaveBeenCalled();
  });
});
