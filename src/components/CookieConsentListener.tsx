import { useEffect } from 'react';
import { getStoredConsent, loadThirdPartyTracking, saveConsent } from '@/lib/consent';

export function CookieConsentListener() {
  useEffect(() => {
    // Only load third-party tracking on boot when consent was previously accepted.
    if (getStoredConsent()?.status === 'accepted') {
      loadThirdPartyTracking();
    }

    function handleConsent(event: Event) {
      const customEvent = event as CustomEvent;
      const status = customEvent.detail?.consent === 'accepted' ? 'accepted' : 'rejected';
      saveConsent(status);
    }

    const handleAccept = () =>
      handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'accepted' } }));
    const handleReject = () =>
      handleConsent(new CustomEvent('termly:consent', { detail: { consent: 'rejected' } }));

    window.addEventListener('termly:consent', handleConsent);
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
