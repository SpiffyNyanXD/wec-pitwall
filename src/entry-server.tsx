import React from 'react';
import { renderToPipeableStream } from 'react-dom/server';
import { Writable } from 'node:stream';
import { StaticRouter } from 'react-router-dom';
import * as HelmetAsync from 'react-helmet-async';
import { QueryClient, QueryClientProvider, dehydrate, type DehydratedState } from '@tanstack/react-query';
import { AppProviders, AppRoutes } from '@/App';
import { SEOServerContext, type CollectedSEO } from '@/components/SEOHead';
import { supabase } from '@/integrations/supabase/client';
import { rankHypercarDriversByCountback, mergeSplitHypercarDrivers, type HypercarDriverStandingRow } from '@/utils/driverStandings';
import {
  circuits,
  drivers2024,
  drivers2025,
  drivers2026,
  hypercars2026,
  lmgt3Teams2026,
  races2024,
  races2025,
  races2026,
  teams2024,
  teams2025,
} from '@/data/wecData';

// Handle CJS/ESM interop for react-helmet-async under Node ESM
const HelmetProvider =
  (HelmetAsync as unknown as { HelmetProvider?: typeof HelmetAsync.HelmetProvider; default?: typeof HelmetAsync }).HelmetProvider ??
  (HelmetAsync as unknown as { default: typeof HelmetAsync }).default.HelmetProvider;

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';

export {
  circuits,
  drivers2024,
  drivers2025,
  drivers2026,
  hypercars2026,
  lmgt3Teams2026,
  races2024,
  races2025,
  races2026,
  teams2024,
  teams2025,
};

function getFlagEmoji(countryCode: string) {
  if (!countryCode) return '🏁';
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
}

function abbreviateName(fullName: string) {
  if (!fullName) return '';
  const parts = fullName.trim().split(' ');
  if (parts.length === 1) return parts[0];
  return `${parts[0][0]}. ${parts.slice(1).join(' ')}`;
}

export interface SharedPrefetchResult {
  queryClient: QueryClient;
  dbRaceIds: string[];
  driverProfilesByName: Map<string, unknown>;
  teamProfilesByName: Map<string, unknown>;
  racesById: Map<string, unknown>;
  racesByCircuitSlug: Map<string, unknown>;
  baseState: DehydratedState | null;
}

export function createServerQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 1000 * 60 * 10,
        gcTime: 1000 * 60 * 60,
        retry: false,
        refetchOnWindowFocus: false,
      },
    },
  });
}

const circuitSlugToDbName: Record<string, string> = {
  qatar: 'Lusail',
  imola: 'Enzo e Dino Ferrari',
  spa: 'Spa',
  'le-mans': 'Sarthe',
  'sao-paulo': 'Interlagos',
  cota: 'Americas',
  fuji: 'Fuji',
  lusail: 'Lusail',
  bahrain: 'Bahrain',
  barcelona: 'Barcelona',
  monza: 'Monza',
  silverstone: 'Silverstone',
};

export async function prefetchSharedData(): Promise<SharedPrefetchResult> {
  const queryClient = createServerQueryClient();
  const dbRaceIds: string[] = [];
  const driverProfilesByName = new Map<string, unknown>();
  const teamProfilesByName = new Map<string, unknown>();
  const racesById = new Map<string, unknown>();
  const racesByCircuitSlug = new Map<string, unknown>();

  if (!supabase) {
    return {
      queryClient,
      dbRaceIds,
      driverProfilesByName,
      teamProfilesByName,
      racesById,
      racesByCircuitSlug,
      baseState: null,
    };
  }

  try {
    const [
      activeSeasonsRes,
      seasonsAllRes,
      races2026Res,
      allRacesRes,
      hcDriversRes,
      hcDriverStandingsRes,
      hcMfgRes,
      lmgt3DriversRes,
      lmgt3TeamsRes,
      seasonDriversRes,
      cars2026Res,
      driverProfilesRes,
      teamProfilesRes,
    ] = await Promise.all([
      supabase.from('seasons').select('id, year').eq('is_active', true).order('year', { ascending: false }),
      supabase.from('seasons').select('id, year'),
      supabase.from('races').select('*').eq('season_id', SEASON_2026_ID).order('scheduled_date'),
      supabase.from('races').select('*, seasons(year)').order('scheduled_date'),
      supabase.from('v_hypercar_drivers_standings').select('*').eq('season_id', SEASON_2026_ID).order('position'),
      supabase.from('v_hypercar_driver_standings').select('*').eq('season_id', SEASON_2026_ID).order('position'),
      supabase.from('v_hypercar_manufacturers_standings').select('*').eq('season_id', SEASON_2026_ID).order('position'),
      supabase.from('v_lmgt3_drivers_standings').select('*').eq('season_id', SEASON_2026_ID).order('position'),
      supabase.from('v_lmgt3_teams_standings').select('*').eq('season_id', SEASON_2026_ID).order('position'),
      supabase.from('drivers').select('full_name, cars!inner(season_id, car_number, team_name)').eq('cars.season_id', SEASON_2026_ID),
      supabase.from('cars').select('id, car_number, team_name, category, color, country, model, manufacturers(name), drivers(id, full_name)').eq('season_id', SEASON_2026_ID).order('category').order('car_number'),
      supabase.from('driver_profiles').select('*'),
      supabase.from('team_profiles').select('*'),
    ]);

    if (!activeSeasonsRes.error && activeSeasonsRes.data) {
      queryClient.setQueryData(['active-seasons'], activeSeasonsRes.data);
    }

    if (!seasonsAllRes.error && seasonsAllRes.data) {
      for (const s of seasonsAllRes.data) {
        queryClient.setQueryData(['season-by-year', s.year], s.id);
      }
    }

    // 2026 races normalized identically to useRaces
    if (!races2026Res.error && races2026Res.data) {
      const normalized = races2026Res.data.map((race) => ({
        ...race,
        round: race.round_number ?? null,
        flag: race.country_code ? getFlagEmoji(race.country_code) : '🏁',
        date: race.scheduled_date,
        duration: race.duration_hours ? `${race.duration_hours} Hours` : undefined,
        endDate: race.end_date ?? undefined,
      }));
      queryClient.setQueryData(['races', SEASON_2026_ID], normalized);
    }

    if (!allRacesRes.error && allRacesRes.data) {
      for (const r of allRacesRes.data) {
        dbRaceIds.push(r.id);
        racesById.set(r.id, r);
      }
      for (const [slug, dbName] of Object.entries(circuitSlugToDbName)) {
        const match = [...allRacesRes.data]
          .filter((r) => r.status !== 'test' && (r.circuit ?? '').toLowerCase().includes(dbName.toLowerCase()))
          .sort((a, b) => String(b.scheduled_date ?? '').localeCompare(String(a.scheduled_date ?? '')))[0];
        if (match) {
          racesByCircuitSlug.set(slug, {
            id: match.id,
            name: match.name,
            scheduled_date: match.scheduled_date,
            duration_hours: match.duration_hours,
            status: match.status,
            start_time_utc: match.start_time_utc,
          });
        }
      }
    }

    if (!hcDriversRes.error && hcDriversRes.data) {
      queryClient.setQueryData(
        ['hypercar-drivers', SEASON_2026_ID],
        hcDriversRes.data.map((r) => ({ ...r, total_points: Number(r.total_points) })),
      );
    }

    if (!hcDriverStandingsRes.error && hcDriverStandingsRes.data) {
      const baseRows: HypercarDriverStandingRow[] = hcDriverStandingsRes.data.map((r) => ({
        season_id: r.season_id,
        driver_id: r.driver_id,
        driver_name: r.driver_name,
        car_number: r.car_number,
        team_name: r.team_name,
        manufacturer: r.manufacturer,
        total_points: Number(r.total_points ?? 0),
        rounds_scored: r.rounds_scored,
        position: Number(r.position ?? 0),
      }));

      const raceIds = (races2026Res.data ?? []).map((r) => r.id);
      const driverIds = baseRows.map((r) => r.driver_id).filter((id): id is string => !!id);
      if (raceIds.length > 0 && driverIds.length > 0) {
        const [roundPointsRes, raceResultsRes, driversRes] = await Promise.all([
          supabase.from('driver_round_points').select('driver_id, race_id, car_id').in('race_id', raceIds).in('driver_id', driverIds),
          supabase.from('race_results').select('race_id, car_id, finish_position').in('race_id', raceIds),
          supabase.from('drivers').select('id, car_id').in('id', driverIds),
        ]);
        if (!roundPointsRes.error && !raceResultsRes.error && !driversRes.error) {
          const defaultCarMap = new Map<string, string>();
          for (const d of driversRes.data ?? []) defaultCarMap.set(d.id, d.car_id);
          const merged = mergeSplitHypercarDrivers(baseRows, roundPointsRes.data ?? [], defaultCarMap);
          const ranked = rankHypercarDriversByCountback(merged.rows, merged.roundEntries, raceResultsRes.data ?? [], defaultCarMap);
          queryClient.setQueryData(['hypercar-driver-standings', SEASON_2026_ID], ranked);
        } else {
          queryClient.setQueryData(['hypercar-driver-standings', SEASON_2026_ID], baseRows);
        }
      } else {
        queryClient.setQueryData(['hypercar-driver-standings', SEASON_2026_ID], baseRows);
      }
    }

    if (!hcMfgRes.error && hcMfgRes.data) {
      queryClient.setQueryData(
        ['manufacturers', SEASON_2026_ID],
        hcMfgRes.data.map((r) => ({ ...r, total_points: Number(r.total_points) })),
      );
    }

    if (!lmgt3DriversRes.error && lmgt3DriversRes.data) {
      queryClient.setQueryData(
        ['lmgt3-drivers', SEASON_2026_ID],
        lmgt3DriversRes.data.map((r) => ({ ...r, total_points: Number(r.total_points) })),
      );
    }

    if (!lmgt3TeamsRes.error && lmgt3TeamsRes.data) {
      queryClient.setQueryData(
        ['lmgt3-teams', SEASON_2026_ID],
        lmgt3TeamsRes.data.map((r) => ({ ...r, total_points: Number(r.total_points) })),
      );
    }

    if (!seasonDriversRes.error && seasonDriversRes.data) {
      const map: Record<string, string[]> = {};
      for (const r of seasonDriversRes.data) {
        const car = r?.cars as { car_number?: string } | null;
        const num = car?.car_number;
        if (!num) continue;
        if (!map[num]) map[num] = [];
        if (r?.full_name) map[num].push(abbreviateName(r.full_name));
      }
      const result: Record<string, string> = {};
      for (const num of Object.keys(map)) result[num] = map[num].join(' / ');
      queryClient.setQueryData(['drivers', SEASON_2026_ID], result);
    }

    if (!cars2026Res.error && cars2026Res.data) {
      const mappedCars = cars2026Res.data.map((row) => {
        const mfr = row.manufacturers as { name?: string } | null;
        const drv = row.drivers as Array<{ id: string; full_name?: string }> | null;
        return {
          id: row.id,
          carNumber: row.car_number,
          teamName: row.team_name,
          category: (row.category ?? '').toUpperCase(),
          manufacturer: mfr?.name ?? '',
          color: row.color ?? null,
          country: row.country ?? null,
          model: row.model ?? null,
          driverCount: drv?.length ?? 0,
          drivers: (drv ?? []).map((d) => d.full_name).filter((n): n is string => Boolean(n)),
        };
      });
      queryClient.setQueryData(['season-cars', SEASON_2026_ID], mappedCars);
    }

    if (!driverProfilesRes.error && driverProfilesRes.data) {
      for (const row of driverProfilesRes.data) {
        const key = String((row as { name?: string }).name ?? '').toLowerCase();
        if (key) driverProfilesByName.set(key, row);
      }
    }

    if (!teamProfilesRes.error && teamProfilesRes.data) {
      for (const row of teamProfilesRes.data) {
        const key = String((row as { name?: string }).name ?? '').toLowerCase();
        if (key) teamProfilesByName.set(key, row);
      }
    }
  } catch (err) {
    console.warn('[prerender] Supabase prefetch failed; continuing with static data:', err instanceof Error ? err.message : String(err));
  }

  return {
    queryClient,
    dbRaceIds,
    driverProfilesByName,
    teamProfilesByName,
    racesById,
    racesByCircuitSlug,
    baseState: dehydrate(queryClient),
  };
}

export function buildRouteQueryClient(url: string, shared: SharedPrefetchResult): { queryClient: QueryClient; dehydratedState: DehydratedState | null } {
  const queryClient = createServerQueryClient();

  if (shared.baseState) {
    // Only seed shared queries relevant to routes that consume them to keep embedded JSON lean
    if (
      url === '/' ||
      url === '/standings' ||
      url === '/schedule' ||
      url === '/teams' ||
      url === '/drivers' ||
      url === '/manufacturers' ||
      url === '/championship' ||
      url === '/timeline'
    ) {
      for (const query of shared.queryClient.getQueryCache().getAll()) {
        if (query.state.data !== undefined) {
          queryClient.setQueryData(query.queryKey, query.state.data);
        }
      }
    }
  }

  const raceMatch = url.match(/^\/race\/([^/]+)$/);
  if (raceMatch) {
    const id = raceMatch[1];
    if (shared.racesById.has(id)) {
      queryClient.setQueryData(['race-by-id', id], shared.racesById.get(id));
    }
  }

  const circuitMatch = url.match(/^\/circuit\/([^/]+)$/);
  if (circuitMatch) {
    const slug = circuitMatch[1];
    if (shared.racesByCircuitSlug.has(slug)) {
      queryClient.setQueryData(['circuit-race', slug], shared.racesByCircuitSlug.get(slug));
    }
  }

  const driverMatch = url.match(/^\/drivers\/([^/]+)$/);
  if (driverMatch) {
    const id = driverMatch[1];
    const lookupId = id === 'deletraz-2024' ? 'deletraz' : id;
    const allDrivers = [...drivers2026, ...drivers2025, ...drivers2024];
    const driver = allDrivers.find((d) => d.id === lookupId);
    if (driver) {
      const profile = shared.driverProfilesByName.get(driver.name.toLowerCase());
      if (profile) {
        queryClient.setQueryData(['driver-profile', driver.name], profile);
      }
    }
  }

  const teamMatch = url.match(/^\/teams\/([^/]+)$/);
  if (teamMatch) {
    const id = teamMatch[1];
    const allTeams = [...hypercars2026, ...lmgt3Teams2026, ...teams2025, ...teams2024];
    const team = allTeams.find((t) => t.id === id);
    if (team) {
      const profile = shared.teamProfilesByName.get(team.name.toLowerCase());
      if (profile) {
        queryClient.setQueryData(['team-profile', team.name], profile);
      }
    }
  }

  const hasEntries = queryClient.getQueryCache().getAll().length > 0;
  return {
    queryClient,
    dehydratedState: hasEntries ? dehydrate(queryClient) : null,
  };
}

export async function render(
  url: string,
  shared: SharedPrefetchResult,
): Promise<{ html: string; seo: CollectedSEO | null; dehydratedState: DehydratedState | null }> {
  const { queryClient, dehydratedState } = buildRouteQueryClient(url, shared);
  const helmetContext = {};
  let collectedSeo: CollectedSEO | null = null;

  const reportSEO = (meta: CollectedSEO) => {
    collectedSeo = meta;
  };

  const appElement = (
    <QueryClientProvider client={queryClient}>
      <HelmetProvider context={helmetContext}>
        <SEOServerContext.Provider value={reportSEO}>
          <AppProviders>
            <StaticRouter location={url}>
              <AppRoutes />
            </StaticRouter>
          </AppProviders>
        </SEOServerContext.Provider>
      </HelmetProvider>
    </QueryClientProvider>
  );

  const html = await new Promise<string>((resolve, reject) => {
    let output = '';
    let settled = false;

    const finish = (err?: unknown) => {
      if (settled) return;
      settled = true;
      if (err) reject(err);
      else resolve(output);
    };

    const writable = new Writable({
      write(chunk, _encoding, callback) {
        output += chunk.toString();
        callback();
      },
      final(callback) {
        callback();
        finish();
      },
    });

    const timeout = setTimeout(() => {
      abort();
      finish(new Error(`SSR render timed out for ${url}`));
    }, 15_000);

    const { pipe, abort } = renderToPipeableStream(appElement, {
      onAllReady() {
        clearTimeout(timeout);
        pipe(writable);
      },
      onShellError(err) {
        clearTimeout(timeout);
        finish(err);
      },
      onError(err) {
        // React logs recoverable Suspense/hydration errors here; onAllReady still completes
        if (!settled && process.env.PRERENDER_VERBOSE === '1') {
          console.warn(`[prerender] render warning on ${url}:`, err);
        }
      },
    });
  });

  return { html, seo: collectedSeo, dehydratedState };
}
