import { useEffect } from 'react';
import { loadClarity } from '@/lib/clarity';

const CONSENT_KEY = 'wec_cookie_consent';
const CONSENT_VERSION = '1';

export function CookieConsentListener() {
  useEffect(() => {
    try {
      const stored = localStorage.getItem(CONSENT_KEY);
      if (stored && stored !== 'true' && stored !== 'false') {
        const record = JSON.parse(stored) as { status?: string; version?: string };
        if (record.version === CONSENT_VERSION && record.status === 'accepted') {
          loadClarity();
        }
      }
    } catch {
      // empty
    }

    function handleConsent(event: Event) {
      const customEvent = event as CustomEvent;
      const status = customEvent.detail?.consent === 'accepted' ? 'accepted' : 'rejected';
      try {
        localStorage.setItem(CONSENT_KEY, JSON.stringify({
          status,
          version: CONSENT_VERSION,
          timestamp: Date.now(),
        }));
      } catch {
        // empty
      }

      if (status === 'accepted') {
        loadClarity();
      }
    }

    window.addEventListener('termly:consent', handleConsent);

    const handleAccept = () => handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }));
    const handleReject = () => handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'rejected' } }));

    window.addEventListener('CookiebotOnAccept', handleAccept);
    window.addEventListener('CookiebotOnDecline', handleReject);

    return () => {
      window.removeEventListener('termly:consent', handleConsent);
      window.removeEventListener('CookiebotOnAccept', handleAccept);
      window.removeEventListener('CookiebotOnDecline', handleReject);
    };
  }, []);

  return null;
}
