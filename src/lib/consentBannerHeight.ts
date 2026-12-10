export const CONSENT_BANNER_HEIGHT_VAR = '--consent-banner-height';
export const CONSENT_BANNER_SELECTOR = '.t-consentPrompt';

export function setConsentBannerHeight(heightPx: number): void {
  if (typeof document === 'undefined') return;
  const normalized = Number.isFinite(heightPx) ? Math.max(0, Math.ceil(heightPx)) : 0;
  document.documentElement.style.setProperty(CONSENT_BANNER_HEIGHT_VAR, `${normalized}px`);
}

export function resetConsentBannerHeight(): void {
  setConsentBannerHeight(0);
}

export function measureConsentBannerHeight(element: Element | null): number {
  if (!element || !element.isConnected) return 0;

  if (element instanceof HTMLElement && element.hidden) {
    return 0;
  }

  let isFixed = false;
  if (typeof window !== 'undefined' && typeof window.getComputedStyle === 'function') {
    const style = window.getComputedStyle(element);
    if (style.display === 'none' || style.visibility === 'hidden') {
      return 0;
    }
    isFixed = style.position === 'fixed';
  }

  const rect = element.getBoundingClientRect();
  if (rect.height > 0) {
    if (
      isFixed &&
      typeof window !== 'undefined' &&
      window.innerHeight > 0 &&
      rect.bottom > 0 &&
      rect.bottom < window.innerHeight
    ) {
      return Math.ceil(window.innerHeight - rect.top);
    }
    return Math.ceil(rect.height);
  }

  if (element instanceof HTMLElement && element.offsetHeight > 0) {
    return Math.ceil(element.offsetHeight);
  }

  return 0;
}

export function observeConsentBannerHeight(): () => void {
  if (typeof document === 'undefined' || !document.body) {
    return () => {};
  }

  let observedBanner: Element | null = null;

  const syncHeight = () => {
    const banner = document.querySelector(CONSENT_BANNER_SELECTOR);

    if (banner !== observedBanner) {
      resizeObserver?.disconnect();
      observedBanner = banner;
      if (banner) {
        resizeObserver?.observe(banner);
      }
    }

    setConsentBannerHeight(measureConsentBannerHeight(banner));
  };

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => {
          setConsentBannerHeight(measureConsentBannerHeight(observedBanner));
        })
      : null;

  const mutationObserver =
    typeof MutationObserver !== 'undefined'
      ? new MutationObserver(() => {
          syncHeight();
        })
      : null;

  syncHeight();

  mutationObserver?.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ['style', 'class', 'hidden'],
  });

  return () => {
    mutationObserver?.disconnect();
    resizeObserver?.disconnect();
    observedBanner = null;
    resetConsentBannerHeight();
  };
}
