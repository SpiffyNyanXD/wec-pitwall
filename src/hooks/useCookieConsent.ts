import { useSyncExternalStore } from 'react';
import {
  acceptAllConsent,
  closeConsentPreferences,
  getConsentSnapshot,
  openConsentPreferences,
  rejectAllConsent,
  saveConsentPreferences,
  subscribeConsent,
  type ConsentPreferences,
  type ConsentStatus,
} from '@/lib/consent';

export type { ConsentPreferences, ConsentStatus };

export function useCookieConsent() {
  const snapshot = useSyncExternalStore(
    subscribeConsent,
    getConsentSnapshot,
    getConsentSnapshot,
  );

  return {
    consent: snapshot.status,
    analytics: snapshot.analytics,
    errorReporting: snapshot.errorReporting,
    isPreferencesOpen: snapshot.isPreferencesOpen,
    acceptAll: acceptAllConsent,
    rejectAll: rejectAllConsent,
    savePreferences: saveConsentPreferences,
    openPreferences: openConsentPreferences,
    closePreferences: closeConsentPreferences,
  };
}
