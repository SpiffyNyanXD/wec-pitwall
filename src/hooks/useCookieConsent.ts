import { useEffect, useState } from 'react';
import { posthog } from '@/lib/posthog';

export type ConsentStatus = 'accepted' | 'rejected' | 'pending' | 'blocked';

declare global {
  interface Window {
    displayPreferenceModal?: () => void;
    Termly?: {
      getConsentState?: () => 'accepted' | 'rejected' | 'pending';
      acceptAll?: () => void;
      rejectAll?: () => void;
    };
  }
}

const CONSENT_KEY = 'wec_cookie_consent';
const CONSENT_VERSION = '1';
const TERMLY_SCRIPT_SELECTOR = 'script[src*="app.termly.io"]';
export const TERMLY_READY_TIMEOUT_MS = 5000;

interface ConsentRecord {
  status: 'accepted' | 'rejected';
  version: string;
  timestamp: number;
}

export function useCookieConsent() {
  const [consent, setConsent] = useState<ConsentStatus>('pending');

  function persistConsent(status: 'accepted' | 'rejected') {
    try {
      const record: ConsentRecord = {
        status,
        version: CONSENT_VERSION,
        timestamp: Date.now(),
      };
      localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
    } catch {
      // empty
    }
  }

  useEffect(() => {
    // 1. Check localStorage first
    try {
      const stored = localStorage.getItem(CONSENT_KEY);
      if (stored) {
        // If it's a simple boolean from old version, clear it
        if (stored === 'true' || stored === 'false') {
          localStorage.removeItem(CONSENT_KEY);
        } else {
          const record: ConsentRecord = JSON.parse(stored);
          if (record.version === CONSENT_VERSION) {
            setConsent(record.status);
            return;
          }
        }
      }
    } catch {
      // localStorage unavailable
    }

    let cancelled = false;
    let settled = false;

    const isTermlyReady = () =>
      typeof window !== 'undefined' &&
      typeof window.displayPreferenceModal === 'function';

    const applyTermlyConsent = () => {
      if (cancelled || settled) return;
      settled = true;

      const termlyConsent = window.Termly?.getConsentState?.();
      if (termlyConsent === 'accepted') {
        setConsent('accepted');
        persistConsent('accepted');
        posthog.opt_in_capturing();
      } else if (termlyConsent === 'rejected') {
        setConsent('rejected');
        persistConsent('rejected');
        posthog.opt_out_capturing();
      }
    };

    const markBlocked = () => {
      if (cancelled || settled) return;
      settled = true;
      setConsent('blocked');
      persistConsent('rejected');
    };

    // 2. Check if Termly already loaded before effect ran
    if (isTermlyReady()) {
      applyTermlyConsent();
      return;
    }

    // 3. Wait for deferred Termly script load/error or bounded readiness timeout
    const termlyScript =
      typeof document !== 'undefined'
        ? document.querySelector<HTMLScriptElement>(TERMLY_SCRIPT_SELECTOR)
        : null;

    if (!termlyScript) {
      markBlocked();
      return;
    }

    const cleanup = () => {
      termlyScript.removeEventListener('load', handleLoad);
      termlyScript.removeEventListener('error', handleError);
      window.clearTimeout(timeoutId);
    };

    const handleLoad = () => {
      if (isTermlyReady()) {
        cleanup();
        applyTermlyConsent();
      }
    };

    const handleError = () => {
      cleanup();
      markBlocked();
    };

    const timeoutId = window.setTimeout(() => {
      cleanup();
      if (isTermlyReady()) {
        applyTermlyConsent();
      } else {
        markBlocked();
      }
    }, TERMLY_READY_TIMEOUT_MS);

    termlyScript.addEventListener('load', handleLoad);
    termlyScript.addEventListener('error', handleError);

    return () => {
      cancelled = true;
      cleanup();
    };
  }, []);

  function acceptAll() {
    persistConsent('accepted');
    setConsent('accepted');
    posthog.opt_in_capturing();
    try { window.Termly?.acceptAll?.(); } catch {
      // empty
    }
  }

  function rejectAll() {
    persistConsent('rejected');
    setConsent('rejected');
    posthog.opt_out_capturing();
    try { window.Termly?.rejectAll?.(); } catch {
      // empty
    }
  }

  return { consent, acceptAll, rejectAll };
}
