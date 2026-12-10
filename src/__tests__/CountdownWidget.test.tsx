import type { ReactNode } from 'react';
import { render, screen, act } from '@testing-library/react';
import CountdownWidget from '@/components/widgets/CountdownWidget';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>{children}</a>
  ),
}));

const mockConvertTime = jest.fn((_date: string, time: string) => time);

jest.mock('@/hooks/useTimezone', () => ({
  useTimezone: () => ({
    convertTime: mockConvertTime,
  }),
}));

jest.mock('@/hooks/useWecData', () => ({
  useActiveSeasonId: () => ({ seasonId: 'season-2026', loading: false }),
  useRaces: () => ({
    data: [
      {
        id: 'le-mans-2026',
        name: '24 Hours of Le Mans',
        flag: '🇫🇷',
        circuit: 'Circuit de la Sarthe',
        date: '2026-06-13',
        duration: '24 Hours',
        status: 'scheduled',
        sessions: [
          { type: 'Qualifying', date: '2026-06-11', startTime: '19:00', endTime: '20:00' },
          { type: 'Race', date: '2026-06-13', startTime: '16:00', endTime: '16:00' },
        ],
      },
    ],
  }),
}));

describe('CountdownWidget', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-12T15:59:55'));
    mockConvertTime.mockClear();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('ticks every second inside the isolated timer without re-running session conversions', () => {
    render(<CountdownWidget />);

    expect(screen.getByText('24 Hours of Le Mans')).toBeInTheDocument();
    expect(screen.getByText('05')).toBeInTheDocument();

    // 2 sessions * 2 calls (startTime + endTime) = 4 initial calls
    expect(mockConvertTime).toHaveBeenCalledTimes(4);

    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(screen.getByText('04')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(screen.getByText('02')).toBeInTheDocument();

    // Ticks must not re-render CountdownWidget or re-invoke convertTime
    expect(mockConvertTime).toHaveBeenCalledTimes(4);
  });
});
