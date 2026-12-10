import {
  circuits,
  drivers2025,
  drivers2026,
  hypercars2026,
  lmgt3Teams2026,
  races2026,
} from "../data/wecData";

export const SITE_URL = "https://wec-pitwall.vercel.app";

export type SitemapChangeFreq =
  | "always"
  | "hourly"
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "never";

export interface SitemapRouteConfig {
  path: string;
  changefreq: SitemapChangeFreq;
  priority: string;
}

export interface SitemapUrlEntry {
  loc: string;
  lastmod: string;
  changefreq: SitemapChangeFreq;
  priority: string;
}

export interface BuildSitemapOptions {
  baseUrl?: string;
  lastmod?: string;
  date?: Date;
}

export const STATIC_PUBLIC_ROUTES: readonly SitemapRouteConfig[] = [
  { path: "/", changefreq: "daily", priority: "1.0" },
  { path: "/standings", changefreq: "weekly", priority: "0.9" },
  { path: "/schedule", changefreq: "weekly", priority: "0.9" },
  { path: "/drivers", changefreq: "monthly", priority: "0.8" },
  { path: "/teams", changefreq: "monthly", priority: "0.8" },
  { path: "/circuits", changefreq: "monthly", priority: "0.7" },
  { path: "/manufacturers", changefreq: "monthly", priority: "0.7" },
  { path: "/championship", changefreq: "weekly", priority: "0.8" },
  { path: "/timeline", changefreq: "weekly", priority: "0.7" },
  { path: "/le-mans", changefreq: "monthly", priority: "0.8" },
  { path: "/compare", changefreq: "monthly", priority: "0.7" },
  { path: "/privacy", changefreq: "yearly", priority: "0.3" },
  { path: "/cookie-policy", changefreq: "yearly", priority: "0.3" },
  { path: "/terms", changefreq: "yearly", priority: "0.3" },
];

const XML_ESCAPE_MAP: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&apos;",
};

export function escapeXml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => XML_ESCAPE_MAP[char]);
}

export function formatSitemapDate(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

function deduplicateIds(items: readonly { id: string }[]): string[] {
  const seen = new Set<string>();
  const ids: string[] = [];

  for (const item of items) {
    if (item.id && !seen.has(item.id)) {
      seen.add(item.id);
      ids.push(item.id);
    }
  }

  return ids;
}

function normalizeBaseUrl(baseUrl: string): string {
  return baseUrl.replace(/\/+$/, "");
}

export function getSitemapEntries(
  options: BuildSitemapOptions = {},
): SitemapUrlEntry[] {
  const baseUrl = normalizeBaseUrl(options.baseUrl ?? SITE_URL);
  const lastmod = options.lastmod ?? formatSitemapDate(options.date);

  const raceRoutes: SitemapRouteConfig[] = deduplicateIds(races2026).map(
    (id) => ({
      path: `/race/${encodeURIComponent(id)}`,
      changefreq: "weekly",
      priority: "0.7",
    }),
  );

  const circuitRoutes: SitemapRouteConfig[] = deduplicateIds(circuits).map(
    (id) => ({
      path: `/circuit/${encodeURIComponent(id)}`,
      changefreq: "monthly",
      priority: "0.6",
    }),
  );

  const teamRoutes: SitemapRouteConfig[] = deduplicateIds([
    ...hypercars2026,
    ...lmgt3Teams2026,
  ]).map((id) => ({
    path: `/teams/${encodeURIComponent(id)}`,
    changefreq: "monthly",
    priority: "0.5",
  }));

  const driverRoutes: SitemapRouteConfig[] = deduplicateIds([
    ...drivers2025,
    ...drivers2026,
  ]).map((id) => ({
    path: `/drivers/${encodeURIComponent(id)}`,
    changefreq: "monthly",
    priority: "0.5",
  }));

  const allRoutes: SitemapRouteConfig[] = [
    ...STATIC_PUBLIC_ROUTES,
    ...raceRoutes,
    ...circuitRoutes,
    ...teamRoutes,
    ...driverRoutes,
  ];

  const seenLocs = new Set<string>();
  const entries: SitemapUrlEntry[] = [];

  for (const route of allRoutes) {
    const loc = `${baseUrl}${route.path}`;
    if (seenLocs.has(loc)) {
      continue;
    }
    seenLocs.add(loc);
    entries.push({
      loc,
      lastmod,
      changefreq: route.changefreq,
      priority: route.priority,
    });
  }

  return entries;
}

export function buildSitemapXml(options: BuildSitemapOptions = {}): string {
  const entries = getSitemapEntries(options);
  const urlLines = entries.map(
    (entry) =>
      `  <url><loc>${escapeXml(entry.loc)}</loc><lastmod>${escapeXml(entry.lastmod)}</lastmod><changefreq>${escapeXml(entry.changefreq)}</changefreq><priority>${escapeXml(entry.priority)}</priority></url>`,
  );

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urlLines,
    "</urlset>",
    "",
  ].join("\n");
}
