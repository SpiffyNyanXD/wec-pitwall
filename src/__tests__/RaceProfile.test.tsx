import '@/__mocks__/textEncoder';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import RaceProfile from '@/pages/RaceProfile';

const mockUseActiveSeasonId = jest.fn();
const mockUseRaces = jest.fn();

jest.mock('@/components/Header', () => ({
  __esModule: true,
  default: () => <header data-testid="mock-header" />,
}));

jest.mock('@/hooks/useWecData', () => ({
  useActiveSeasonId: () => mockUseActiveSeasonId(),
  useRaces: (seasonId: string | null) => mockUseRaces(seasonId),
}));

jest.mock('@/hooks/useTimezone', () => ({
  useTimezone: () => ({
    convertTime: (_date: string, time: string) => time,
  }),
}));

const renderRaceRoute = (initialEntry: string) =>
  render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/race/:id" element={<RaceProfile />} />
      </Routes>
    </MemoryRouter>
  );

describe('RaceProfile page', () => {
  beforeEach(() => {
    document.title = '';
    mockUseActiveSeasonId.mockReset();
    mockUseRaces.mockReset();
  });

  it('renders a 2026 race profile when visited via Supabase UUID', () => {
    const imolaUuid = '20000001-0000-0000-0000-000000000002';
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: 'season-2026-uuid',
      loading: false,
    });
    mockUseRaces.mockReturnValue({
      data: [
        {
          id: imolaUuid,
          name: '6 Hours of Imola',
          circuit: 'Autodromo Enzo e Dino Ferrari',
          country_code: 'IT',
          scheduled_date: '2026-04-19',
          date: '2026-04-19',
          duration_hours: 6,
          duration: '6 Hours',
          status: 'completed',
          flag: '🇮🇹',
          round_number: 2,
          winner: 'Toyota #8',
          winningTeam: 'Toyota Gazoo Racing',
        },
      ],
      loading: false,
      error: null,
    });

    renderRaceRoute(`/race/${imolaUuid}`);

    expect(screen.getByRole('heading', { name: '6 Hours of Imola' })).toBeInTheDocument();
    expect(screen.getByText('Round 2')).toBeInTheDocument();
    expect(screen.getByText('2026 Season')).toBeInTheDocument();
    expect(screen.getByText('Done')).toBeInTheDocument();
    expect(screen.getByText('Full Race Results — All Classes')).toBeInTheDocument();
    expect(document.title).toBe('6 Hours of Imola | Races | WEC Pitwall');
  });

  it('shows a loading skeleton while active-season races are loading for an unresolved UUID', () => {
    const spaUuid = '20000001-0000-0000-0000-000000000003';
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: 'season-2026-uuid',
      loading: false,
    });
    mockUseRaces.mockReturnValue({
      data: [],
      loading: true,
      error: null,
    });

    renderRaceRoute(`/race/${spaUuid}`);

    expect(screen.getByLabelText('Loading race profile')).toBeInTheDocument();
    expect(screen.queryByText('Off the Racing Line')).not.toBeInTheDocument();
  });

  it('renders postponed races with null round cleanly', () => {
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: null,
      loading: false,
    });
    mockUseRaces.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    });

    renderRaceRoute('/race/2026-1');

    expect(screen.getByRole('heading', { name: 'Qatar 1812 km' })).toBeInTheDocument();
    expect(screen.getByText('Postponed — TBC')).toBeInTheDocument();
    expect(screen.getByText('Postponed')).toBeInTheDocument();
  });

  it('renders NotFound for an invalid race ID after loading finishes', () => {
    mockUseActiveSeasonId.mockReturnValue({
      seasonId: 'season-2026-uuid',
      loading: false,
    });
    mockUseRaces.mockReturnValue({
      data: [],
      loading: false,
      error: null,
    });

    renderRaceRoute('/race/does-not-exist');

    expect(screen.getByText('404')).toBeInTheDocument();
    expect(screen.getByText('Off the Racing Line')).toBeInTheDocument();
    expect(document.title).toBe('Page Not Found | WEC Pitwall');
  });
});
