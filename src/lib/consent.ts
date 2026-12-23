import { initPostHog, optOutPostHog } from '@/lib/posthog';

export const CONSENT_KEY = 'wec_cookie_consent';
export const CONSENT_VERSION = '1';
export const CONSENT_EVENT = 'wec:consent-changed';

export type StoredConsentStatus = 'accepted' | 'rejected';
export type ConsentStatus = StoredConsentStatus | 'pending';

export interface ConsentRecord {
  status: StoredConsentStatus;
  version: string;
  timestamp: number;
}

const TERMLY_SCRIPT_SRC =
  'https://app.termly.io/resource-blocker/ff5c77aa-caca-4d6e-b6af-f7ef0e92df21?autoBlock=off';
const CLARITY_PROJECT_ID = 'x0sidpdwxq';

let trackingLoaded = false;

export function getStoredConsent(): ConsentRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CONSENT_KEY);
    if (!raw) return null;
    if (raw === 'true' || raw === 'false') {
      window.localStorage.removeItem(CONSENT_KEY);
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<ConsentRecord>;
    if (
      parsed.version === CONSENT_VERSION &&
      (parsed.status === 'accepted' || parsed.status === 'rejected') &&
      typeof parsed.timestamp === 'number'
    ) {
      return parsed as ConsentRecord;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveConsent(status: StoredConsentStatus): ConsentRecord {
  const record: ConsentRecord = {
    status,
    version: CONSENT_VERSION,
    timestamp: Date.now(),
  };
  try {
    window.localStorage.setItem(CONSENT_KEY, JSON.stringify(record));
  } catch {
    // localStorage may be unavailable in private browsing
  }
  if (status === 'accepted') {
    loadThirdPartyTracking();
  } else {
    revokeThirdPartyTracking();
  }
  window.dispatchEvent(new CustomEvent<ConsentRecord>(CONSENT_EVENT, { detail: record }));
  return record;
}

export function clearConsent(): void {
  try {
    window.localStorage.removeItem(CONSENT_KEY);
  } catch {
    // localStorage may be unavailable
  }
  revokeThirdPartyTracking();
  window.dispatchEvent(new CustomEvent<null>(CONSENT_EVENT, { detail: null }));
}

export function loadThirdPartyTracking(): void {
  if (typeof window === 'undefined' || trackingLoaded) return;
  trackingLoaded = true;

  // PostHog (dynamic import, non-blocking)
  void initPostHog();

  // Termly CMP (async, non-blocking, only after explicit consent)
  if (!document.querySelector(`script[src="${TERMLY_SCRIPT_SRC}"]`)) {
    const termlyScript = document.createElement('script');
    termlyScript.type = 'text/javascript';
    termlyScript.src = TERMLY_SCRIPT_SRC;
    termlyScript.async = true;
    termlyScript.defer = true;
    document.head.appendChild(termlyScript);
  }

  // Microsoft Clarity (async, non-blocking, only after explicit consent)
  const claritySrc = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}?ref=bwt`;
  if (!document.querySelector(`script[src="${claritySrc}"]`)) {
    const w = window as unknown as Record<string, unknown>;
    if (typeof w.clarity !== 'function') {
      const stub = Object.assign(
        (...args: unknown[]) => {
          stub.q.push(args);
        },
        { q: [] as unknown[] },
      );
      w.clarity = stub;
    }

    const clarityScript = document.createElement('script');
    clarityScript.async = true;
    clarityScript.src = claritySrc;
    document.head.appendChild(clarityScript);
  }
}

export function revokeThirdPartyTracking(): void {
  optOutPostHog();
  try {
    window.Termly?.rejectAll?.();
  } catch {
    // ignore if Termly not loaded
  }
}
