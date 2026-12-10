import '@/__mocks__/textEncoderPolyfill';
import fs from 'node:fs';
import path from 'node:path';
import { act, render } from '@testing-library/react';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { CookieConsentListener } from '@/components/CookieConsentListener';
import { ThirdPartyScripts } from '@/components/ThirdPartyScripts';
import { useClarityAnalytics } from '@/hooks/useClarityAnalytics';
import {
  CLARITY_SCRIPT_ID,
  CLARITY_SCRIPT_SRC,
  isSensitiveRoute,
  TERMLY_SCRIPT_ID,
  TERMLY_SCRIPT_SRC,
} from '@/lib/thirdPartyScripts';

jest.mock('@/lib/posthog', () => ({
  posthog: {
    opt_in_capturing: jest.fn(),
    opt_out_capturing: jest.fn(),
    capture: jest.fn(),
  },
}));

const CONSENT_KEY = 'wec_cookie_consent';

function ClarityOnlyHarness() {
  useClarityAnalytics();
  return null;
}

function NavigationHarness({
  onReady,
}: {
  onReady: (navigate: ReturnType<typeof useNavigate>) => void;
}) {
  const navigate = useNavigate();
  onReady(navigate);
  return <ThirdPartyScripts />;
}

describe('index.html third-party script hygiene', () => {
  const indexHtmlPath = path.resolve(process.cwd(), 'index.html');
  const indexHtml = fs.readFileSync(indexHtmlPath, 'utf8');

  it('contains no inline Microsoft Clarity script block', () => {
    expect(indexHtml).not.toContain('clarity.ms');
    expect(indexHtml).not.toContain('x0sidpdwxq');

    const executableInlineScripts = [
      ...indexHtml.matchAll(/<script(?![^>]*\bsrc=)(?![^>]*type=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi),
    ];
    expect(executableInlineScripts).toHaveLength(0);
  });

  it('does not unconditionally load Termly in index.html', () => {
    expect(indexHtml).not.toContain('app.termly.io/resource-blocker');
  });

  it('preserves application/ld+json structured data blocks', () => {
    const jsonLdMatches = [
      ...indexHtml.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi),
    ];
    expect(jsonLdMatches).toHaveLength(2);
    for (const match of jsonLdMatches) {
      expect(() => JSON.parse(match[1])).not.toThrow();
    }
  });
});

describe('vercel.json Content-Security-Policy header', () => {
  const vercelJsonPath = path.resolve(process.cwd(), 'vercel.json');
  const vercelConfig = JSON.parse(fs.readFileSync(vercelJsonPath, 'utf8')) as {
    headers: Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
  };

  function getCspHeader(): string {
    const catchAllRule = vercelConfig.headers.find((rule) => rule.source === '/(.*)');
    expect(catchAllRule).toBeDefined();
    const cspHeader = catchAllRule?.headers.find(
      (header) => header.key === 'Content-Security-Policy'
    );
    expect(cspHeader).toBeDefined();
    return cspHeader!.value;
  }

  function parseDirectives(csp: string): Record<string, string> {
    return csp.split(';').reduce<Record<string, string>>((acc, rawDirective) => {
      const trimmed = rawDirective.trim();
      if (!trimmed) return acc;
      const [name, ...rest] = trimmed.split(/\s+/);
      acc[name] = rest.join(' ');
      return acc;
    }, {});
  }

  it('defines Content-Security-Policy on /(.*) with required directives', () => {
    const directives = parseDirectives(getCspHeader());

    expect(directives['object-src']).toBe("'none'");
    expect(directives['base-uri']).toBe("'self'");
    expect(directives['script-src']).toBeDefined();
    expect(directives['connect-src']).toBeDefined();
    expect(directives['frame-src']).toBeDefined();
  });

  it('forbids unsafe-inline and unsafe-eval in script-src', () => {
    const directives = parseDirectives(getCspHeader());
    const scriptSrc = directives['script-src'];

    expect(scriptSrc).not.toContain("'unsafe-inline'");
    expect(scriptSrc).not.toContain("'unsafe-eval'");
  });

  it('allowlists only required first-party and vendor origins', () => {
    const directives = parseDirectives(getCspHeader());

    expect(directives['script-src']).toContain("'self'");
    expect(directives['script-src']).toContain('https://app.termly.io');
    expect(directives['script-src']).toContain('https://www.clarity.ms');
    expect(directives['script-src']).toContain('https://scripts.clarity.ms');
    expect(directives['script-src']).toContain('https://eu.i.posthog.com');
    expect(directives['script-src']).toContain('https://va.vercel-scripts.com');

    expect(directives['connect-src']).toContain('https://*.supabase.co');
    expect(directives['connect-src']).toContain('https://eu.i.posthog.com');
    expect(directives['connect-src']).toContain('https://*.ingest.sentry.io');
    expect(directives['connect-src']).toContain('https://www.clarity.ms');
    expect(directives['connect-src']).toContain('https://app.termly.io');
    expect(directives['connect-src']).toContain('https://vitals.vercel-insights.com');

    expect(directives['frame-src']).toContain("'self'");
    expect(directives['frame-src']).toContain('https://app.termly.io');
  });

  it('preserves Cache-Control no-store headers on auth routes', () => {
    for (const route of ['/auth', '/login', '/reset-password']) {
      const rule = vercelConfig.headers.find((entry) => entry.source === route);
      expect(rule).toBeDefined();
      const cacheHeader = rule?.headers.find((header) => header.key === 'Cache-Control');
      expect(cacheHeader?.value).toBe('no-store, no-cache');
    }
  });
});

describe('isSensitiveRoute', () => {
  it('matches auth, login, and reset-password paths', () => {
    expect(isSensitiveRoute('/auth')).toBe(true);
    expect(isSensitiveRoute('/auth/callback')).toBe(true);
    expect(isSensitiveRoute('/login')).toBe(true);
    expect(isSensitiveRoute('/reset-password')).toBe(true);
    expect(isSensitiveRoute('/RESET-PASSWORD')).toBe(true);
    expect(isSensitiveRoute('/')).toBe(false);
    expect(isSensitiveRoute('/standings')).toBe(false);
    expect(isSensitiveRoute('/drivers')).toBe(false);
  });
});

describe('Microsoft Clarity and Termly consent/route gating', () => {
  beforeEach(() => {
    localStorage.clear();
    document.head.innerHTML = '';
    delete window.clarity;
    delete window.displayPreferenceModal;
    delete window.Termly;
  });

  it('does not inject Clarity when consent is pending', () => {
    window.displayPreferenceModal = jest.fn();
    window.Termly = { getConsentState: () => 'pending' };

    render(
      <MemoryRouter initialEntries={['/']}>
        <ClarityOnlyHarness />
      </MemoryRouter>
    );

    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
    expect(document.querySelector('script[src*="clarity.ms"]')).toBeNull();
  });

  it('does not inject Clarity when consent is rejected', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'rejected', version: '1', timestamp: Date.now() })
    );

    render(
      <MemoryRouter initialEntries={['/standings']}>
        <ClarityOnlyHarness />
      </MemoryRouter>
    );

    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
  });

  it('does not inject Clarity when Termly is blocked', () => {
    // No displayPreferenceModal and no stored consent => blocked
    render(
      <MemoryRouter initialEntries={['/standings']}>
        <ClarityOnlyHarness />
      </MemoryRouter>
    );

    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
  });

  it.each(['/auth', '/login', '/reset-password'])(
    'does not inject Clarity or Termly on sensitive route %s even when consent is accepted',
    (sensitivePath) => {
      localStorage.setItem(
        CONSENT_KEY,
        JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() })
      );

      render(
        <MemoryRouter initialEntries={[sensitivePath]}>
          <ThirdPartyScripts />
        </MemoryRouter>
      );

      expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
      expect(document.querySelector('script[src*="clarity.ms"]')).toBeNull();
      expect(document.getElementById(TERMLY_SCRIPT_ID)).toBeNull();
      expect(document.querySelector('script[src*="termly.io"]')).toBeNull();
    }
  );

  it('injects Clarity and Termly on public routes when consent is accepted', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() })
    );

    render(
      <MemoryRouter initialEntries={['/standings']}>
        <ThirdPartyScripts />
      </MemoryRouter>
    );

    const clarityScript = document.getElementById(CLARITY_SCRIPT_ID) as HTMLScriptElement | null;
    expect(clarityScript).not.toBeNull();
    expect(clarityScript?.src).toBe(CLARITY_SCRIPT_SRC);
    expect(clarityScript?.async).toBe(true);

    const termlyScript = document.getElementById(TERMLY_SCRIPT_ID) as HTMLScriptElement | null;
    expect(termlyScript).not.toBeNull();
    expect(termlyScript?.src).toBe(TERMLY_SCRIPT_SRC);
  });

  it('injects Clarity asynchronously only after user grants consent', () => {
    window.displayPreferenceModal = jest.fn();
    window.Termly = { getConsentState: () => 'pending' };

    render(
      <MemoryRouter initialEntries={['/']}>
        <CookieConsentListener />
        <ThirdPartyScripts />
      </MemoryRouter>
    );

    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();

    act(() => {
      window.dispatchEvent(
        new CustomEvent('termly:consent', { detail: { consent: 'accepted' } })
      );
    });

    const clarityScript = document.getElementById(CLARITY_SCRIPT_ID) as HTMLScriptElement | null;
    expect(clarityScript).not.toBeNull();
    expect(clarityScript?.src).toBe(CLARITY_SCRIPT_SRC);
  });

  it('tears down Clarity and Termly when navigating from a public route to /auth or /reset-password', () => {
    localStorage.setItem(
      CONSENT_KEY,
      JSON.stringify({ status: 'accepted', version: '1', timestamp: Date.now() })
    );

    let navigateFn: ReturnType<typeof useNavigate> | null = null;
    render(
      <MemoryRouter initialEntries={['/']}>
        <NavigationHarness
          onReady={(nav) => {
            navigateFn = nav;
          }}
        />
      </MemoryRouter>
    );

    expect(document.getElementById(CLARITY_SCRIPT_ID)).not.toBeNull();
    expect(document.getElementById(TERMLY_SCRIPT_ID)).not.toBeNull();

    const stopSpy = jest.fn();
    window.clarity = stopSpy;

    act(() => {
      navigateFn?.('/auth');
    });

    expect(stopSpy).toHaveBeenCalledWith('stop');
    expect(window.clarity).toBeUndefined();
    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(TERMLY_SCRIPT_ID)).toBeNull();

    act(() => {
      navigateFn?.('/reset-password');
    });

    expect(document.getElementById(CLARITY_SCRIPT_ID)).toBeNull();
    expect(document.getElementById(TERMLY_SCRIPT_ID)).toBeNull();
  });
});
