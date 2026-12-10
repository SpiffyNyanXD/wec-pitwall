import type { Race } from '@/data/wecData';

export interface DbRaceRow {
  id: string;
  name: string;
  circuit?: string | null;
  country?: string | null;
  country_code?: string | null;
  date?: string | null;
  scheduled_date?: string | null;
  endDate?: string | null;
  duration?: string | null;
  duration_hours?: number | null;
  status?: string | null;
  flag?: string | null;
  season?: number | null;
  round?: number | null;
  round_number?: number | null;
  winner?: string | null;
  winningTeam?: string | null;
}

export interface ResolvedRace extends Omit<Race, 'status'> {
  status: Race['status'] | 'cancelled';
  staticId?: string;
}

function normalizeMatchText(value?: string | null): string {
  return (value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function extractSeasonYear(dbRace: DbRaceRow): number | null {
  if (typeof dbRace.season === 'number') {
    return dbRace.season;
  }
  const dateStr = dbRace.date || dbRace.scheduled_date;
  if (dateStr && /^\d{4}/.test(dateStr)) {
    return Number(dateStr.slice(0, 4));
  }
  return null;
}

function normalizeRaceStatus(
  status?: string | null,
  fallback: ResolvedRace['status'] = 'upcoming'
): ResolvedRace['status'] {
  switch (status) {
    case 'completed':
      return 'completed';
    case 'postponed':
      return 'postponed';
    case 'cancelled':
      return 'cancelled';
    case 'live':
      return 'live';
    case 'scheduled':
    case 'upcoming':
      return 'upcoming';
    default:
      return fallback;
  }
}

function findMatchingStaticRace(dbRace: DbRaceRow, staticRaces: Race[]): Race | undefined {
  const seasonYear = extractSeasonYear(dbRace);
  const candidates =
    seasonYear !== null
      ? staticRaces.filter((r) => r.season === seasonYear)
      : staticRaces;

  const dbName = normalizeMatchText(dbRace.name);
  if (dbName) {
    const byName = candidates.find((r) => normalizeMatchText(r.name) === dbName);
    if (byName) return byName;
  }

  const dbCircuit = normalizeMatchText(dbRace.circuit);
  if (dbCircuit) {
    const byCircuit = candidates.find((r) => normalizeMatchText(r.circuit) === dbCircuit);
    if (byCircuit) return byCircuit;
  }

  const dbDate = dbRace.date || dbRace.scheduled_date || '';
  if (dbDate) {
    const byDate = candidates.find((r) => r.date === dbDate);
    if (byDate) return byDate;
  }

  return undefined;
}

export function resolveRaceById(
  id: string | undefined,
  staticRaces: Race[],
  dbRaces: DbRaceRow[] = []
): ResolvedRace | undefined {
  if (!id) return undefined;

  const staticExact = staticRaces.find((r) => r.id === id);
  if (staticExact) {
    return {
      ...staticExact,
      staticId: staticExact.id,
    };
  }

  const dbMatch = dbRaces.find((r) => r.id === id);
  if (!dbMatch) return undefined;

  const staticMatch = findMatchingStaticRace(dbMatch, staticRaces);
  const date = dbMatch.date || dbMatch.scheduled_date || staticMatch?.date || '';
  const season = extractSeasonYear(dbMatch) ?? staticMatch?.season ?? new Date().getFullYear();
  const durationHours = dbMatch.duration_hours ?? staticMatch?.duration_hours;
  const duration =
    dbMatch.duration ||
    (durationHours ? `${durationHours} Hours` : undefined) ||
    staticMatch?.duration ||
    '';
  const round =
    dbMatch.round !== undefined
      ? dbMatch.round
      : dbMatch.round_number !== undefined
      ? dbMatch.round_number
      : (staticMatch?.round ?? null);
  const status = normalizeRaceStatus(dbMatch.status, staticMatch?.status ?? 'upcoming');

  if (staticMatch) {
    return {
      ...staticMatch,
      id: dbMatch.id,
      staticId: staticMatch.id,
      name: dbMatch.name || staticMatch.name,
      circuit: dbMatch.circuit || staticMatch.circuit,
      country: dbMatch.country || staticMatch.country,
      date,
      duration,
      duration_hours: durationHours ?? undefined,
      status,
      flag: dbMatch.flag || staticMatch.flag,
      season,
      round,
      winner: dbMatch.winner ?? staticMatch.winner,
      winningTeam: dbMatch.winningTeam ?? staticMatch.winningTeam,
    };
  }

  return {
    id: dbMatch.id,
    name: dbMatch.name,
    circuit: dbMatch.circuit || '',
    country: dbMatch.country || dbMatch.country_code || '',
    date,
    endDate: dbMatch.endDate ?? undefined,
    duration,
    duration_hours: durationHours ?? undefined,
    status,
    flag: dbMatch.flag || '🏁',
    season,
    round,
    winner: dbMatch.winner ?? undefined,
    winningTeam: dbMatch.winningTeam ?? undefined,
  };
}

export function parseMarginToSeconds(marginStr: string): number | null {
  if (!marginStr || marginStr.toLowerCase().includes('lap')) return null;

  const cleanStr = marginStr.replace('+', '').replace('s', '').trim();

  if (cleanStr.includes('m:')) {
    const parts = cleanStr.split('m:');
    return parseInt(parts[0]) * 60 + parseFloat(parts[1]);
  } else if (cleanStr.includes(':')) {
    const parts = cleanStr.split(':');
    return parseInt(parts[0]) * 60 + parseFloat(parts[1]);
  }

  const match = marginStr.match(/\+?(\d+(\.\d+)?)/);
  if (!match) return null;

  return parseFloat(cleanStr);
}
