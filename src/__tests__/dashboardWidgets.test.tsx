import React from 'react';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, ...props }: { to: string; children: React.ReactNode }) => (
    <a href={to} {...props}>{children}</a>
  ),
  useNavigate: () => jest.fn(),
}));

// Mock hooks used by dashboard widgets
const mockUseActiveSeasonId = jest.fn();
const mockUseRaces = jest.fn();

jest.mock('@/hooks/useWecData', () => ({
  useActiveSeasonId: () => mockUseActiveSeasonId(),
  useRaces: (seasonId: string | null) => mockUseRaces(seasonId),
}));

jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ user: null }),
}));

jest.mock('@/hooks/useTimezone', () => ({
  useTimezone: () => ({
    convertTime: (_date: string, time: string) => time,
  }),
}));

jest.mock('@/lib/featureFlags', () => ({
  AUTH_ENABLED: false,
}));

// Track dynamic imports of season modules
const mock2025StandingsLoader = jest.fn();
const mock2025RacesLoader = jest.fn();
const mock2026RacesLoader = jest.fn();

jest.mock('@/data/seasons/2025Standings', () => {
  mock2025StandingsLoader();
  return jest.requireActual('@/data/seasons/2025Standings');
});

jest.mock('@/data/seasons/2025Races', () => {
  mock2025RacesLoader();
  return jest.requireActual('@/data/seasons/2025Races');
});

jest.mock('@/data/seasons/2026Races', () => {
  mock2026RacesLoader();
  return jest.requireActual('@/data/seasons/2026Races');
});

import StandingsWidget from '@/components/widgets/StandingsWidget';
import CountdownWidget from '@/components/widgets/CountdownWidget';
import CalendarWidget from '@/components/widgets/CalendarWidget';

const renderWithRouter = (ui: React.ReactElement) => render(ui);

describe('Dashboard Widgets — Lazy Season Data & Fallbacks', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('StandingsWidget', () => {
    it('renders 2026 Hypercar entries immediately without loading 2025 data, and loads 2025 on click', async () => {
      renderWithRouter(<StandingsWidget />);

      // 2026 default entries are rendered immediately
      expect(screen.getByText('Round 2 / 8')).toBeInTheDocument();
      expect(screen.getByText('#20')).toBeInTheDocument();
      expect(mock2025StandingsLoader).not.toHaveBeenCalled();

      // Switch to 2025 triggers dynamic import and renders 2025 season data
      fireEvent.click(screen.getByRole('button', { name: '2025' }));

      await waitFor(() => {
        expect(screen.getByText('2025 Season Complete')).toBeInTheDocument();
        expect(screen.getByText('#51')).toBeInTheDocument();
      });
    });
  });

  describe('CountdownWidget', () => {
    it('renders live Supabase upcoming race without triggering fallback import', () => {
      const futureDate = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      mockUseActiveSeasonId.mockReturnValue({ seasonId: 'season-2026', loading: false });
      mockUseRaces.mockReturnValue({
        data: [
          {
            id: 'live-race-1',
            name: 'Live Test 6 Hours',
            circuit: 'Test Circuit',
            date: futureDate,
            duration: '6 Hours',
            status: 'scheduled',
            flag: '🏁',
          },
        ],
        loading: false,
        error: null,
      });

      renderWithRouter(<CountdownWidget />);

      expect(screen.getByText('Live Test 6 Hours')).toBeInTheDocument();
      expect(mock2026RacesLoader).not.toHaveBeenCalled();
    });

    it('waits while Supabase is loading without importing fallback races', () => {
      mockUseActiveSeasonId.mockReturnValue({ seasonId: null, loading: true });
      mockUseRaces.mockReturnValue({ data: [], loading: false, error: null });

      renderWithRouter(<CountdownWidget />);

      expect(screen.queryByText('No upcoming race is currently scheduled.')).not.toBeInTheDocument();
      expect(mock2026RacesLoader).not.toHaveBeenCalled();
    });

    it('dynamically loads 2026 fallback races when Supabase returns an empty list', async () => {
      mockUseActiveSeasonId.mockReturnValue({ seasonId: 'season-2026', loading: false });
      mockUseRaces.mockReturnValue({ data: [], loading: false, error: null });

      renderWithRouter(<CountdownWidget />);

      await waitFor(() => {
        // Depending on current date, either an upcoming 2026 race or the last completed 2026 race (Imola) is displayed
        const hasUpcoming = screen.queryByText('Next Race');
        const hasCompleted = screen.queryByText(/Last Race: 6 Hours of Imola/i);
        expect(hasUpcoming || hasCompleted).toBeTruthy();
      });
    });
  });

  describe('CalendarWidget', () => {
    it('renders live Supabase races without triggering fallback import', () => {
      mockUseActiveSeasonId.mockReturnValue({ seasonId: 'season-2026', loading: false });
      mockUseRaces.mockReturnValue({
        data: [
          {
            id: 'live-imola',
            name: 'Live 6 Hours of Imola',
            circuit: 'Imola Circuit',
            date: '2026-04-19',
            duration: '6 Hours',
            duration_hours: 6,
            status: 'completed',
            flag: '🇮🇹',
            season: 2026,
          },
        ],
        loading: false,
        error: null,
      });

      renderWithRouter(<CalendarWidget />);

      expect(screen.getByText('2026 Calendar')).toBeInTheDocument();
      expect(screen.getByText('Live 6 Hours of Imola')).toBeInTheDocument();
      expect(mock2025RacesLoader).not.toHaveBeenCalled();
    });

    it('waits while Supabase is loading without importing fallback races', () => {
      mockUseActiveSeasonId.mockReturnValue({ seasonId: null, loading: true });
      mockUseRaces.mockReturnValue({ data: [], loading: false, error: null });

      renderWithRouter(<CalendarWidget />);

      expect(screen.queryByText('2025 Calendar')).not.toBeInTheDocument();
      expect(mock2025RacesLoader).not.toHaveBeenCalled();
    });

    it('dynamically loads 2025 fallback races when Supabase returns empty races', async () => {
      mockUseActiveSeasonId.mockReturnValue({ seasonId: 'season-2026', loading: false });
      mockUseRaces.mockReturnValue({ data: [], loading: false, error: null });

      renderWithRouter(<CalendarWidget />);

      await waitFor(() => {
        expect(screen.getByText('2025 Calendar')).toBeInTheDocument();
        expect(screen.getByText('Qatar 1812 km')).toBeInTheDocument();
      });
    });
  });
});
