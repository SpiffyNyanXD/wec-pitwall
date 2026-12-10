import { act, renderHook, waitFor } from '@testing-library/react';
import { __resetPostHogForTests, posthog } from '@/lib/posthog';
import { useCookieConsent } from '@/hooks/useCookieConsent';

const mockPostHogInit = jest.fn();
const mockPostHogOptIn = jest.fn();
const mockPostHogOptOut = jest.fn();
const mockPostHogCapture = jest.fn();
let posthogModuleLoadCount = 0;

jest.mock('@/lib/env', () => ({
  getEnv: jest.fn(() => ({
    VITE_POSTHOG_PROJECT_TOKEN: 'phc_test_token',
    VITE_POSTHOG_KEY: undefined,
    VITE_POSTHOG_HOST: 'https://eu.i.posthog.com',
    VITE_SENTRY_DSN: undefined,
    MODE: 'test',
    DEV: false,
  })),
}));

jest.mock('posthog-js', () => {
  posthogModuleLoadCount += 1;
  return {
    __esModule: true,
    default: {
      init: (...args: unknown[]) => mockPostHogInit(...args),
      opt_in_capturing: (...args: unknown[]) => mockPostHogOptIn(...args),
      opt_out_capturing: (...args: unknown[]) => mockPostHogOptOut(...args),
      capture: (...args: unknown[]) => mockPostHogCapture(...args),
    },
  };
});

describe('Lazy PostHog consent gating', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    __resetPostHogForTests();
    localStorage.clear();
    delete window.displayPreferenceModal;
    delete window.Termly;
  });

  it('does not import posthog-js when consent is unset, pending, rejected, or blocked', () => {
    const initialLoads = posthogModuleLoadCount;

    // Blocked (Termly not loaded)
    const blocked = renderHook(() => useCookieConsent());
    expect(blocked.result.current.consent).toBe('blocked');
    posthog.capture('$pageview');
    expect(posthogModuleLoadCount).toBe(initialLoads);
    expect(mockPostHogInit).not.toHaveBeenCalled();

    // Pending (Termly loaded, pending state)
    localStorage.clear();
    window.displayPreferenceModal = jest.fn();
    window.Termly = { getConsentState: () => 'pending' };
    const pending = renderHook(() => useCookieConsent());
    expect(pending.result.current.consent).toBe('pending');
    posthog.capture('$pageview');
    expect(posthogModuleLoadCount).toBe(initialLoads);

    // Rejected (stored in localStorage)
    localStorage.setItem(
      'wec_cookie_consent',
      JSON.stringify({ status: 'rejected', version: '1', timestamp: Date.now() })
    );
    const rejected = renderHook(() => useCookieConsent());
    expect(rejected.result.current.consent).toBe('rejected');
    posthog.capture('$pageview');
    posthog.opt_out_capturing();
    expect(posthogModuleLoadCount).toBe(initialLoads);
    expect(mockPostHogInit).not.toHaveBeenCalled();
    expect(mockPostHogCapture).not.toHaveBeenCalled();
  });

  it('dynamically loads posthog-js on stored accepted consent and flushes pending pageview', async () => {
    localStorage.setItem(
      'wec_cookie_consent',
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() })
    );

    // Simulate PageTracker firing before consent effect finishes loading PostHog
    posthog.capture('$pageview');

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('accepted');

    await waitFor(() => {
      expect(mockPostHogInit).toHaveBeenCalledWith(
        'phc_test_token',
        expect.objectContaining({
          api_host: 'https://eu.i.posthog.com',
          opt_out_capturing_by_default: true,
          capture_pageview: false,
        })
      );
      expect(mockPostHogOptIn).toHaveBeenCalledTimes(1);
      expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview');
    });

    // Subsequent route navigation captures immediately
    posthog.capture('$pageview');
    expect(mockPostHogCapture).toHaveBeenCalledTimes(2);
  });

  it('dynamically loads posthog-js when acceptAll is called and opts out on rejectAll', async () => {
    window.displayPreferenceModal = jest.fn();
    window.Termly = {
      getConsentState: () => 'pending',
      acceptAll: jest.fn(),
      rejectAll: jest.fn(),
    };

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');
    expect(mockPostHogInit).not.toHaveBeenCalled();

    posthog.capture('$pageview');

    act(() => {
      result.current.acceptAll();
    });

    expect(result.current.consent).toBe('accepted');
    await waitFor(() => {
      expect(mockPostHogInit).toHaveBeenCalledTimes(1);
      expect(mockPostHogOptIn).toHaveBeenCalledTimes(1);
      expect(mockPostHogCapture).toHaveBeenCalledWith('$pageview');
    });

    act(() => {
      result.current.rejectAll();
    });

    expect(result.current.consent).toBe('rejected');
    expect(mockPostHogOptOut).toHaveBeenCalledTimes(1);

    // Further pageviews are ignored while opted out
    posthog.capture('$pageview');
    expect(mockPostHogCapture).toHaveBeenCalledTimes(1);
  });

  it('dynamically loads posthog-js when Termly reports accepted consent', async () => {
    window.displayPreferenceModal = jest.fn();
    window.Termly = {
      getConsentState: () => 'accepted',
    };

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('accepted');

    await waitFor(() => {
      expect(mockPostHogInit).toHaveBeenCalledTimes(1);
      expect(mockPostHogOptIn).toHaveBeenCalledTimes(1);
    });
  });
});
