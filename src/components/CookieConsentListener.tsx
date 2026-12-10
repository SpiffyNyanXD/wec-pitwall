import { useEffect } from 'react';
import {
  observeConsentBannerHeight,
  resetConsentBannerHeight,
} from '@/lib/consentBannerHeight';

const CONSENT_KEY = 'wec_cookie_consent';
const CONSENT_VERSION = '1';

export function CookieConsentListener() {
  useEffect(() => {
    const cleanupBannerObserver = observeConsentBannerHeight();

    function handleConsent(event: Event) {
      const customEvent = event as CustomEvent;
      const status = customEvent.detail?.consent === 'accepted' ? 'accepted' : 'rejected';
      resetConsentBannerHeight();
      try {
        localStorage.setItem(CONSENT_KEY, JSON.stringify({
          status,
          version: CONSENT_VERSION,
          timestamp: Date.now(),
        }));
      } catch {
        // empty
      }
    }

    window.addEventListener('termly:consent', handleConsent);

    const handleAccept = () => handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }));
    const handleReject = () => handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'rejected' } }));

    window.addEventListener('CookiebotOnAccept', handleAccept);
    window.addEventListener('CookiebotOnDecline', handleReject);

    return () => {
      cleanupBannerObserver();
      window.removeEventListener('termly:consent', handleConsent);
      window.removeEventListener('CookiebotOnAccept', handleAccept);
      window.removeEventListener('CookiebotOnDecline', handleReject);
    };
  }, []);

  return null;
}
