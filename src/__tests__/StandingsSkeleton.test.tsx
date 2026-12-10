import React from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Championship from '@/pages/Championship';
import Standings from '@/pages/Standings';
import * as useWecData from '@/hooks/useWecData';

jest.mock('react-router-dom', () => ({
  Link: ({ children, to, ...props }: { children: React.ReactNode; to: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={to} {...props}>{children}</a>
  ),
}));
jest.mock('@/hooks/useWecData', () => ({
  useHypercarDriversStandings: jest.fn(),
  useHypercarManufacturersStandings: jest.fn(),
  useLmgt3DriversStandings: jest.fn(),
  useLmgt3TeamsStandings: jest.fn(),
  useSeasonDrivers: jest.fn(),
  useRaces: jest.fn(),
  useSeasonStats: jest.fn(),
  useCarSeasonStats: jest.fn(),
}));
jest.mock('@/components/SEOHead', () => ({
  __esModule: true,
  default: () => null,
}));
jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));
jest.mock('@/components/AuthGate', () => ({
  AuthGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mockedUseWecData = useWecData as jest.Mocked<typeof useWecData>;

function setupMocks({
  hcDrivers = [],
  hcDriversLoading = false,
  hcMfg = [],
  hcMfgLoading = false,
  lmgt3Drivers = [],
  lmgt3DriversLoading = false,
  lmgt3Teams = [],
  lmgt3TeamsLoading = false,
}: {
  hcDrivers?: Record<string, unknown>[];
  hcDriversLoading?: boolean;
  hcMfg?: Record<string, unknown>[];
  hcMfgLoading?: boolean;
  lmgt3Drivers?: Record<string, unknown>[];
  lmgt3DriversLoading?: boolean;
  lmgt3Teams?: Record<string, unknown>[];
  lmgt3TeamsLoading?: boolean;
} = {}) {
  mockedUseWecData.useHypercarDriversStandings.mockImplementation((seasonId) => ({
    data: seasonId ? hcDrivers : [],
    loading: seasonId ? hcDriversLoading : false,
    error: null,
  }));
  mockedUseWecData.useHypercarManufacturersStandings.mockImplementation((seasonId) => ({
    data: seasonId ? hcMfg : [],
    loading: seasonId ? hcMfgLoading : false,
    error: null,
  }));
  mockedUseWecData.useLmgt3DriversStandings.mockImplementation((seasonId) => ({
    data: seasonId ? lmgt3Drivers : [],
    loading: seasonId ? lmgt3DriversLoading : false,
    error: null,
  }));
  mockedUseWecData.useLmgt3TeamsStandings.mockImplementation((seasonId) => ({
    data: seasonId ? lmgt3Teams : [],
    loading: seasonId ? lmgt3TeamsLoading : false,
    error: null,
  }));
  mockedUseWecData.useSeasonDrivers.mockReturnValue({
    data: { '51': 'A. Pier Guidi / J. Calado', '92': 'K. Bachler / A. Malykhin' },
    loading: false,
    error: null,
  });
  mockedUseWecData.useRaces.mockReturnValue({
    data: [],
    loading: false,
    error: null,
  });
  mockedUseWecData.useSeasonStats.mockReturnValue({
    data: null,
    loading: false,
  });
  mockedUseWecData.useCarSeasonStats.mockReturnValue({
    data: [],
    loading: false,
    error: null,
  });
}

beforeAll(() => {
  // Polyfills required by Radix Select in jsdom
  if (!Element.prototype.hasPointerCapture) {
    Element.prototype.hasPointerCapture = () => false;
  }
  if (!Element.prototype.setPointerCapture) {
    Element.prototype.setPointerCapture = () => {};
  }
  if (!Element.prototype.releasePointerCapture) {
    Element.prototype.releasePointerCapture = () => {};
  }
  if (!Element.prototype.scrollIntoView) {
    Element.prototype.scrollIntoView = () => {};
  }
});

beforeEach(() => {
  jest.clearAllMocks();
});

describe('Championship loading skeletons', () => {
  it('renders 8 height-matched skeleton rows in each table and mounts LMGT3 card while loading', () => {
    setupMocks({
      hcDriversLoading: true,
      hcMfgLoading: true,
      lmgt3DriversLoading: true,
    });

    const { container } = render(<Championship />);

    expect(screen.getByText('Manufacturers Championship')).toBeInTheDocument();
    expect(screen.getByText('Hypercar Drivers Championship')).toBeInTheDocument();
    expect(screen.getByText('LMGT3 Drivers Championship')).toBeInTheDocument();

    const busyContainers = container.querySelectorAll('[aria-busy="true"]');
    expect(busyContainers).toHaveLength(3);
    busyContainers.forEach((busyEl) => {
      const skeletonRows = busyEl.querySelectorAll('[aria-hidden="true"]');
      expect(skeletonRows).toHaveLength(8);
    });
  });

  it('renders loaded 2026 standings without skeleton placeholders', () => {
    setupMocks({
      hcMfg: [{ manufacturer: 'Ferrari', position: 1, total_points: 65 }],
      hcDrivers: [{ car_number: '51', manufacturer: 'Ferrari', team_name: 'Ferrari AF Corse', position: 1, total_points: 38 }],
      lmgt3Drivers: [{ car_number: '92', team_name: 'Manthey PureRxcing', position: 1, total_points: 32 }],
    });

    const { container } = render(<Championship />);

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.getByText('Ferrari')).toBeInTheDocument();
    expect(screen.getByText(/#51 Ferrari/)).toBeInTheDocument();
    expect(screen.getByText(/#92 Manthey PureRxcing/)).toBeInTheDocument();
  });

  it('hides LMGT3 card and removes skeletons when 2026 data is empty after loading completes', () => {
    setupMocks({
      hcDrivers: [],
      hcMfg: [],
      lmgt3Drivers: [],
      hcDriversLoading: false,
      hcMfgLoading: false,
      lmgt3DriversLoading: false,
    });

    const { container } = render(<Championship />);

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.queryByText('LMGT3 Drivers Championship')).not.toBeInTheDocument();
  });

  it('does not render skeletons on historic seasons (2025)', async () => {
    const user = userEvent.setup();
    setupMocks({
      hcDriversLoading: true,
      hcMfgLoading: true,
      lmgt3DriversLoading: true,
    });

    const { container } = render(<Championship />);

    await user.click(screen.getByRole('tab', { name: '2025' }));

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.getByText('Final Manufacturer Standings')).toBeInTheDocument();
    expect(screen.getByText('Final Driver Standings')).toBeInTheDocument();
    expect(screen.queryByText('LMGT3 Drivers Championship')).not.toBeInTheDocument();
  });
});

describe('Standings loading skeletons', () => {
  it('renders skeleton rows while 2026 queries load instead of StandingsEmptyState', async () => {
    const user = userEvent.setup();
    setupMocks({
      hcDriversLoading: true,
      hcMfgLoading: true,
      lmgt3DriversLoading: true,
      lmgt3TeamsLoading: true,
    });

    const { container } = render(<Standings />);

    expect(screen.queryByText(/Season in progress — standings will update/)).not.toBeInTheDocument();

    const busyContainers = container.querySelectorAll('[aria-busy="true"]');
    expect(busyContainers).toHaveLength(2);
    busyContainers.forEach((busyEl) => {
      expect(busyEl.querySelectorAll('[aria-hidden="true"]')).toHaveLength(8);
    });

    // Switch to Manufacturers tab and verify skeleton renders there too
    await user.click(screen.getByRole('tab', { name: /Manufacturers/i }));
    const mfgBusyContainers = container.querySelectorAll('[aria-busy="true"]');
    expect(mfgBusyContainers).toHaveLength(2);
    mfgBusyContainers.forEach((busyEl) => {
      expect(busyEl.querySelectorAll('[aria-hidden="true"]')).toHaveLength(8);
    });

    // Switch to LMGT3 Teams tab and verify skeleton renders there too
    await user.click(screen.getByRole('tab', { name: /Teams/i }));
    const teamsBusyContainers = container.querySelectorAll('[aria-busy="true"]');
    expect(teamsBusyContainers).toHaveLength(2);
    teamsBusyContainers.forEach((busyEl) => {
      expect(busyEl.querySelectorAll('[aria-hidden="true"]')).toHaveLength(8);
    });
  });

  it('renders loaded 2026 standings rows without skeleton placeholders', () => {
    setupMocks({
      hcDrivers: [{ car_number: '51', manufacturer: 'Ferrari', team_name: 'Ferrari AF Corse', position: 1, total_points: 38 }],
      hcMfg: [{ manufacturer: 'Ferrari', position: 1, total_points: 65 }],
      lmgt3Drivers: [{ car_number: '92', team_name: 'Manthey PureRxcing', position: 1, total_points: 32 }],
      lmgt3Teams: [{ car_number: '92', team_name: 'Manthey PureRxcing', position: 1, total_points: 32 }],
    });

    const { container } = render(<Standings />);

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.getByText('Ferrari AF Corse')).toBeInTheDocument();
    expect(screen.getByText('Manthey PureRxcing')).toBeInTheDocument();
  });

  it('falls back to StandingsEmptyState when loading finishes with empty data', () => {
    setupMocks({
      hcDrivers: [],
      hcMfg: [],
      lmgt3Drivers: [],
      lmgt3Teams: [],
      hcDriversLoading: false,
      hcMfgLoading: false,
      lmgt3DriversLoading: false,
      lmgt3TeamsLoading: false,
    });

    const { container } = render(<Standings />);

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    const emptyMessages = screen.getAllByText('Season in progress — standings will update after each round.');
    expect(emptyMessages.length).toBeGreaterThanOrEqual(2);
  });

  it('does not render skeletons for historic seasons (2025)', async () => {
    const user = userEvent.setup();
    setupMocks({
      hcDriversLoading: true,
      hcMfgLoading: true,
      lmgt3DriversLoading: true,
      lmgt3TeamsLoading: true,
    });

    const { container } = render(<Standings />);

    const seasonSelect = screen.getByRole('combobox');
    await user.click(seasonSelect);
    const listbox = screen.getByRole('listbox');
    await user.click(within(listbox).getByRole('option', { name: '2025' }));

    expect(container.querySelectorAll('[aria-busy="true"]')).toHaveLength(0);
    expect(screen.getByText('2025 FIA World Endurance Championship')).toBeInTheDocument();
  });
});
