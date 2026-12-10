import { createElement } from 'react';
import { act, render, renderHook } from '@testing-library/react';
import { useCookieConsent } from '@/hooks/useCookieConsent';
import { CookieConsentListener } from '@/components/CookieConsentListener';
import { loadClarity } from '@/lib/clarity';
import { posthog } from '@/lib/posthog';

jest.mock('@/lib/posthog', () => ({
  posthog: {
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
  },
}));

const CONSENT_KEY = 'wec_cookie_consent';
const CLARITY_SRC = 'https://www.clarity.ms/tag/x0sidpdwxq?ref=bwt';

function setDocumentReadyState(state: DocumentReadyState) {
  Object.defineProperty(document, 'readyState', {
    configurable: true,
    value: state,
  });
}

function addTermlyScript(): HTMLScriptElement {
  const script = document.createElement('script');
  script.id = 'termly-cmp';
  script.src = 'https://app.termly.io/resource-blocker/ff5c77aa-caca-4d6e-b6af-f7ef0e92df21?autoBlock=off';
  script.async = true;
  document.body.appendChild(script);
  return script;
}

function getClarityScripts(): NodeListOf<HTMLScriptElement> {
  return document.querySelectorAll(`script[src="${CLARITY_SRC}"]`);
}

describe('useCookieConsent and deferred Clarity loading', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.clearAllMocks();
    localStorage.clear();
    delete window.displayPreferenceModal;
    delete window.Termly;
    delete window.clarity;
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    setDocumentReadyState('complete');
  });

  afterEach(() => {
    // Flush any pending once-only window load listener from loadClarity
    window.dispatchEvent(new Event('load'));
    document.head.innerHTML = '';
    document.body.innerHTML = '';
    delete window.displayPreferenceModal;
    delete window.Termly;
    delete window.clarity;
    setDocumentReadyState('complete');
    jest.clearAllTimers();
    jest.useRealTimers();
  });

  it('restores stored localStorage consent immediately and loads Clarity when accepted', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() }),
    );

    const { result } = renderHook(() => useCookieConsent());

    expect(result.current.consent).toBe('accepted');
    expect(getClarityScripts()).toHaveLength(1);
  });

  it('restores stored rejected consent without loading Clarity', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'rejected', version: '1', timestamp: Date.now() }),
    );

    const { result } = renderHook(() => useCookieConsent());

    expect(result.current.consent).toBe('rejected');
    expect(getClarityScripts()).toHaveLength(0);
  });

  it('reads consent immediately when Termly is already loaded', () => {
    window.displayPreferenceModal = jest.fn();
    window.Termly = {
      getConsentState: () => 'accepted',
    };

    const { result } = renderHook(() => useCookieConsent());

    expect(result.current.consent).toBe('accepted');
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
    expect(getClarityScripts()).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}')).toMatchObject({
      status: 'accepted',
      version: '1',
    });
  });

  it('stays pending while Termly loads asynchronously and resolves once ready', () => {
    const termlyScript = addTermlyScript();

    const { result } = renderHook(() => useCookieConsent());

    // Should remain pending and NOT poison localStorage with rejected
    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(getClarityScripts()).toHaveLength(0);

    // Advance partway through the timeout window — still pending
    act(() => {
      jest.advanceTimersByTime(1500);
    });
    expect(result.current.consent).toBe('pending');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();

    // Simulate Termly finishing async load
    act(() => {
      window.displayPreferenceModal = jest.fn();
      window.Termly = {
        getConsentState: () => 'accepted',
      };
      termlyScript.dispatchEvent(new Event('load'));
    });

    expect(result.current.consent).toBe('accepted');
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
    expect(getClarityScripts()).toHaveLength(1);

    // Advancing past the 5s timeout must not overwrite consent with blocked
    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(result.current.consent).toBe('accepted');
  });

  it('marks consent as blocked on script error without persisting rejected to localStorage', () => {
    const termlyScript = addTermlyScript();

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');

    act(() => {
      termlyScript.dispatchEvent(new Event('error'));
    });

    expect(result.current.consent).toBe('blocked');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(getClarityScripts()).toHaveLength(0);
    expect(posthog.opt_in_capturing).not.toHaveBeenCalled();
  });

  it('marks consent as blocked after timeout without persisting rejected to localStorage', () => {
    addTermlyScript();

    const { result } = renderHook(() => useCookieConsent());
    expect(result.current.consent).toBe('pending');

    act(() => {
      jest.advanceTimersByTime(5000);
    });

    expect(result.current.consent).toBe('blocked');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();
    expect(getClarityScripts()).toHaveLength(0);
  });

  it('still accepts termly:consent after timeout because localStorage was not poisoned', () => {
    addTermlyScript();

    const { result } = renderHook(() => useCookieConsent());

    act(() => {
      jest.advanceTimersByTime(5000);
    });
    expect(result.current.consent).toBe('blocked');
    expect(localStorage.getItem(CONSENT_KEY)).toBeNull();

    // User accepts consent after Termly finishes loading on a slow network
    act(() => {
      window.dispatchEvent(
        new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }),
      );
    });

    expect(result.current.consent).toBe('accepted');
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
    expect(getClarityScripts()).toHaveLength(1);
  });

  it('cleans up timers and listeners on unmount', () => {
    const termlyScript = addTermlyScript();
    const removeWindowListenerSpy = jest.spyOn(window, 'removeEventListener');
    const removeScriptListenerSpy = jest.spyOn(termlyScript, 'removeEventListener');

    const { unmount } = renderHook(() => useCookieConsent());
    unmount();

    expect(removeWindowListenerSpy).toHaveBeenCalledWith(
      'termly:consent',
      expect.any(Function),
    );
    expect(removeScriptListenerSpy).toHaveBeenCalledWith('load', expect.any(Function));
    expect(removeScriptListenerSpy).toHaveBeenCalledWith('error', expect.any(Function));

    // Advancing timers after unmount should not throw or leak
    act(() => {
      jest.advanceTimersByTime(6000);
    });

    removeWindowListenerSpy.mockRestore();
    removeScriptListenerSpy.mockRestore();
  });

  it('loads Clarity when acceptAll is invoked', () => {
    setDocumentReadyState('complete');
    const { result } = renderHook(() => useCookieConsent());

    act(() => {
      result.current.acceptAll();
    });

    expect(result.current.consent).toBe('accepted');
    expect(posthog.opt_in_capturing).toHaveBeenCalledTimes(1);
    expect(getClarityScripts()).toHaveLength(1);
  });

  it('defers Clarity injection until window load and remains idempotent', () => {
    setDocumentReadyState('loading');

    loadClarity();
    loadClarity();

    // Should not inject before window load fires
    expect(getClarityScripts()).toHaveLength(0);

    // Fire window load
    window.dispatchEvent(new Event('load'));
    expect(getClarityScripts()).toHaveLength(1);
    expect(getClarityScripts()[0].async).toBe(true);
    expect(typeof window.clarity).toBe('function');

    // Calling loadClarity again after load must not inject a duplicate script
    setDocumentReadyState('complete');
    loadClarity();
    expect(getClarityScripts()).toHaveLength(1);
  });

  it('CookieConsentListener loads Clarity on stored accepted consent and consent events without duplicates', () => {
    setDocumentReadyState('loading');
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() }),
    );

    render(createElement(CookieConsentListener));

    // Deferred until window load
    expect(getClarityScripts()).toHaveLength(0);

    // Also fire CookiebotOnAccept and termly:consent before window load
    window.dispatchEvent(new Event('CookiebotOnAccept'));
    window.dispatchEvent(
      new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }),
    );
    expect(getClarityScripts()).toHaveLength(0);

    // Window load triggers a single Clarity script injection
    window.dispatchEvent(new Event('load'));
    expect(getClarityScripts()).toHaveLength(1);
  });

  it('CookieConsentListener does not load Clarity on CookiebotOnDecline', () => {
    setDocumentReadyState('complete');
    render(createElement(CookieConsentListener));

    window.dispatchEvent(new Event('CookiebotOnDecline'));

    expect(getClarityScripts()).toHaveLength(0);
    expect(JSON.parse(localStorage.getItem(CONSENT_KEY) || '{}')).toMatchObject({
      status: 'rejected',
      version: '1',
    });
  });
});
