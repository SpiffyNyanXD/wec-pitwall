import { posthog } from '@/lib/posthog';

export const CONSENT_STORAGE_KEY = 'wec_cookie_consent';
export const CONSENT_VERSION = '1';

export type ConsentStatus = 'accepted' | 'rejected' | 'pending' | 'custom' | 'blocked';

export interface ConsentPreferences {
  analytics: boolean;
  errorReporting: boolean;
}

export interface StoredConsentRecord {
  status: 'accepted' | 'rejected' | 'custom';
  analytics: boolean;
  errorReporting: boolean;
  version: string;
  timestamp: number;
}

export interface ConsentState {
  status: ConsentStatus;
  analytics: boolean;
  errorReporting: boolean;
  isPreferencesOpen: boolean;
}

const DEFAULT_STATE: ConsentState = {
  status: 'pending',
  analytics: false,
  errorReporting: false,
  isPreferencesOpen: false,
};

const listeners = new Set<() => void>();
let sentryLoadPromise: Promise<void> | null = null;
let sentryLoaded = false;

export function readStoredConsent(): Omit<ConsentState, 'isPreferencesOpen'> {
  if (typeof window === 'undefined') {
    return {
      status: 'pending',
      analytics: false,
      errorReporting: false,
    };
  }

  try {
    const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (!raw) {
      return {
        status: 'pending',
        analytics: false,
        errorReporting: false,
      };
    }

    if (raw === 'true' || raw === 'false') {
      window.localStorage.removeItem(CONSENT_STORAGE_KEY);
      return {
        status: 'pending',
        analytics: false,
        errorReporting: false,
      };
    }

    const parsed = JSON.parse(raw) as Partial<StoredConsentRecord> | null;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== CONSENT_VERSION) {
      return {
        status: 'pending',
        analytics: false,
        errorReporting: false,
      };
    }

    if (typeof parsed.analytics === 'boolean' && typeof parsed.errorReporting === 'boolean') {
      const status: 'accepted' | 'rejected' | 'custom' =
        parsed.analytics && parsed.errorReporting
          ? 'accepted'
          : !parsed.analytics && !parsed.errorReporting
            ? 'rejected'
            : 'custom';
      return {
        status,
        analytics: parsed.analytics,
        errorReporting: parsed.errorReporting,
      };
    }

    if (parsed.status === 'accepted') {
      return {
        status: 'accepted',
        analytics: true,
        errorReporting: true,
      };
    }

    if (parsed.status === 'rejected') {
      return {
        status: 'rejected',
        analytics: false,
        errorReporting: false,
      };
    }
  } catch {
    // Ignore storage or JSON parse errors and fall back to pending
  }

  return {
    status: 'pending',
    analytics: false,
    errorReporting: false,
  };
}

function persistConsentRecord(preferences: ConsentPreferences): StoredConsentRecord {
  const status: StoredConsentRecord['status'] =
    preferences.analytics && preferences.errorReporting
      ? 'accepted'
      : !preferences.analytics && !preferences.errorReporting
        ? 'rejected'
        : 'custom';

  const record: StoredConsentRecord = {
    status,
    analytics: preferences.analytics,
    errorReporting: preferences.errorReporting,
    version: CONSENT_VERSION,
    timestamp: Date.now(),
  };

  try {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(record));
    }
  } catch {
    // localStorage may be unavailable in restricted contexts
  }

  return record;
}

let state: ConsentState = {
  ...DEFAULT_STATE,
  ...readStoredConsent(),
};

function emitChange() {
  listeners.forEach((listener) => listener());
}

function setState(next: ConsentState) {
  state = next;
  emitChange();
}

export function initializeSentryIfConsented(): Promise<void> {
  if (!state.errorReporting) {
    return Promise.resolve();
  }
  if (!sentryLoadPromise) {
    sentryLoadPromise = import('@/instrument')
      .then(() => {
        sentryLoaded = true;
      })
      .catch(() => {
        sentryLoadPromise = null;
      });
  }
  return sentryLoadPromise;
}

export function applyTelemetryConsent(current: Pick<ConsentState, 'status' | 'analytics' | 'errorReporting'>) {
  if (current.analytics) {
    posthog.opt_in_capturing();
  } else if (current.status !== 'pending') {
    posthog.opt_out_capturing();
    posthog.reset();
  }

  if (current.errorReporting) {
    void initializeSentryIfConsented();
  } else if (sentryLoaded) {
    void import('@sentry/react')
      .then((Sentry) => Sentry.close())
      .catch(() => {
        // Ignore Sentry teardown errors
      });
  }
}

export function getConsentSnapshot(): ConsentState {
  return state;
}

export function subscribeConsent(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function acceptAllConsent() {
  const record = persistConsentRecord({ analytics: true, errorReporting: true });
  setState({
    status: record.status,
    analytics: true,
    errorReporting: true,
    isPreferencesOpen: false,
  });
  applyTelemetryConsent(state);
}

export function rejectAllConsent() {
  const record = persistConsentRecord({ analytics: false, errorReporting: false });
  setState({
    status: record.status,
    analytics: false,
    errorReporting: false,
    isPreferencesOpen: false,
  });
  applyTelemetryConsent(state);
}

export function saveConsentPreferences(preferences: ConsentPreferences) {
  const record = persistConsentRecord(preferences);
  setState({
    status: record.status,
    analytics: record.analytics,
    errorReporting: record.errorReporting,
    isPreferencesOpen: false,
  });
  applyTelemetryConsent(state);
}

export function openConsentPreferences() {
  if (!state.isPreferencesOpen) {
    setState({ ...state, isPreferencesOpen: true });
  }
}

export function closeConsentPreferences() {
  if (state.isPreferencesOpen) {
    setState({ ...state, isPreferencesOpen: false });
  }
}

export function syncConsentFromStorage() {
  const stored = readStoredConsent();
  setState({
    ...state,
    ...stored,
  });
  applyTelemetryConsent(state);
}

export function resetConsentStoreForTests() {
  sentryLoadPromise = null;
  sentryLoaded = false;
  state = {
    ...DEFAULT_STATE,
    ...readStoredConsent(),
  };
  emitChange();
}
