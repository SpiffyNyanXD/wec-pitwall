import { act, renderHook } from '@testing-library/react';
import { useTimeFormat, useTimezone } from '@/hooks/useTimezone';

describe('useTimeFormat', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('defaults to 24h when storage is empty or invalid', () => {
    const { result } = renderHook(() => useTimeFormat());
    expect(result.current.timeFormat).toBe('24h');

    localStorage.setItem('wec-time-format', 'invalid-format');
    const { result: invalidResult } = renderHook(() => useTimeFormat());
    expect(invalidResult.current.timeFormat).toBe('24h');
  });

  it('loads valid saved preference and updates storage on change', () => {
    localStorage.setItem('wec-time-format', '12h');
    const { result } = renderHook(() => useTimeFormat());
    expect(result.current.timeFormat).toBe('12h');

    act(() => {
      result.current.setTimeFormat('24h');
    });

    expect(result.current.timeFormat).toBe('24h');
    expect(localStorage.getItem('wec-time-format')).toBe('24h');
  });

  it('falls back safely when localStorage throws SecurityError', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    const { result } = renderHook(() => useTimeFormat());
    expect(result.current.timeFormat).toBe('24h');

    act(() => {
      result.current.setTimeFormat('12h');
    });
    expect(result.current.timeFormat).toBe('12h');
  });
});

describe('useTimezone', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('defaults to auto when storage is empty or contains an invalid timezone', () => {
    localStorage.setItem('wec-timezone', 'Mars/Olympus');
    const { result } = renderHook(() => useTimezone());
    expect(result.current.timezone).toBe('auto');
  });

  it('loads valid stored timezone and converts circuit times accurately', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '24h');

    const { result } = renderHook(() => useTimezone());
    expect(result.current.timezone).toBe('UTC');
    // Circuit de la Sarthe is Europe/Paris (CEST = UTC+2 in June)
    expect(result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe')).toBe('14:00');
  });

  it('formats converted time in 12h format when configured', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    localStorage.setItem('wec-time-format', '12h');

    const { result } = renderHook(() => useTimezone());
    expect(result.current.convertTime('2026-06-13', '16:00', 'Circuit de la Sarthe')).toBe('02:00 PM');
  });

  it('returns timeStr safely on malformed dates, times, or missing inputs', () => {
    localStorage.setItem('wec-timezone', 'UTC');
    const { result } = renderHook(() => useTimezone());

    expect(result.current.convertTime('', '14:00', 'Circuit de la Sarthe')).toBe('14:00');
    expect(result.current.convertTime('not-a-date', '14:00', 'Circuit de la Sarthe')).toBe('14:00');
    expect(result.current.convertTime('2026-02-30', '14:00', 'Circuit de la Sarthe')).toBe('14:00');
    expect(result.current.convertTime('2026-06-13', '99:99', 'Circuit de la Sarthe')).toBe('99:99');
    expect(result.current.convertTime('2026-06-13', 'bad-time', 'Circuit de la Sarthe')).toBe('bad-time');
    expect(result.current.convertTime('2026-06-13', '14:00', '')).toBe('14:00');
    expect(
      result.current.convertTime('2026-06-13', null as unknown as string, 'Circuit de la Sarthe')
    ).toBe('');
  });

  it('operates without throwing when localStorage is blocked', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Blocked', 'SecurityError');
    });

    const { result } = renderHook(() => useTimezone());
    expect(result.current.timezone).toBe('auto');

    act(() => {
      result.current.setTimezone('UTC');
    });
    expect(result.current.timezone).toBe('UTC');
  });
});
