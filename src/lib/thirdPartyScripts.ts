/**
 * Route and script helpers for third-party vendor scripts.
 *
 * Security notes:
 * - Microsoft Clarity and Termly CMP are vendor-managed unpinned scripts whose
 *   contents change without versioned URLs, so static Subresource Integrity
 *   (SRI) hashes cannot be pinned without breaking on vendor updates. Both are
 *   instead constrained by the Content-Security-Policy `script-src` allowlist
 *   in `vercel.json`.
 * - Any future version-pinned third-party `<script>` tags MUST specify both
 *   `crossOrigin = 'anonymous'` and an SRI `integrity` attribute.
 * - Termly retains `autoBlock=off` because analytics (PostHog and Clarity) are
 *   explicitly consent-gated in React. Neither Termly nor Clarity is loaded on
 *   sensitive authentication routes.
 */

export const SENSITIVE_ROUTE_PREFIXES = [
  '/auth',
  '/login',
  '/reset-password',
] as const;

export const CLARITY_PROJECT_ID = 'x0sidpdwxq';
export const CLARITY_SCRIPT_ID = 'clarity-analytics-script';
export const CLARITY_SCRIPT_SRC = `https://www.clarity.ms/tag/${CLARITY_PROJECT_ID}?ref=bwt`;

export const TERMLY_SCRIPT_ID = 'termly-cmp-script';
export const TERMLY_SCRIPT_SRC =
  'https://app.termly.io/resource-blocker/ff5c77aa-caca-4d6e-b6af-f7ef0e92df21?autoBlock=off';

export const CONSENT_CHANGE_EVENT = 'wec:cookie-consent-change';

interface ClarityFunction {
  (...args: unknown[]): void;
  q?: unknown[][];
}

declare global {
  interface Window {
    clarity?: ClarityFunction;
  }
}

export function isSensitiveRoute(pathname: string): boolean {
  const normalized = pathname.toLowerCase();
  return SENSITIVE_ROUTE_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(`${prefix}/`)
  );
}

export function injectClarityScript(): HTMLScriptElement | null {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    return null;
  }

  const existing =
    document.getElementById(CLARITY_SCRIPT_ID) ||
    document.querySelector(`script[src^="https://www.clarity.ms/tag/"]`);
  if (existing) {
    return existing as HTMLScriptElement;
  }

  if (typeof window.clarity !== 'function') {
    const clarityStub: ClarityFunction = (...args: unknown[]) => {
      clarityStub.q = clarityStub.q || [];
      clarityStub.q.push(args);
    };
    clarityStub.q = [];
    window.clarity = clarityStub;
  }

  const script = document.createElement('script');
  script.id = CLARITY_SCRIPT_ID;
  script.async = true;
  script.src = CLARITY_SCRIPT_SRC;
  document.head.appendChild(script);
  return script;
}

export function teardownClarityScript(): void {
  if (typeof window !== 'undefined' && typeof window.clarity === 'function') {
    try {
      window.clarity('stop');
    } catch {
      // Ignore vendor teardown errors
    }
    delete window.clarity;
  }

  if (typeof document === 'undefined') {
    return;
  }

  const byId = document.getElementById(CLARITY_SCRIPT_ID);
  if (byId) {
    byId.remove();
  }

  document
    .querySelectorAll('script[src*="clarity.ms/tag/"]')
    .forEach((node) => node.remove());
}

export function injectTermlyScript(): HTMLScriptElement | null {
  if (typeof document === 'undefined') {
    return null;
  }

  const existing =
    document.getElementById(TERMLY_SCRIPT_ID) ||
    document.querySelector('script[src^="https://app.termly.io/resource-blocker/"]');
  if (existing) {
    return existing as HTMLScriptElement;
  }

  const script = document.createElement('script');
  script.id = TERMLY_SCRIPT_ID;
  script.async = true;
  script.src = TERMLY_SCRIPT_SRC;
  script.dataset.loaded = 'loading';
  script.addEventListener('load', () => {
    script.dataset.loaded = 'true';
  });
  script.addEventListener('error', () => {
    script.dataset.loaded = 'error';
  });
  document.head.appendChild(script);
  return script;
}

export function removeTermlyScript(): void {
  if (typeof document === 'undefined') {
    return;
  }

  const byId = document.getElementById(TERMLY_SCRIPT_ID);
  if (byId) {
    byId.remove();
  }

  document
    .querySelectorAll('script[src^="https://app.termly.io/resource-blocker/"]')
    .forEach((node) => node.remove());
}
