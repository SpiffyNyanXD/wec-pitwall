import fs from 'fs';
import path from 'path';

interface VercelHeader {
  key: string;
  value: string;
}

interface VercelHeaderRule {
  source: string;
  headers: VercelHeader[];
}

interface VercelConfig {
  rewrites?: Array<{ source: string; destination: string }>;
  headers?: VercelHeaderRule[];
}

const repoRoot = path.resolve(__dirname, '..', '..');
const vercelConfigPath = path.join(repoRoot, 'vercel.json');
const indexHtmlPath = path.join(repoRoot, 'index.html');
const clarityScriptPath = path.join(repoRoot, 'public', 'clarity.js');

function parseCsp(cspValue: string): Record<string, string[]> {
  const directives: Record<string, string[]> = {};
  for (const part of cspValue.split(';')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const [name, ...tokens] = trimmed.split(/\s+/);
    directives[name] = tokens;
  }
  return directives;
}

describe('vercel.json security headers configuration', () => {
  const config: VercelConfig = JSON.parse(fs.readFileSync(vercelConfigPath, 'utf-8'));

  it('preserves the SPA catch-all rewrite to /index.html', () => {
    expect(config.rewrites).toContainEqual({
      source: '/(.*)',
      destination: '/index.html',
    });
  });

  it('preserves Cache-Control: no-store, no-cache on auth routes', () => {
    for (const route of ['/auth', '/login', '/reset-password']) {
      const rule = config.headers?.find((entry) => entry.source === route);
      expect(rule).toBeDefined();
      expect(rule?.headers).toContainEqual({
        key: 'Cache-Control',
        value: 'no-store, no-cache',
      });
    }
  });

  it('defines all six required security headers on /(.*)', () => {
    const globalRule = config.headers?.find((entry) => entry.source === '/(.*)');
    expect(globalRule).toBeDefined();

    const headerMap = new Map(globalRule?.headers.map((h) => [h.key, h.value]));

    expect(headerMap.get('X-Frame-Options')).toBe('DENY');
    expect(headerMap.get('X-Content-Type-Options')).toBe('nosniff');
    expect(headerMap.get('Referrer-Policy')).toBe('strict-origin-when-cross-origin');
    expect(headerMap.get('Strict-Transport-Security')).toBe(
      'max-age=31536000; includeSubDomains'
    );
    expect(headerMap.get('Strict-Transport-Security')).not.toContain('preload');

    const permissionsPolicy = headerMap.get('Permissions-Policy') ?? '';
    expect(permissionsPolicy).toContain('camera=()');
    expect(permissionsPolicy).toContain('microphone=()');
    expect(permissionsPolicy).toContain('geolocation=()');
    expect(permissionsPolicy).toContain('payment=()');

    expect(headerMap.get('Content-Security-Policy')).toBeDefined();
  });

  it('enforces strict CSP directives with required integration allowlists', () => {
    const globalRule = config.headers?.find((entry) => entry.source === '/(.*)');
    const cspValue =
      globalRule?.headers.find((h) => h.key === 'Content-Security-Policy')?.value ?? '';
    const directives = parseCsp(cspValue);

    expect(directives['default-src']).toEqual(["'self'"]);
    expect(directives['frame-ancestors']).toEqual(["'none'"]);
    expect(directives['object-src']).toEqual(["'none'"]);
    expect(directives['base-uri']).toEqual(["'self'"]);
    expect(directives['form-action']).toEqual(["'self'"]);

    // script-src: required origins and no unsafe-eval / unsafe-inline / wildcard https:
    expect(directives['script-src']).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://app.termly.io',
        'https://www.clarity.ms',
        'https://scripts.clarity.ms',
        'https://eu-assets.i.posthog.com',
        'https://va.vercel-scripts.com',
      ])
    );
    expect(directives['script-src']).not.toContain("'unsafe-eval'");
    expect(directives['script-src']).not.toContain("'unsafe-inline'");
    expect(directives['script-src']).not.toContain('https:');

    // connect-src
    expect(directives['connect-src']).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://*.supabase.co',
        'wss://*.supabase.co',
        'https://eu.i.posthog.com',
        'https://eu-assets.i.posthog.com',
        'https://*.ingest.sentry.io',
        'https://*.ingest.de.sentry.io',
        'https://*.ingest.us.sentry.io',
        'https://app.termly.io',
        'https://www.clarity.ms',
        'https://*.clarity.ms',
        'https://vitals.vercel-insights.com',
      ])
    );

    // frame-src, img-src, style-src, font-src, worker-src
    expect(directives['frame-src']).toEqual(
      expect.arrayContaining(["'self'", 'https://app.termly.io'])
    );
    expect(directives['img-src']).toEqual(
      expect.arrayContaining([
        "'self'",
        'data:',
        'blob:',
        'https://*.supabase.co',
        'https://cdn.dribbble.com',
      ])
    );
    expect(directives['style-src']).toEqual(
      expect.arrayContaining(["'self'", "'unsafe-inline'"])
    );
    expect(directives['font-src']).toEqual(
      expect.arrayContaining(["'self'", 'data:'])
    );
    expect(directives['worker-src']).toEqual(
      expect.arrayContaining(["'self'", 'blob:'])
    );
  });

  it('loads Clarity from static /clarity.js with no inline executable scripts in index.html', () => {
    expect(fs.existsSync(clarityScriptPath)).toBe(true);
    const html = fs.readFileSync(indexHtmlPath, 'utf-8');

    const doc = new DOMParser().parseFromString(html, 'text/html');
    const scriptElements = Array.from(doc.querySelectorAll('script'));

    const clarityScript = scriptElements.find(
      (script) => script.getAttribute('src') === '/clarity.js'
    );
    expect(clarityScript).toBeDefined();
    expect(clarityScript?.hasAttribute('defer')).toBe(true);

    const inlineExecutableScripts = scriptElements.filter((script) => {
      const hasSrc = script.hasAttribute('src');
      const isJsonLd =
        script.getAttribute('type')?.toLowerCase() === 'application/ld+json';
      return !hasSrc && !isJsonLd && (script.textContent?.trim().length ?? 0) > 0;
    });

    expect(inlineExecutableScripts).toHaveLength(0);
  });
});
