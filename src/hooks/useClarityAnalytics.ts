import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useCookieConsent } from '@/hooks/useCookieConsent';
import {
  injectClarityScript,
  isSensitiveRoute,
  teardownClarityScript,
} from '@/lib/thirdPartyScripts';

/**
 * Loads Microsoft Clarity only when the user has explicitly granted cookie
 * consent and is not on a sensitive authentication route.
 */
export function useClarityAnalytics(): void {
  const { consent } = useCookieConsent();
  const { pathname } = useLocation();

  useEffect(() => {
    if (consent !== 'accepted' || isSensitiveRoute(pathname)) {
      teardownClarityScript();
      return;
    }

    injectClarityScript();
  }, [consent, pathname]);
}
