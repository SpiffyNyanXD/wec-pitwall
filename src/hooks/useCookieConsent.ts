import { useEffect, useRef, useState } from 'react';
import { posthog } from '@/lib/posthog';
import { loadClarity } from '@/lib/clarity';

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
const TERMLY_SCRIPT_ID = 'termly-cmp';
const TERMLY_POLL_INTERVAL_MS = 100;
const TERMLY_LOAD_TIMEOUT_MS = 5000;

interface ConsentRecord {
  status: 'accepted' | 'rejected';
  version: string;
  timestamp: number;
}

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

export function useCookieConsent() {
  const [consent, setConsent] = useState<ConsentStatus>('pending');
  const cleanupWaitersRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let pollTimer: number | null = null;
    let timeoutTimer: number | null = null;
    let termlyScript: HTMLElement | null = null;

    const cleanupWaiters = () => {
      if (pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
      if (timeoutTimer !== null) {
        window.clearTimeout(timeoutTimer);
        timeoutTimer = null;
      }
      if (termlyScript) {
        termlyScript.removeEventListener('load', handleScriptLoad);
        termlyScript.removeEventListener('error', handleScriptError);
        termlyScript = null;
      }
      if (cleanupWaitersRef.current === cleanupWaiters) {
        cleanupWaitersRef.current = null;
      }
    };

    const syncFromTermly = (): boolean => {
      if (typeof window === 'undefined' || typeof window.displayPreferenceModal !== 'function') {
        return false;
      }

      cleanupWaiters();

      const termlyConsent = window.Termly?.getConsentState?.();
      if (termlyConsent === 'accepted') {
        setConsent('accepted');
        persistConsent('accepted');
        posthog.opt_in_capturing();
        loadClarity();
      } else if (termlyConsent === 'rejected') {
        setConsent('rejected');
        persistConsent('rejected');
        posthog.opt_out_capturing();
      }
      return true;
    };

    const handleScriptLoad = () => {
      syncFromTermly();
    };

    const handleScriptError = () => {
      cleanupWaiters();
      setConsent('blocked');
    };

    const handleTermlyConsent = (event: Event) => {
      cleanupWaiters();
      const customEvent = event as CustomEvent;
      const status = customEvent.detail?.consent === 'accepted' ? 'accepted' : 'rejected';
      setConsent(status);
      if (status === 'accepted') {
        posthog.opt_in_capturing();
        loadClarity();
      } else {
        posthog.opt_out_capturing();
      }
    };

    window.addEventListener('termly:consent', handleTermlyConsent);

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
            if (record.status === 'accepted') {
              loadClarity();
            }
            hasStoredConsent = true;
          }
        }
      }
    } catch {
      // localStorage unavailable
    }

    // 2. If no stored consent, check if Termly is already loaded or wait asynchronously
    if (!hasStoredConsent && !syncFromTermly()) {
      cleanupWaitersRef.current = cleanupWaiters;

      termlyScript = document.getElementById(TERMLY_SCRIPT_ID);
      if (termlyScript) {
        termlyScript.addEventListener('load', handleScriptLoad);
        termlyScript.addEventListener('error', handleScriptError);
      }

      pollTimer = window.setInterval(() => {
        syncFromTermly();
      }, TERMLY_POLL_INTERVAL_MS);

      timeoutTimer = window.setTimeout(() => {
        if (!syncFromTermly()) {
          cleanupWaiters();
          setConsent('blocked');
        }
      }, TERMLY_LOAD_TIMEOUT_MS);
    }

    return () => {
      cleanupWaiters();
      window.removeEventListener('termly:consent', handleTermlyConsent);
    };
  }, []);

  function acceptAll() {
    cleanupWaitersRef.current?.();
    persistConsent('accepted');
    setConsent('accepted');
    posthog.opt_in_capturing();
    loadClarity();
    try { window.Termly?.acceptAll?.(); } catch {
      // empty
    }
  }

  function rejectAll() {
    cleanupWaitersRef.current?.();
    persistConsent('rejected');
    setConsent('rejected');
    posthog.opt_out_capturing();
    try { window.Termly?.rejectAll?.(); } catch {
      // empty
    }
  }

  return { consent, acceptAll, rejectAll };
}
