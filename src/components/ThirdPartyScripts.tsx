import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useClarityAnalytics } from '@/hooks/useClarityAnalytics';
import {
  injectTermlyScript,
  isSensitiveRoute,
  removeTermlyScript,
} from '@/lib/thirdPartyScripts';

/**
 * Coordinates route-excluded and consent-gated third-party scripts:
 * - Termly CMP is loaded only on non-credential routes.
 * - Microsoft Clarity is loaded only on non-credential routes after cookie consent.
 */
export function ThirdPartyScripts(): null {
  const { pathname } = useLocation();

  useEffect(() => {
    if (isSensitiveRoute(pathname)) {
      removeTermlyScript();
      return;
    }

    injectTermlyScript();
  }, [pathname]);

  useClarityAnalytics();

  return null;
}
