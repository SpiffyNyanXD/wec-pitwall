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

const rootDir = process.cwd();
const vercelConfigPath = path.resolve(rootDir, 'vercel.json');
const indexHtmlPath = path.resolve(rootDir, 'index.html');
const clarityScriptPath = path.resolve(rootDir, 'public/clarity.js');

const vercelConfig: VercelConfig = JSON.parse(
  fs.readFileSync(vercelConfigPath, 'utf-8')
);

function getHeaderMap(source: string): Record<string, string> {
  const rule = vercelConfig.headers?.find((entry) => entry.source === source);
  expect(rule).toBeDefined();
  return Object.fromEntries(
    (rule?.headers ?? []).map((header) => [header.key, header.value])
  );
}

function getEffectiveHeadersForPath(requestPath: string): Record<string, string> {
  const effective: Record<string, string> = {};
  for (const rule of vercelConfig.headers ?? []) {
    const pattern = new RegExp(`^${rule.source}$`);
    if (pattern.test(requestPath)) {
      for (const header of rule.headers) {
        effective[header.key] = header.value;
      }
    }
  }
  return effective;
}

function parseCspDirectives(csp: string): Record<string, string[]> {
  return Object.fromEntries(
    csp
      .split(';')
      .map((directive) => directive.trim())
      .filter(Boolean)
      .map((directive) => {
        const [name, ...values] = directive.split(/\s+/);
        return [name, values];
      })
  );
}

describe('vercel.json security and cache headers', () => {
  it('defines all 6 baseline security headers globally on /(.*)', () => {
    const globalHeaders = getHeaderMap('/(.*)');

    expect(globalHeaders['Strict-Transport-Security']).toBe(
      'max-age=63072000; includeSubDomains; preload'
    );
    expect(globalHeaders['X-Frame-Options']).toBe('DENY');
    expect(globalHeaders['X-Content-Type-Options']).toBe('nosniff');
    expect(globalHeaders['Referrer-Policy']).toBe(
      'strict-origin-when-cross-origin'
    );
    expect(globalHeaders['Permissions-Policy']).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    expect(globalHeaders['Content-Security-Policy']).toBeDefined();
  });

  it('scopes Content-Security-Policy to verified origins without unsafe-inline scripts', () => {
    const globalHeaders = getHeaderMap('/(.*)');
    const directives = parseCspDirectives(
      globalHeaders['Content-Security-Policy']
    );

    expect(directives['default-src']).toEqual(["'self'"]);
    expect(directives['base-uri']).toEqual(["'self'"]);
    expect(directives['object-src']).toEqual(["'none'"]);
    expect(directives['frame-ancestors']).toEqual(["'none'"]);

    expect(directives['script-src']).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://app.termly.io',
        'https://www.clarity.ms',
        'https://*.clarity.ms',
        'https://eu-assets.i.posthog.com',
      ])
    );
    expect(directives['script-src']).not.toContain("'unsafe-inline'");
    expect(directives['script-src']).not.toContain("'unsafe-eval'");

    expect(directives['connect-src']).toEqual(
      expect.arrayContaining([
        "'self'",
        'https://*.supabase.co',
        'wss://*.supabase.co',
        'https://eu.i.posthog.com',
        'https://eu-assets.i.posthog.com',
        'https://*.ingest.sentry.io',
        'https://*.sentry.io',
        'https://www.clarity.ms',
        'https://*.clarity.ms',
        'https://app.termly.io',
        'https://vitals.vercel-insights.com',
      ])
    );

    expect(directives['frame-src']).toEqual(
      expect.arrayContaining(["'self'", 'https://app.termly.io'])
    );
    expect(directives['style-src']).toEqual(
      expect.arrayContaining(["'self'", "'unsafe-inline'"])
    );
    expect(directives['font-src']).toEqual(
      expect.arrayContaining(["'self'", 'data:'])
    );
    expect(directives['img-src']).toEqual(
      expect.arrayContaining(["'self'", 'data:', 'blob:', 'https:'])
    );
    expect(directives['worker-src']).toEqual(
      expect.arrayContaining(["'self'", 'blob:'])
    );
  });

  it('restricts Access-Control-Allow-Origin to the production origin instead of wildcard', () => {
    const globalHeaders = getHeaderMap('/(.*)');

    expect(globalHeaders['Access-Control-Allow-Origin']).toBe(
      'https://wec-pitwall.vercel.app'
    );
    expect(globalHeaders['Access-Control-Allow-Origin']).not.toBe('*');
  });

  it('sets immutable caching for hashed Vite assets under /assets/(.*)', () => {
    const assetHeaders = getHeaderMap('/assets/(.*)');

    expect(assetHeaders['Cache-Control']).toBe(
      'public, max-age=31536000, immutable'
    );
  });

  it.each([
    '/auth',
    '/auth/(.*)',
    '/login',
    '/reset-password',
    '/settings',
    '/settings/(.*)',
    '/favorites',
    '/favorites/(.*)',
    '/notifications',
    '/notifications/(.*)',
    '/data-request',
    '/data-request/(.*)',
  ])('configures no-store cache headers for %s', (source) => {
    const routeHeaders = getHeaderMap(source);

    expect(routeHeaders['Cache-Control']).toBe(
      'private, no-store, no-cache, must-revalidate'
    );
    expect(routeHeaders['Pragma']).toBe('no-cache');
  });

  it.each([
    '/auth',
    '/auth/callback',
    '/login',
    '/reset-password',
    '/settings',
    '/settings/profile',
    '/favorites',
    '/favorites/drivers',
    '/notifications',
    '/notifications/preferences',
    '/data-request',
    '/data-request/submit',
  ])('applies both global security headers and no-store caching to %s', (routePath) => {
    const headers = getEffectiveHeadersForPath(routePath);

    expect(headers['Content-Security-Policy']).toBeDefined();
    expect(headers['Strict-Transport-Security']).toBe(
      'max-age=63072000; includeSubDomains; preload'
    );
    expect(headers['X-Frame-Options']).toBe('DENY');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Permissions-Policy']).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
    expect(headers['Access-Control-Allow-Origin']).toBe(
      'https://wec-pitwall.vercel.app'
    );
    expect(headers['Cache-Control']).toBe(
      'private, no-store, no-cache, must-revalidate'
    );
    expect(headers['Pragma']).toBe('no-cache');
  });

  it('loads Microsoft Clarity via external static script /clarity.js instead of inline script', () => {
    const html = fs.readFileSync(indexHtmlPath, 'utf-8');

    expect(html).toContain('<script defer src="/clarity.js"></script>');
    expect(html).not.toMatch(/<script>\s*\(function\s*\(\s*c\s*,\s*l\s*,\s*a/);

    expect(fs.existsSync(clarityScriptPath)).toBe(true);
    const clarityJs = fs.readFileSync(clarityScriptPath, 'utf-8');
    expect(clarityJs).toContain('https://www.clarity.ms/tag/');
    expect(clarityJs).toContain('x0sidpdwxq');
  });
});
