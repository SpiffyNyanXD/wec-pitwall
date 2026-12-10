import { useEffect, useState } from 'react';
import { posthog } from '@/lib/posthog';
import {
  CONSENT_CHANGE_EVENT,
  isSensitiveRoute,
  TERMLY_SCRIPT_ID,
} from '@/lib/thirdPartyScripts';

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
    function applyTermlyConsent() {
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
    }

    function handleConsentChange(event: Event) {
      const customEvent = event as CustomEvent<{ status?: 'accepted' | 'rejected' }>;
      const status = customEvent.detail?.status;
      if (status === 'accepted') {
        setConsent('accepted');
        posthog.opt_in_capturing();
      } else if (status === 'rejected') {
        setConsent('rejected');
        posthog.opt_out_capturing();
      }
    }

    window.addEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);

    // 1. Check localStorage first
    let hasStoredConsent = false;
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
            hasStoredConsent = true;
          }
        }
      }
    } catch {
      // localStorage unavailable
    }

    if (hasStoredConsent) {
      return () => {
        window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
      };
    }

    // Termly is intentionally omitted on sensitive authentication routes
    if (typeof window !== 'undefined' && isSensitiveRoute(window.location.pathname)) {
      return () => {
        window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
      };
    }

    // 2. Check if Termly loaded successfully
    const termlyLoaded = typeof window !== 'undefined' &&
      typeof window.displayPreferenceModal === 'function';

    if (termlyLoaded) {
      // 3. Termly loaded
      applyTermlyConsent();
      return () => {
        window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
      };
    }

    const termlyScript =
      typeof document !== 'undefined'
        ? (document.getElementById(TERMLY_SCRIPT_ID) as HTMLScriptElement | null)
        : null;

    if (termlyScript && termlyScript.dataset.loaded === 'loading') {
      const handleLoad = () => {
        if (typeof window.displayPreferenceModal === 'function') {
          applyTermlyConsent();
        } else {
          setConsent('blocked');
          persistConsent('rejected');
        }
      };
      const handleError = () => {
        setConsent('blocked');
        persistConsent('rejected');
      };

      termlyScript.addEventListener('load', handleLoad);
      termlyScript.addEventListener('error', handleError);

      return () => {
        termlyScript.removeEventListener('load', handleLoad);
        termlyScript.removeEventListener('error', handleError);
        window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
      };
    }

    setConsent('blocked');
    persistConsent('rejected');

    return () => {
      window.removeEventListener(CONSENT_CHANGE_EVENT, handleConsentChange);
    };
  }, []);

  function acceptAll() {
    persistConsent('accepted');
    setConsent('accepted');
    posthog.opt_in_capturing();
    window.dispatchEvent(
      new CustomEvent(CONSENT_CHANGE_EVENT, { detail: { status: 'accepted' } })
    );
    try { window.Termly?.acceptAll?.(); } catch {
      // empty
    }
  }

  function rejectAll() {
    persistConsent('rejected');
    setConsent('rejected');
    posthog.opt_out_capturing();
    window.dispatchEvent(
      new CustomEvent(CONSENT_CHANGE_EVENT, { detail: { status: 'rejected' } })
    );
    try { window.Termly?.rejectAll?.(); } catch {
      // empty
    }
  }

  return { consent, acceptAll, rejectAll };
}
