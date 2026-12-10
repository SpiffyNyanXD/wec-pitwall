import { act, render, renderHook } from '@testing-library/react';
import { CookieConsentListener } from '@/components/CookieConsentListener';
import { useCookieConsent } from '@/hooks/useCookieConsent';
import {
  CONSENT_BANNER_HEIGHT_VAR,
  observeConsentBannerHeight,
  resetConsentBannerHeight,
  setConsentBannerHeight,
} from '@/lib/consentBannerHeight';

jest.mock('@/lib/posthog', () => ({
  posthog: {
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
  },
}));

class MockResizeObserver {
  static instances: MockResizeObserver[] = [];
  callback: ResizeObserverCallback;
  observed: Element[] = [];
  disconnected = false;

  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
    MockResizeObserver.instances.push(this);
  }

  observe = jest.fn((target: Element) => {
    this.observed.push(target);
  });

  unobserve = jest.fn((target: Element) => {
    this.observed = this.observed.filter((el) => el !== target);
  });

  disconnect = jest.fn(() => {
    this.disconnected = true;
    this.observed = [];
  });

  trigger() {
    this.callback([], this as unknown as ResizeObserver);
  }
}

function createBannerElement(height: number): HTMLDivElement {
  const el = document.createElement('div');
  el.className = 'termly-styles-root-test t-consentPrompt';
  Object.defineProperty(el, 'getBoundingClientRect', {
    configurable: true,
    value: () => ({
      width: 360,
      height,
      top: 800 - height,
      bottom: 800,
      left: 0,
      right: 360,
      x: 0,
      y: 800 - height,
      toJSON: () => ({}),
    }),
  });
  return el;
}

describe('consentBannerHeight observation and consent clearance', () => {
  const originalResizeObserver = global.ResizeObserver;

  beforeEach(() => {
    MockResizeObserver.instances = [];
    global.ResizeObserver = MockResizeObserver as unknown as typeof ResizeObserver;
    document.body.innerHTML = '';
    document.documentElement.style.removeProperty(CONSENT_BANNER_HEIGHT_VAR);
    localStorage.clear();
    delete window.displayPreferenceModal;
    delete window.Termly;
  });

  afterAll(() => {
    global.ResizeObserver = originalResizeObserver;
  });

  it('defaults --consent-banner-height to 0px when no banner is present', () => {
    const cleanup = observeConsentBannerHeight();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');
    cleanup();
  });

  it('publishes measured height when .t-consentPrompt mounts and updates on resize', async () => {
    let currentHeight = 196;
    const banner = createBannerElement(currentHeight);
    Object.defineProperty(banner, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        width: 360,
        height: currentHeight,
        top: 800 - currentHeight,
        bottom: 800,
        left: 0,
        right: 360,
        x: 0,
        y: 800 - currentHeight,
        toJSON: () => ({}),
      }),
    });

    const cleanup = observeConsentBannerHeight();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    document.body.appendChild(banner);
    await act(async () => {
      await Promise.resolve();
    });

    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('196px');
    expect(MockResizeObserver.instances).toHaveLength(1);
    expect(MockResizeObserver.instances[0].observe).toHaveBeenCalledWith(banner);

    // Simulate resize of the banner
    currentHeight = 172;
    act(() => {
      MockResizeObserver.instances[0].trigger();
    });

    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('172px');

    cleanup();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');
    expect(MockResizeObserver.instances[0].disconnect).toHaveBeenCalled();
  });

  it('resets --consent-banner-height to 0px when banner hides or unmounts', async () => {
    const banner = createBannerElement(204);
    document.body.appendChild(banner);

    const cleanup = observeConsentBannerHeight();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('204px');

    // Hide via display: none
    banner.style.display = 'none';
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    // Show again
    banner.style.display = 'block';
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('204px');

    // Remove from DOM
    banner.remove();
    await act(async () => {
      await Promise.resolve();
    });
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    cleanup();
  });

  it('includes bottom offset for fixed floating banners above the viewport bottom', () => {
    const originalInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 800 });

    const banner = createBannerElement(183);
    banner.style.position = 'fixed';
    Object.defineProperty(banner, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({
        width: 1240,
        height: 183,
        top: 597,
        bottom: 780,
        left: 20,
        right: 1260,
        x: 20,
        y: 597,
        toJSON: () => ({}),
      }),
    });
    document.body.appendChild(banner);

    const cleanup = observeConsentBannerHeight();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('203px');

    cleanup();
    Object.defineProperty(window, 'innerHeight', {
      configurable: true,
      value: originalInnerHeight,
    });
  });

  it('CookieConsentListener observes banner, resets on consent dismissal, and cleans up on unmount', async () => {
    const banner = createBannerElement(188);
    document.body.appendChild(banner);

    const { unmount } = render(<CookieConsentListener />);
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('188px');

    // Simulate Termly consent acceptance event
    act(() => {
      window.dispatchEvent(
        new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }),
      );
    });
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    // Restore non-zero height and verify unmount cleanup resets it
    setConsentBannerHeight(188);
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('188px');

    unmount();
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');
    expect(MockResizeObserver.instances[0].disconnect).toHaveBeenCalled();
  });

  it('useCookieConsent resets --consent-banner-height when consent transitions from pending', () => {
    // When Termly is not loaded, consent transitions to 'blocked'
    setConsentBannerHeight(200);
    const { result: blockedResult } = renderHook(() => useCookieConsent());
    expect(blockedResult.current.consent).toBe('blocked');
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    // When Termly is loaded and pending, acceptAll and rejectAll reset height
    localStorage.clear();
    window.displayPreferenceModal = jest.fn();
    window.Termly = {
      getConsentState: () => 'pending',
      acceptAll: jest.fn(),
      rejectAll: jest.fn(),
    };

    setConsentBannerHeight(192);
    const { result: pendingResult } = renderHook(() => useCookieConsent());
    expect(pendingResult.current.consent).toBe('pending');
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('192px');

    act(() => {
      pendingResult.current.acceptAll();
    });
    expect(pendingResult.current.consent).toBe('accepted');
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    setConsentBannerHeight(192);
    act(() => {
      pendingResult.current.rejectAll();
    });
    expect(pendingResult.current.consent).toBe('rejected');
    expect(
      document.documentElement.style.getPropertyValue(CONSENT_BANNER_HEIGHT_VAR),
    ).toBe('0px');

    resetConsentBannerHeight();
  });
});
