import { renderHook, act } from '@testing-library/react';
import * as dateFnsTz from 'date-fns-tz';
import { useTimezone, clearTimezoneConversionCache } from '@/hooks/useTimezone';

jest.mock('date-fns-tz', () => {
  const actual = jest.requireActual('date-fns-tz');
  return {
    ...actual,
    formatInTimeZone: jest.fn((...args: Parameters<typeof actual.formatInTimeZone>) =>
      actual.formatInTimeZone(...args)
    ),
  };
});

const mockedFormatInTimeZone = dateFnsTz.formatInTimeZone as jest.Mock;

describe('useTimezone', () => {
  beforeEach(() => {
    localStorage.clear();
    clearTimezoneConversionCache();
    mockedFormatInTimeZone.mockClear();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('resolves browser timezone once when timezone is auto', () => {
    const intlSpy = jest.spyOn(Intl, 'DateTimeFormat');

    const { result } = renderHook(() => useTimezone());

    const tz1 = result.current.getTargetTimezone();
    const tz2 = result.current.getTargetTimezone();
    const tz3 = result.current.getTargetTimezone();

    expect(tz1).toBe(tz2);
    expect(tz2).toBe(tz3);
    expect(intlSpy).toHaveBeenCalledTimes(1);
  });

  it('caches convertTime results so formatInTimeZone is only called once per unique key', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const { result } = renderHook(() => useTimezone());

    const first = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    const second = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    const third = result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');

    expect(first).toBe('14:00');
    expect(second).toBe('14:00');
    expect(third).toBe('14:00');
    expect(mockedFormatInTimeZone).toHaveBeenCalledTimes(1);
  });

  it('updates formatted output immediately when timezone changes', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const { result } = renderHook(() => useTimezone());

    expect(result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe')).toBe('14:00');

    act(() => {
      result.current.setTimezone('Asia/Tokyo');
    });

    expect(result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe')).toBe('23:00');
    expect(mockedFormatInTimeZone).toHaveBeenCalledTimes(2);
  });

  it('includes timeFormat in the cache key so 12h and 24h do not collide', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const firstHook = renderHook(() => useTimezone());
    const result24h = firstHook.result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    expect(result24h).toBe('14:00');
    firstHook.unmount();

    localStorage.setItem('wec-time-format', '12h');
    const secondHook = renderHook(() => useTimezone());
    const result12h = secondHook.result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe');
    expect(result12h).toBe('02:00 PM');
    expect(mockedFormatInTimeZone).toHaveBeenCalledTimes(2);
  });

  it('returns stable getTargetTimezone and convertTime references across re-renders', () => {
    localStorage.setItem('wec-timezone', 'UTC');

    const { result, rerender } = renderHook(() => useTimezone());

    const initialGetTargetTimezone = result.current.getTargetTimezone;
    const initialConvertTime = result.current.convertTime;

    rerender();

    expect(result.current.getTargetTimezone).toBe(initialGetTargetTimezone);
    expect(result.current.convertTime).toBe(initialConvertTime);
  });
});
