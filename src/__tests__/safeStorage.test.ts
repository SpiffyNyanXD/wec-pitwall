import { safeGetItem, safeRemoveItem, safeSetItem } from '@/lib/safeStorage';

describe('safeStorage', () => {
  beforeEach(() => {
    localStorage.clear();
    jest.restoreAllMocks();
  });

  it('gets, sets, and removes items normally when storage is available', () => {
    expect(safeGetItem('missing-key')).toBeNull();
    expect(safeSetItem('test-key', 'value-1')).toBe(true);
    expect(safeGetItem('test-key')).toBe('value-1');
    expect(safeRemoveItem('test-key')).toBe(true);
    expect(safeGetItem('test-key')).toBeNull();
  });

  it('returns null without throwing when localStorage.getItem throws SecurityError', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(safeGetItem('wec-timezone')).toBeNull();
  });

  it('returns false without throwing when localStorage.setItem throws QuotaExceededError', () => {
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('Quota exceeded', 'QuotaExceededError');
    });

    expect(safeSetItem('wec-timezone', 'UTC')).toBe(false);
  });

  it('returns false without throwing when localStorage.removeItem throws SecurityError', () => {
    jest.spyOn(Storage.prototype, 'removeItem').mockImplementation(() => {
      throw new DOMException('Access denied', 'SecurityError');
    });

    expect(safeRemoveItem('wec-timezone')).toBe(false);
  });

  it('returns safe fallbacks when accessing window.localStorage getter itself throws', () => {
    const originalDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('Blocked by privacy settings', 'SecurityError');
      },
    });

    try {
      expect(safeGetItem('wec-timezone')).toBeNull();
      expect(safeSetItem('wec-timezone', 'UTC')).toBe(false);
      expect(safeRemoveItem('wec-timezone')).toBe(false);
    } finally {
      if (originalDescriptor) {
        Object.defineProperty(window, 'localStorage', originalDescriptor);
      }
    }
  });
});
