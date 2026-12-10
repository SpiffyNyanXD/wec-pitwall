export const SITE_URL = 'https://wec-pitwall.vercel.app';
export const SITE_BRAND = 'WEC Pitwall';
export const OG_IMAGE_URL = `${SITE_URL}/og-image.png`;
export const OG_IMAGE_WIDTH = 1200;
export const OG_IMAGE_HEIGHT = 630;
export const OG_IMAGE_ALT = 'WEC Pitwall — FIA World Endurance Championship Analytics Platform';

export type PublicRouteKey =
  | '/'
  | '/le-mans'
  | '/standings'
  | '/schedule'
  | '/drivers'
  | '/teams'
  | '/timeline'
  | '/circuits'
  | '/manufacturers'
  | '/championship'
  | '/compare'
  | '/privacy'
  | '/cookie-policy'
  | '/terms';

export interface RouteSeoMetadata {
  path: PublicRouteKey;
  title: string;
  description: string;
  h1?: string;
}

export const SEO_METADATA: Record<PublicRouteKey, RouteSeoMetadata> = {
  '/': {
    path: '/',
    title: 'WEC Pitwall | 2026 FIA WEC Standings & Schedule',
    description:
      'Track 2026 FIA World Endurance Championship standings, race schedule, 24 Hours of Le Mans, Hypercar and LMGT3 teams, and drivers.',
    h1: '2026 FIA WEC Standings, Schedule & Analytics',
  },
  '/le-mans': {
    path: '/le-mans',
    title: '24 Hours of Le Mans 2026 | WEC Pitwall',
    description:
      'Follow the 2026 24 Hours of Le Mans at Circuit de la Sarthe — race countdown, track guide, Hypercar & LMGT3 history, and key stats.',
    h1: '24 Hours of Le Mans 2026',
  },
  '/standings': {
    path: '/standings',
    title: '2026 WEC Championship Standings | WEC Pitwall',
    description:
      '2026 FIA WEC Championship standings for Hypercar drivers, manufacturers, and LMGT3 teams updated after every round of the season.',
    h1: 'WEC Championship Standings',
  },
  '/schedule': {
    path: '/schedule',
    title: '2026 WEC Schedule & Calendar | WEC Pitwall',
    description:
      'Full 2026 FIA WEC schedule and race calendar — dates, circuits, and results for all 8 rounds including the 24 Hours of Le Mans.',
    h1: '2026 WEC Schedule & Calendar',
  },
  '/drivers': {
    path: '/drivers',
    title: 'WEC Drivers 2026 | WEC Pitwall',
    description:
      'Explore all 2026 FIA WEC Hypercar and LMGT3 drivers — career statistics, team lineups, championship points, and race history.',
    h1: 'WEC Drivers',
  },
  '/teams': {
    path: '/teams',
    title: 'WEC Teams 2026 | WEC Pitwall',
    description:
      'Explore all 2026 FIA WEC Hypercar and LMGT3 teams — entry lists, manufacturer cars, driver lineups, standings, and race results.',
    h1: 'WEC Teams',
  },
  '/timeline': {
    path: '/timeline',
    title: 'WEC Season Timeline & Results | WEC Pitwall',
    description:
      'FIA WEC season timeline and race results — round-by-round winners, pole positions, points progression, and championship milestones.',
    h1: 'WEC Season Timeline',
  },
  '/circuits': {
    path: '/circuits',
    title: 'WEC Circuits 2026 | WEC Pitwall',
    description:
      '2026 FIA WEC race circuits — track layouts, lap records, and endurance race history for Le Mans, Spa-Francorchamps, Imola, and Bahrain.',
  },
  '/manufacturers': {
    path: '/manufacturers',
    title: 'WEC Manufacturers Championship 2026 | WEC Pitwall',
    description:
      '2026 FIA WEC Manufacturers Championship — Toyota, Ferrari, BMW, Alpine, Aston Martin, Cadillac, Peugeot, and Genesis Hypercar entries.',
  },
  '/championship': {
    path: '/championship',
    title: 'WEC Championship Battle | WEC Pitwall',
    description:
      'WEC Championship progression charts — track how Hypercar and LMGT3 title fights evolved round by round across 2024, 2025, and 2026.',
  },
  '/compare': {
    path: '/compare',
    title: 'WEC Driver Comparison | WEC Pitwall',
    description:
      'Head-to-head FIA WEC driver comparison — compare championship points, wins, podiums, pole positions, and fastest laps side by side.',
  },
  '/privacy': {
    path: '/privacy',
    title: 'Privacy Policy | WEC Pitwall',
    description:
      'WEC Pitwall Privacy Policy — learn how we collect, process, and protect your personal data on the FIA WEC analytics platform.',
  },
  '/cookie-policy': {
    path: '/cookie-policy',
    title: 'Cookie Policy | WEC Pitwall',
    description:
      'WEC Pitwall Cookie Policy — details on essential, analytics, and preference cookies used across the FIA WEC companion platform.',
  },
  '/terms': {
    path: '/terms',
    title: 'Terms of Use | WEC Pitwall',
    description:
      'WEC Pitwall Terms of Use — guidelines, disclaimers, and conditions for using our fan-made FIA World Endurance Championship platform.',
  },
};

export const PUBLIC_STATIC_ROUTES: PublicRouteKey[] = Object.keys(
  SEO_METADATA
) as PublicRouteKey[];

export function getCanonicalUrl(routePath?: string): string {
  if (!routePath || routePath === '/') {
    return SITE_URL;
  }
  const normalized = routePath.startsWith('/') ? routePath : `/${routePath}`;
  return `${SITE_URL}${normalized}`;
}

export function formatSeoTitle(title: string): string {
  const trimmed = title.trim();
  if (!trimmed) {
    return SITE_BRAND;
  }
  if (trimmed.includes(SITE_BRAND)) {
    return trimmed;
  }
  return `${trimmed} | ${SITE_BRAND}`;
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export function injectRouteSeoIntoHtml(html: string, routeKey: PublicRouteKey): string {
  const meta = SEO_METADATA[routeKey];
  const title = escapeHtml(formatSeoTitle(meta.title));
  const description = escapeHtml(meta.description);
  const canonical = escapeHtml(getCanonicalUrl(meta.path));

  let output = html;

  output = output.replace(
    /<title\b[^>]*>[\s\S]*?<\/title>/i,
    () => `<title data-rh="true">${title}</title>`
  );

  output = output.replace(
    /<meta\b[^>]*name=["']description["'][^>]*\/?>/i,
    () => `<meta name="description" content="${description}" data-rh="true" />`
  );

  output = output.replace(
    /<link\b[^>]*rel=["']canonical["'][^>]*\/?>/i,
    () => `<link rel="canonical" href="${canonical}" data-rh="true" />`
  );

  output = output.replace(
    /<meta\b[^>]*property=["']og:title["'][^>]*\/?>/i,
    () => `<meta property="og:title" content="${title}" data-rh="true" />`
  );

  output = output.replace(
    /<meta\b[^>]*property=["']og:description["'][^>]*\/?>/i,
    () => `<meta property="og:description" content="${description}" data-rh="true" />`
  );

  output = output.replace(
    /<meta\b[^>]*property=["']og:url["'][^>]*\/?>/i,
    () => `<meta property="og:url" content="${canonical}" data-rh="true" />`
  );

  output = output.replace(
    /<meta\b[^>]*name=["']twitter:title["'][^>]*\/?>/i,
    () => `<meta name="twitter:title" content="${title}" data-rh="true" />`
  );

  output = output.replace(
    /<meta\b[^>]*name=["']twitter:description["'][^>]*\/?>/i,
    () => `<meta name="twitter:description" content="${description}" data-rh="true" />`
  );

  return output;
}
