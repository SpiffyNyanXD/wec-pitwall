import { renderHook, act } from '@testing-library/react';
import * as dateFnsTz from 'date-fns-tz';
import { useTimezone } from '@/hooks/useTimezone';

jest.mock('date-fns-tz', () => {
  const actual = jest.requireActual('date-fns-tz');
  return {
    ...actual,
    formatInTimeZone: jest.fn((...args: Parameters<typeof actual.formatInTimeZone>) =>
      actual.formatInTimeZone(...args)
    ),
    toDate: jest.fn((...args: Parameters<typeof actual.toDate>) =>
      actual.toDate(...args)
    ),
  };
});

describe('useTimezone', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.clearAllMocks();
  });

  it('memoizes getTargetTimezone and avoids repeated Intl.DateTimeFormat calls', () => {
    const intlSpy = jest.spyOn(Intl, 'DateTimeFormat');

    const { result, rerender } = renderHook(() => useTimezone());
    const initialFn = result.current.getTargetTimezone;
    const firstTz = result.current.getTargetTimezone();

    rerender();
    const secondTz = result.current.getTargetTimezone();

    expect(result.current.getTargetTimezone).toBe(initialFn);
    expect(secondTz).toBe(firstTz);
    expect(intlSpy).toHaveBeenCalledTimes(1);

    intlSpy.mockRestore();
  });

  it('caches convertTime results for identical inputs and reuses the function reference', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const { result, rerender } = renderHook(() => useTimezone());
    const initialConvert = result.current.convertTime;

    const first = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    const second = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');

    rerender();
    const third = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');

    expect(result.current.convertTime).toBe(initialConvert);
    expect(first).toBe('14:00');
    expect(second).toBe(first);
    expect(third).toBe(first);
    expect(dateFnsTz.toDate).toHaveBeenCalledTimes(1);
    expect(dateFnsTz.formatInTimeZone).toHaveBeenCalledTimes(1);
  });

  it('recomputes convertTime when timezone preference changes', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const { result } = renderHook(() => useTimezone());

    const utcTime = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    expect(utcTime).toBe('14:00');
    expect(dateFnsTz.formatInTimeZone).toHaveBeenCalledTimes(1);

    act(() => {
      result.current.setTimezone('Asia/Tokyo');
    });

    const tokyoTime = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    expect(tokyoTime).toBe('23:00');
    expect(dateFnsTz.formatInTimeZone).toHaveBeenCalledTimes(2);

    // Calling again with Asia/Tokyo hits the cache
    const tokyoTimeAgain = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    expect(tokyoTimeAgain).toBe('23:00');
    expect(dateFnsTz.formatInTimeZone).toHaveBeenCalledTimes(2);
  });
});
