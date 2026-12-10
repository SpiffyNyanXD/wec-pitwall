import {
  circuits,
  drivers2025,
  drivers2026,
  getDriverById,
  getTeamById,
  hypercars2026,
  lmgt3Teams2026,
  races2026,
} from "@/data/wecData";
import {
  SITE_URL,
  STATIC_PUBLIC_ROUTES,
  buildSitemapXml,
  escapeXml,
  formatSitemapDate,
  getSitemapEntries,
} from "@/lib/sitemapBuilder";

describe("sitemapBuilder", () => {
  it("escapes XML special characters", () => {
    expect(escapeXml(`a & b < c > d "e" 'f'`)).toBe(
      "a &amp; b &lt; c &gt; d &quot;e&quot; &apos;f&apos;",
    );
  });

  it("formats lastmod as YYYY-MM-DD dynamically", () => {
    const fixedDate = new Date("2026-10-19T12:34:56.000Z");
    expect(formatSitemapDate(fixedDate)).toBe("2026-10-19");

    const xml = buildSitemapXml({ date: fixedDate });
    expect(xml).toContain("<lastmod>2026-10-19</lastmod>");
    expect(xml).not.toContain("<lastmod>2026-05-28</lastmod>");

    const defaultXml = buildSitemapXml();
    const today = new Date().toISOString().slice(0, 10);
    expect(defaultXml).toContain(`<lastmod>${today}</lastmod>`);
  });

  it("produces well-formed Sitemap 0.9 XML", () => {
    const xml = buildSitemapXml({ lastmod: "2026-10-19" });

    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(xml).toContain(
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    );
    expect(xml.trimEnd().endsWith("</urlset>")).toBe(true);

    const parsed = new DOMParser().parseFromString(xml, "application/xml");
    expect(parsed.getElementsByTagName("parsererror")).toHaveLength(0);

    const urlNodes = parsed.getElementsByTagName("url");
    expect(urlNodes.length).toBe(100);
  });

  it("includes all 100 expected 2026 public URLs without duplicates", () => {
    const entries = getSitemapEntries({ lastmod: "2026-10-19" });
    const locs = entries.map((entry) => entry.loc);
    const uniqueLocs = new Set(locs);

    expect(entries).toHaveLength(100);
    expect(uniqueLocs.size).toBe(100);

    // 14 public static routes
    expect(STATIC_PUBLIC_ROUTES).toHaveLength(14);
    for (const route of STATIC_PUBLIC_ROUTES) {
      expect(uniqueLocs.has(`${SITE_URL}${route.path}`)).toBe(true);
    }
    expect(uniqueLocs.has(`${SITE_URL}/terms`)).toBe(true);

    // 8 2026 races
    expect(races2026).toHaveLength(8);
    for (const race of races2026) {
      expect(uniqueLocs.has(`${SITE_URL}/race/${race.id}`)).toBe(true);
    }

    // 10 circuits including barcelona and monza
    expect(circuits).toHaveLength(10);
    for (const circuit of circuits) {
      expect(uniqueLocs.has(`${SITE_URL}/circuit/${circuit.id}`)).toBe(true);
    }
    expect(uniqueLocs.has(`${SITE_URL}/circuit/barcelona`)).toBe(true);
    expect(uniqueLocs.has(`${SITE_URL}/circuit/monza`)).toBe(true);

    // 21 2026 teams (18 Hypercar + 3 LMGT3)
    const expectedTeamIds = new Set([
      ...hypercars2026.map((team) => team.id),
      ...lmgt3Teams2026.map((team) => team.id),
    ]);
    expect(expectedTeamIds.size).toBe(21);
    for (const teamId of expectedTeamIds) {
      expect(uniqueLocs.has(`${SITE_URL}/teams/${teamId}`)).toBe(true);
    }

    // 47 active drivers (deduplicated drivers2025 + drivers2026)
    const expectedDriverIds = new Set([
      ...drivers2025.map((driver) => driver.id),
      ...drivers2026.map((driver) => driver.id),
    ]);
    expect(expectedDriverIds.size).toBe(47);
    for (const driverId of expectedDriverIds) {
      expect(uniqueLocs.has(`${SITE_URL}/drivers/${driverId}`)).toBe(true);
    }
  });

  it("ensures every dynamic driver, team, race, and circuit slug resolves in wecData", () => {
    const entries = getSitemapEntries({ lastmod: "2026-10-19" });
    const raceIds = new Set(races2026.map((race) => race.id));
    const circuitIds = new Set(circuits.map((circuit) => circuit.id));

    for (const entry of entries) {
      const pathname = entry.loc.replace(SITE_URL, "");

      if (pathname.startsWith("/drivers/")) {
        const driverId = decodeURIComponent(pathname.slice("/drivers/".length));
        expect(getDriverById(driverId)).toBeDefined();
      } else if (pathname.startsWith("/teams/")) {
        const teamId = decodeURIComponent(pathname.slice("/teams/".length));
        expect(getTeamById(teamId)).toBeDefined();
      } else if (pathname.startsWith("/race/")) {
        const raceId = decodeURIComponent(pathname.slice("/race/".length));
        expect(raceIds.has(raceId)).toBe(true);
      } else if (pathname.startsWith("/circuit/")) {
        const circuitId = decodeURIComponent(
          pathname.slice("/circuit/".length),
        );
        expect(circuitIds.has(circuitId)).toBe(true);
      }
    }
  });

  it("excludes all non-public and dead routes", () => {
    const xml = buildSitemapXml({ lastmod: "2026-10-19" });
    const excludedPaths = [
      "/cookie-preferences",
      "/drivers/pier-guidi",
      "/drivers/calado",
      "/auth",
      "/settings",
      "/favorites",
      "/notifications",
      "/reset-password",
      "/data-request",
    ];

    for (const path of excludedPaths) {
      expect(xml).not.toContain(`<loc>${SITE_URL}${path}</loc>`);
    }
  });
});
