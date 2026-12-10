import { act, renderHook } from '@testing-library/react';
import {
  TERMLY_READY_TIMEOUT_MS,
  useCookieConsent,
} from '@/hooks/useCookieConsent';

const mockOptIn = jest.fn();
const mockOptOut = jest.fn();

jest.mock('@/lib/posthog', () => ({
  posthog: {
    opt_in_capturing: (...args: unknown[]) => mockOptIn(...args),
    opt_out_capturing: (...args: unknown[]) => mockOptOut(...args),
  },
}));

const CONSENT_KEY = 'wec_cookie_consent';

function appendDeferredTermlyScript() {
  const script = document.createElement('script');
  script.src =
    'https://app.termly.io/resource-blocker/ff5c77aa-caca-4d6e-b6af-f7ef0e92df21?autoBlock=off';
  script.defer = true;
  document.head.appendChild(script);
  return script;
}

describe('useCookieConsent', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    localStorage.clear();
    mockOptIn.mockClear();
    mockOptOut.mockClear();
    delete window.displayPreferenceModal;
    delete window.Termly;
    document
      .querySelectorAll('script[src*="app.termly.io"]')
      .forEach((el) => el.remove());
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it('stays pending without writing rejected consent while deferred Termly is still loading', () => {
    const script = appendDeferredTermlyScript();

    const { result } = renderHook(() => useCookieConsent());

    // Immediately after mount, Termly has not loaded yet
    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(mockOptIn).not.toHaveBeenCalled();

    // Simulate slow network: halfway through timeout, still pending and not falsely blocked
    act(() => {
      jest.advanceTimersByTime(TERMLY_READY_TIMEOUT_MS - 500);
    });
    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();

    // Termly finishes loading with pending user decision
    act(() => {
      window.displayPreferenceModal = jest.fn();
      window.Termly = { getConsentState: () => 'pending' };
      script.dispatchEvent(new Event('load'));
    });

    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(mockOptIn).not.toHaveBeenCalled();

    // Advancing past timeout after load should NOT mark blocked
    act(() => {
      jest.advanceTimersByTime(TERMLY_READY_TIMEOUT_MS);
    });
    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
  });

  it('applies accepted consent and opts PostHog in when deferred Termly loads as accepted', () => {
    const script = appendDeferredTermlyScript();

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');
    expect(mockOptIn).not.toHaveBeenCalled();

    act(() => {
      window.displayPreferenceModal = jest.fn();
      window.Termly = { getConsentState: () => 'accepted' };
      script.dispatchEvent(new Event('load'));
    });

    expect(result.current.consent).toBe('accepted');
    expect(mockOptIn).toHaveBeenCalledTimes(1);
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}');
    expect(stored.status).toBe('accepted');
    expect(stored.version).toBe('1');
  });

  it('marks consent as blocked and persists rejected when Termly script fails to load', () => {
    const script = appendDeferredTermlyScript();

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');

    act(() => {
      script.dispatchEvent(new Event('error'));
    });

    expect(result.current.consent).toBe('blocked');
    expect(mockOptIn).not.toHaveBeenCalled();
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}');
    expect(stored.status).toBe('rejected');
    expect(stored.version).toBe('1');
  });

  it('marks consent as blocked and persists rejected after readiness timeout if Termly never becomes ready', () => {
    appendDeferredTermlyScript();

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');

    act(() => {
      jest.advanceTimersByTime(TERMLY_READY_TIMEOUT_MS);
    });

    expect(result.current.consent).toBe('blocked');
    expect(mockOptIn).not.toHaveBeenCalled();
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}');
    expect(stored.status).toBe('rejected');
  });

  it('uses stored consent record from localStorage immediately without waiting for Termly', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() }),
    );

    const { result } = renderHook(() => useCookieConsent());

    expect(result.current.consent).toBe('accepted');
    expect(mockOptIn).not.toHaveBeenCalled();
  });

  it('marks blocked immediately when no Termly script element exists in the DOM', () => {
    const { result } = renderHook(() => useCookieConsent());

    expect(result.current.consent).toBe('blocked');
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}');
    expect(stored.status).toBe('rejected');
  });
});
