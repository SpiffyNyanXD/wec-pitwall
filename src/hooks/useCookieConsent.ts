import { useEffect, useState } from 'react';
import {
  CONSENT_EVENT,
  clearConsent,
  getStoredConsent,
  loadThirdPartyTracking,
  saveConsent,
  type ConsentRecord,
  type ConsentStatus,
} from '@/lib/consent';

export type { ConsentStatus };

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

export function useCookieConsent() {
  const [record, setRecord] = useState<ConsentRecord | null>(() => getStoredConsent());
  const consent: ConsentStatus = record?.status ?? 'pending';

  useEffect(() => {
    const stored = getStoredConsent();
    setRecord(stored);
    if (stored?.status === 'accepted') {
      loadThirdPartyTracking();
    }

    const handleChange = (event: Event) => {
      const customEvent = event as CustomEvent<ConsentRecord | null>;
      setRecord(customEvent.detail ?? getStoredConsent());
    };

    const handleStorage = () => {
      const updated = getStoredConsent();
      setRecord(updated);
      if (updated?.status === 'accepted') {
        loadThirdPartyTracking();
      }
    };

    window.addEventListener(CONSENT_EVENT, handleChange);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(CONSENT_EVENT, handleChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  function acceptAll() {
    const saved = saveConsent('accepted');
    setRecord(saved);
    try {
      window.Termly?.acceptAll?.();
    } catch {
      // Termly may not have finished loading yet
    }
  }

  function rejectAll() {
    const saved = saveConsent('rejected');
    setRecord(saved);
  }

  function resetConsent() {
    clearConsent();
    setRecord(null);
  }

  return {
    consent,
    updatedAt: record?.timestamp ?? null,
    acceptAll,
    rejectAll,
    resetConsent,
  };
}
