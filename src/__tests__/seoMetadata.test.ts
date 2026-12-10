import {
  PUBLIC_STATIC_ROUTES,
  SEO_METADATA,
  SITE_BRAND,
  SITE_URL,
  escapeHtml,
  formatSeoTitle,
  getCanonicalUrl,
  injectRouteSeoIntoHtml,
  type PublicRouteKey,
} from '@/lib/seoMetadata';

const EXPECTED_ROUTES: PublicRouteKey[] = [
  '/',
  '/le-mans',
  '/standings',
  '/schedule',
  '/drivers',
  '/teams',
  '/timeline',
  '/circuits',
  '/manufacturers',
  '/championship',
  '/compare',
  '/privacy',
  '/cookie-policy',
  '/terms',
];

const STOPWORDS = new Set([
  'a',
  'an',
  'and',
  'at',
  'by',
  'for',
  'how',
  'in',
  'of',
  'on',
  'or',
  'the',
  'to',
  'with',
]);

function countMaxKeywordRepetition(text: string): number {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));

  const counts = new Map<string, number>();
  let max = 0;
  for (const word of words) {
    const next = (counts.get(word) ?? 0) + 1;
    counts.set(word, next);
    if (next > max) max = next;
  }
  return max;
}

describe('SEO metadata registry', () => {
  it('covers every expected public static route', () => {
    expect([...PUBLIC_STATIC_ROUTES].sort()).toEqual([...EXPECTED_ROUTES].sort());
  });

  it('has unique titles, unique descriptions, and unique canonical URLs', () => {
    const titles = PUBLIC_STATIC_ROUTES.map((r) => SEO_METADATA[r].title);
    const descriptions = PUBLIC_STATIC_ROUTES.map((r) => SEO_METADATA[r].description);
    const canonicals = PUBLIC_STATIC_ROUTES.map((r) => getCanonicalUrl(SEO_METADATA[r].path));

    expect(new Set(titles).size).toBe(PUBLIC_STATIC_ROUTES.length);
    expect(new Set(descriptions).size).toBe(PUBLIC_STATIC_ROUTES.length);
    expect(new Set(canonicals).size).toBe(PUBLIC_STATIC_ROUTES.length);
  });

  it('enforces title and description character limits and brand inclusion', () => {
    for (const route of PUBLIC_STATIC_ROUTES) {
      const { title, description, path } = SEO_METADATA[route];
      expect(path).toBe(route);
      expect(title).toContain(SITE_BRAND);
      expect(title.length).toBeGreaterThanOrEqual(20);
      expect(title.length).toBeLessThanOrEqual(60);
      expect(description.length).toBeGreaterThanOrEqual(80);
      expect(description.length).toBeLessThanOrEqual(160);
    }
  });

  it('prevents keyword stuffing in titles, descriptions, and H1 headings', () => {
    for (const route of PUBLIC_STATIC_ROUTES) {
      const { title, description, h1 } = SEO_METADATA[route];
      // Exclude brand suffix when checking title repetition
      const titleWithoutBrand = title.replace(SITE_BRAND, '');
      expect(countMaxKeywordRepetition(titleWithoutBrand)).toBeLessThanOrEqual(1);
      expect(countMaxKeywordRepetition(description)).toBeLessThanOrEqual(2);
      if (h1) {
        expect(countMaxKeywordRepetition(h1)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('aligns core Semrush routes with expected titles and H1s', () => {
    expect(SEO_METADATA['/'].title).toBe('WEC Pitwall | 2026 FIA WEC Standings & Schedule');
    expect(SEO_METADATA['/'].h1).toBe('2026 FIA WEC Standings, Schedule & Analytics');
    expect(SEO_METADATA['/le-mans'].title).toBe('24 Hours of Le Mans 2026 | WEC Pitwall');
    expect(SEO_METADATA['/le-mans'].h1).toBe('24 Hours of Le Mans 2026');
    expect(SEO_METADATA['/le-mans'].description).toContain('2026');
    expect(SEO_METADATA['/le-mans'].description).toContain('Circuit de la Sarthe');
    expect(SEO_METADATA['/standings'].title).toBe('2026 WEC Championship Standings | WEC Pitwall');
    expect(SEO_METADATA['/standings'].h1).toBe('WEC Championship Standings');
    expect(SEO_METADATA['/schedule'].title).toBe('2026 WEC Schedule & Calendar | WEC Pitwall');
    expect(SEO_METADATA['/schedule'].h1).toBe('2026 WEC Schedule & Calendar');
    expect(SEO_METADATA['/drivers'].title).toBe('WEC Drivers 2026 | WEC Pitwall');
    expect(SEO_METADATA['/drivers'].h1).toBe('WEC Drivers');
    expect(SEO_METADATA['/teams'].title).toBe('WEC Teams 2026 | WEC Pitwall');
    expect(SEO_METADATA['/teams'].h1).toBe('WEC Teams');
    expect(SEO_METADATA['/timeline'].title).toBe('WEC Season Timeline & Results | WEC Pitwall');
    expect(SEO_METADATA['/timeline'].h1).toBe('WEC Season Timeline');
  });
});

describe('formatSeoTitle and getCanonicalUrl', () => {
  it('appends brand suffix when missing and avoids duplicating it when present', () => {
    expect(formatSeoTitle('Ferrari AF Corse')).toBe('Ferrari AF Corse | WEC Pitwall');
    expect(formatSeoTitle('24 Hours of Le Mans 2026 | WEC Pitwall')).toBe(
      '24 Hours of Le Mans 2026 | WEC Pitwall'
    );
    expect(formatSeoTitle('WEC Pitwall | 2026 FIA WEC Standings & Schedule')).toBe(
      'WEC Pitwall | 2026 FIA WEC Standings & Schedule'
    );
    expect(formatSeoTitle('Antonio Fuoco — WEC Pitwall')).toBe('Antonio Fuoco — WEC Pitwall');
    expect(formatSeoTitle('')).toBe('WEC Pitwall');
  });

  it('normalizes canonical URLs cleanly', () => {
    expect(getCanonicalUrl('/')).toBe(SITE_URL);
    expect(getCanonicalUrl(undefined)).toBe(SITE_URL);
    expect(getCanonicalUrl('/le-mans')).toBe(`${SITE_URL}/le-mans`);
    expect(getCanonicalUrl('standings')).toBe(`${SITE_URL}/standings`);
  });
});

describe('injectRouteSeoIntoHtml', () => {
  const sampleHtml = `<!doctype html>
<html lang="en">
  <head>
    <title data-rh="true">WEC Pitwall | 2026 FIA WEC Standings &amp; Schedule</title>
    <meta name="description" content="Default desc" data-rh="true" />
    <meta property="og:title" content="Default OG" data-rh="true" />
    <meta property="og:description" content="Default OG desc" data-rh="true" />
    <meta property="og:url" content="https://wec-pitwall.vercel.app" data-rh="true" />
    <meta property="og:type" content="website" />
    <meta name="twitter:card" content="summary_large_image" data-rh="true" />
    <meta name="twitter:title" content="Default Twitter" data-rh="true" />
    <meta name="twitter:description" content="Default Twitter desc" data-rh="true" />
    <link rel="canonical" href="https://wec-pitwall.vercel.app" data-rh="true" />
  </head>
  <body><div id="root"></div></body>
</html>`;

  it('injects route-specific escaped tags with data-rh="true" for /schedule', () => {
    const result = injectRouteSeoIntoHtml(sampleHtml, '/schedule');
    const expectedTitle = escapeHtml(SEO_METADATA['/schedule'].title);
    const expectedDesc = escapeHtml(SEO_METADATA['/schedule'].description);
    const expectedUrl = `${SITE_URL}/schedule`;

    expect(result).toContain(`<title data-rh="true">${expectedTitle}</title>`);
    expect(result).toContain(
      `<meta name="description" content="${expectedDesc}" data-rh="true" />`
    );
    expect(result).toContain(`<link rel="canonical" href="${expectedUrl}" data-rh="true" />`);
    expect(result).toContain(`<meta property="og:title" content="${expectedTitle}" data-rh="true" />`);
    expect(result).toContain(
      `<meta property="og:description" content="${expectedDesc}" data-rh="true" />`
    );
    expect(result).toContain(`<meta property="og:url" content="${expectedUrl}" data-rh="true" />`);
    expect(result).toContain(
      `<meta name="twitter:title" content="${expectedTitle}" data-rh="true" />`
    );
    expect(result).toContain(
      `<meta name="twitter:description" content="${expectedDesc}" data-rh="true" />`
    );
    // Preserves non-replaced tags
    expect(result).toContain('<meta property="og:type" content="website" />');
    expect(result).toContain(
      '<meta name="twitter:card" content="summary_large_image" data-rh="true" />'
    );
    // Ampersand is properly HTML-escaped
    expect(expectedTitle).toContain('&amp;');
  });

  it('escapes special HTML characters safely', () => {
    expect(escapeHtml('A & B "quoted" <tag>')).toBe('A &amp; B &quot;quoted&quot; &lt;tag&gt;');
  });
});
