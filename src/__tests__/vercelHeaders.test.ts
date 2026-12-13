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

interface VercelRewriteRule {
  source: string;
  destination: string;
}

interface VercelConfig {
  rewrites?: VercelRewriteRule[];
  headers?: VercelHeaderRule[];
}

const repoRoot = path.resolve(__dirname, '../..');
const vercelConfigPath = path.join(repoRoot, 'vercel.json');

const loadVercelConfig = (): VercelConfig => {
  const raw = fs.readFileSync(vercelConfigPath, 'utf-8');
  return JSON.parse(raw) as VercelConfig;
};

const getHeaderValue = (rule: VercelHeaderRule | undefined, key: string): string | undefined =>
  rule?.headers.find((header) => header.key.toLowerCase() === key.toLowerCase())?.value;

describe('Vercel Cache-Control header configuration', () => {
  const config = loadVercelConfig();
  const headerRules = config.headers ?? [];

  it('serves content-hashed /assets/(.*) files with immutable 1-year Cache-Control', () => {
    const assetsRule = headerRules.find((rule) => rule.source === '/assets/(.*)');
    expect(assetsRule).toBeDefined();
    expect(getHeaderValue(assetsRule, 'Cache-Control')).toBe(
      'public, max-age=31536000, immutable'
    );
  });

  it.each(['/auth', '/login', '/reset-password'])(
    'preserves no-store, no-cache Cache-Control for %s',
    (route) => {
      const rule = headerRules.find((entry) => entry.source === route);
      expect(rule).toBeDefined();
      expect(getHeaderValue(rule, 'Cache-Control')).toBe('no-store, no-cache');
    }
  );

  it('does not mark / or /index.html as immutable via any wildcard or direct rule', () => {
    const immutableRules = headerRules.filter((rule) => {
      const cacheControl = getHeaderValue(rule, 'Cache-Control') ?? '';
      return cacheControl.toLowerCase().includes('immutable');
    });

    expect(immutableRules.length).toBeGreaterThan(0);

    for (const rule of immutableRules) {
      const pattern = new RegExp(`^${rule.source}$`);
      expect(pattern.test('/')).toBe(false);
      expect(pattern.test('/index.html')).toBe(false);
    }
  });

  it('preserves the SPA rewrite to /index.html', () => {
    expect(config.rewrites).toEqual(
      expect.arrayContaining([
        {
          source: '/(.*)',
          destination: '/index.html',
        },
      ])
    );
  });

  it('does not contain an unhashed public/assets directory', () => {
    const publicAssetsDir = path.join(repoRoot, 'public', 'assets');
    expect(fs.existsSync(publicAssetsDir)).toBe(false);
  });
});
