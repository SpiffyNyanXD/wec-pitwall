const CLARITY_TAG_ID = 'x0sidpdwxq';
const CLARITY_SCRIPT_ID = 'microsoft-clarity';
const CLARITY_SRC = `https://www.clarity.ms/tag/${CLARITY_TAG_ID}?ref=bwt`;

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };

declare global {
  interface Window {
    clarity?: ClarityFn;
  }
}

function isClarityInjected(): boolean {
  return Boolean(
    document.getElementById(CLARITY_SCRIPT_ID) ||
      document.querySelector(`script[src="${CLARITY_SRC}"]`),
  );
}

function injectClarity(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (isClarityInjected()) {
    return;
  }

  if (!window.clarity) {
    const clarityStub: ClarityFn = (...args: unknown[]) => {
      clarityStub.q = clarityStub.q || [];
      clarityStub.q.push(args);
    };
    clarityStub.q = [];
    window.clarity = clarityStub;
  }

  const script = document.createElement('script');
  script.id = CLARITY_SCRIPT_ID;
  script.async = true;
  script.src = CLARITY_SRC;

  const firstScript = document.getElementsByTagName('script')[0];
  if (firstScript?.parentNode) {
    firstScript.parentNode.insertBefore(script, firstScript);
  } else {
    document.head.appendChild(script);
  }
}

export function loadClarity(): void {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return;
  }

  if (isClarityInjected()) {
    return;
  }

  if (document.readyState === 'complete') {
    injectClarity();
    return;
  }

  window.addEventListener('load', injectClarity, { once: true });
}
