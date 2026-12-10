import type { ReactNode } from 'react';
import { render, screen, act } from '@testing-library/react';
import * as dateFnsTz from 'date-fns-tz';
import CountdownClock from '@/components/CountdownClock';
import CountdownWidget from '@/components/widgets/CountdownWidget';
import { clearTimezoneConversionCache } from '@/hooks/useTimezone';
import { useActiveSeasonId, useRaces } from '@/hooks/useWecData';

jest.mock('react-router-dom', () => ({
  Link: ({ to, children, className }: { to: string; children: ReactNode; className?: string }) => (
    <a href={to} className={className}>
      {children}
    </a>
  ),
}));

jest.mock('date-fns-tz', () => {
  const actual = jest.requireActual('date-fns-tz');
  return {
    ...actual,
    formatInTimeZone: jest.fn((...args: Parameters<typeof actual.formatInTimeZone>) =>
      actual.formatInTimeZone(...args)
    ),
  };
});

jest.mock('@/hooks/useWecData', () => ({
  useActiveSeasonId: jest.fn(),
  useRaces: jest.fn(),
}));

const mockedUseActiveSeasonId = useActiveSeasonId as jest.Mock;
const mockedUseRaces = useRaces as jest.Mock;
const mockedFormatInTimeZone = dateFnsTz.formatInTimeZone as jest.Mock;

const setDocumentHidden = (hidden: boolean) => {
  Object.defineProperty(document, 'hidden', {
    configurable: true,
    get: () => hidden,
  });
};

describe('CountdownClock', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-01T12:00:00Z'));
    setDocumentHidden(false);
    localStorage.clear();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
    setDocumentHidden(false);
  });

  it('preserves TimeBlock DOM node identity across 10 simulated seconds without re-rendering parent', () => {
    const targetTimeMs = Date.now() + 2 * 24 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000 + 4 * 60 * 1000 + 30 * 1000;
    let parentRenderCount = 0;

    const Parent = () => {
      parentRenderCount += 1;
      return <CountdownClock targetTimeMs={targetTimeMs} variant="primary" />;
    };

    render(<Parent />);

    expect(parentRenderCount).toBe(1);

    const daysLabel = screen.getByText('Days');
    const hoursLabel = screen.getByText('Hours');
    const minsLabel = screen.getByText('Mins');
    const secsLabel = screen.getByText('Secs');
    const secsBlock = secsLabel.parentElement;

    expect(screen.getByText('30')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(10_000);
    });

    // Countdown updated by 10 seconds
    expect(screen.getByText('20')).toBeInTheDocument();

    // Parent did not re-render on any of the 10 ticks
    expect(parentRenderCount).toBe(1);

    // TimeBlock DOM nodes kept exact identity (no remounts)
    expect(screen.getByText('Days')).toBe(daysLabel);
    expect(screen.getByText('Hours')).toBe(hoursLabel);
    expect(screen.getByText('Mins')).toBe(minsLabel);
    expect(screen.getByText('Secs')).toBe(secsLabel);
    expect(screen.getByText('Secs').parentElement).toBe(secsBlock);
  });

  it('pauses interval ticks when document is hidden and recalculates immediately on visibilitychange', () => {
    const targetTimeMs = Date.now() + 60_000;
    const setIntervalSpy = jest.spyOn(global, 'setInterval');
    const clearIntervalSpy = jest.spyOn(global, 'clearInterval');

    render(<CountdownClock targetTimeMs={targetTimeMs} variant="gold" />);

    expect(screen.getByText('01')).toBeInTheDocument(); // 1 min
    expect(setIntervalSpy).toHaveBeenCalledTimes(1);

    // Hide the tab
    setDocumentHidden(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(clearIntervalSpy).toHaveBeenCalledTimes(1);

    // Advance 15 seconds while hidden — no ticks should run
    act(() => {
      jest.advanceTimersByTime(15_000);
    });
    expect(screen.getByText('01')).toBeInTheDocument();

    // Return to visible tab — immediately recalculates to 45s remaining
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(screen.getByText('45')).toBeInTheDocument();
    expect(setIntervalSpy).toHaveBeenCalledTimes(2);

    setIntervalSpy.mockRestore();
    clearIntervalSpy.mockRestore();
  });

  it('clears interval and invokes onExpired once when countdown reaches zero', () => {
    const targetTimeMs = Date.now() + 3_000;
    const onExpired = jest.fn();

    render(
      <CountdownClock
        targetTimeMs={targetTimeMs}
        variant="gold"
        onExpired={onExpired}
        expiredFallback={<div>Race Started</div>}
      />
    );

    expect(screen.getByText('03')).toBeInTheDocument();

    act(() => {
      jest.advanceTimersByTime(3_000);
    });

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Race Started')).toBeInTheDocument();

    // Advancing further should not invoke onExpired again
    act(() => {
      jest.advanceTimersByTime(5_000);
    });
    expect(onExpired).toHaveBeenCalledTimes(1);
  });

  it('immediately expires on visibilitychange if race started while tab was hidden', () => {
    const targetTimeMs = Date.now() + 5_000;
    const onExpired = jest.fn();

    render(
      <CountdownClock
        targetTimeMs={targetTimeMs}
        variant="gold"
        onExpired={onExpired}
        expiredFallback={<div>Race Started</div>}
      />
    );

    setDocumentHidden(true);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    // Advance past race start while hidden
    act(() => {
      jest.advanceTimersByTime(10_000);
    });
    expect(onExpired).not.toHaveBeenCalled();

    // Return to tab — immediately expires and stops interval
    setDocumentHidden(false);
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });

    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Race Started')).toBeInTheDocument();
  });

  it('resets timer and clears expired state when targetTimeMs changes', () => {
    const firstTarget = Date.now() + 2_000;
    const onExpired = jest.fn();

    const { rerender } = render(
      <CountdownClock
        targetTimeMs={firstTarget}
        variant="primary"
        onExpired={onExpired}
        expiredFallback={<div>Expired</div>}
      />
    );

    act(() => {
      jest.advanceTimersByTime(2_000);
    });
    expect(onExpired).toHaveBeenCalledTimes(1);
    expect(screen.getByText('Expired')).toBeInTheDocument();

    // Switch to a new future target
    const secondTarget = Date.now() + 30_000;
    rerender(
      <CountdownClock
        targetTimeMs={secondTarget}
        variant="primary"
        onExpired={onExpired}
        expiredFallback={<div>Expired</div>}
      />
    );

    expect(screen.queryByText('Expired')).not.toBeInTheDocument();
    expect(screen.getByText('30')).toBeInTheDocument();
  });
});

describe('CountdownWidget isolation and race data switching', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-06-01T12:00:00Z'));
    setDocumentHidden(false);
    localStorage.clear();
    clearTimezoneConversionCache();
    mockedFormatInTimeZone.mockClear();
    mockedUseActiveSeasonId.mockReturnValue({ seasonId: 'season-2026', loading: false });
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it('keeps TimeBlock nodes mounted and avoids repeated formatInTimeZone calls across 10 simulated seconds', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    mockedUseRaces.mockReturnValue({
      data: [
        {
          id: '2026-lemans',
          name: '24 Hours of Le Mans',
          flag: '🇫🇷',
          circuit: 'Circuit de la Sarthe',
          date: '2026-06-13',
          duration: '24 Hours',
          status: 'scheduled',
          sessions: [
            { type: 'FP1', date: '2026-06-10', startTime: '14:00', endTime: '17:00' },
            { type: 'Qualifying', date: '2026-06-10', startTime: '19:00', endTime: '20:00' },
            { type: 'Race', date: '2026-06-13', startTime: '16:00', endTime: '16:00' },
          ],
        },
      ],
    });

    render(<CountdownWidget />);

    // 3 sessions * 2 times = 6 lookups, 5 unique keys (Race start & end are both 16:00)
    const initialFormatCalls = mockedFormatInTimeZone.mock.calls.length;
    expect(initialFormatCalls).toBe(5);

    const secsLabel = screen.getByText('Secs');
    const heading = screen.getByText('24 Hours of Le Mans');

    act(() => {
      jest.advanceTimersByTime(10_000);
    });

    // Zero additional formatInTimeZone calls over 10 ticks
    expect(mockedFormatInTimeZone).toHaveBeenCalledTimes(initialFormatCalls);
    // DOM nodes stayed mounted (no remounts)
    expect(screen.getByText('Secs')).toBe(secsLabel);
    expect(screen.getByText('24 Hours of Le Mans')).toBe(heading);
  });

  it('clears stale expired state when switching from static data to database race data', () => {
    // Start with a race whose race session start time is 2 seconds from now
    jest.setSystemTime(new Date('2026-06-13T15:59:58'));
    mockedUseRaces.mockReturnValue({
      data: [
        {
          id: 'static-race',
          name: 'Static Race',
          flag: '🇫🇷',
          circuit: 'Circuit de la Sarthe',
          date: '2026-06-14',
          duration: '6 Hours',
          status: 'scheduled',
          sessions: [
            { type: 'Race', date: '2026-06-13', startTime: '16:00', endTime: '22:00' },
          ],
        },
      ],
    });

    const { rerender } = render(<CountdownWidget />);

    expect(screen.getByText('Static Race')).toBeInTheDocument();

    // Let the first race expire
    act(() => {
      jest.advanceTimersByTime(3_000);
    });
    expect(screen.getByText('2026 Season Coming Soon')).toBeInTheDocument();

    // Now database races load with a future race
    mockedUseRaces.mockReturnValue({
      data: [
        {
          id: 'db-race',
          name: '6 Hours of São Paulo',
          flag: '🇧🇷',
          circuit: 'Interlagos',
          date: '2026-07-12',
          duration: '6 Hours',
          status: 'scheduled',
          sessions: [
            { type: 'Race', date: '2026-07-12', startTime: '11:30', endTime: '17:30' },
          ],
        },
      ],
    });

    rerender(<CountdownWidget />);

    expect(screen.getByText('6 Hours of São Paulo')).toBeInTheDocument();
    expect(screen.getByText('Days')).toBeInTheDocument();
  });
});
