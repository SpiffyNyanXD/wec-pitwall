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

function resolveRaceDate(dbMatch: DbRaceRow, staticMatch?: Race): string {
  if (dbMatch.date) return dbMatch.date;
  if (dbMatch.scheduled_date) return dbMatch.scheduled_date;
  return staticMatch?.date ?? '';
}

function resolveRaceDuration(
  dbMatch: DbRaceRow,
  durationHours: number | undefined,
  staticMatch?: Race
): string {
  if (dbMatch.duration) return dbMatch.duration;
  if (durationHours) return `${durationHours} Hours`;
  return staticMatch?.duration ?? '';
}

function resolveRaceRound(dbMatch: DbRaceRow, staticMatch?: Race): number | null {
  if (dbMatch.round !== undefined) return dbMatch.round;
  if (dbMatch.round_number !== undefined) return dbMatch.round_number;
  return staticMatch?.round ?? null;
}

function resolveRaceSeason(dbMatch: DbRaceRow, staticMatch?: Race): number {
  const year = extractSeasonYear(dbMatch);
  if (year !== null) return year;
  if (staticMatch) return staticMatch.season;
  return new Date().getFullYear();
}

function pickNonEmpty(primary: string | null | undefined, fallback: string): string {
  return primary || fallback;
}

function mergeDbWithStaticRace(dbMatch: DbRaceRow, staticMatch: Race): ResolvedRace {
  const durationHours = dbMatch.duration_hours ?? staticMatch.duration_hours;
  return {
    ...staticMatch,
    id: dbMatch.id,
    staticId: staticMatch.id,
    name: pickNonEmpty(dbMatch.name, staticMatch.name),
    circuit: pickNonEmpty(dbMatch.circuit, staticMatch.circuit),
    country: pickNonEmpty(dbMatch.country, staticMatch.country),
    date: resolveRaceDate(dbMatch, staticMatch),
    duration: resolveRaceDuration(dbMatch, durationHours, staticMatch),
    duration_hours: durationHours,
    status: normalizeRaceStatus(dbMatch.status, staticMatch.status),
    flag: pickNonEmpty(dbMatch.flag, staticMatch.flag),
    season: resolveRaceSeason(dbMatch, staticMatch),
    round: resolveRaceRound(dbMatch, staticMatch),
    winner: dbMatch.winner ?? staticMatch.winner,
    winningTeam: dbMatch.winningTeam ?? staticMatch.winningTeam,
  };
}

function normalizeDbRace(dbMatch: DbRaceRow): ResolvedRace {
  const durationHours = dbMatch.duration_hours ?? undefined;
  return {
    id: dbMatch.id,
    name: dbMatch.name,
    circuit: dbMatch.circuit ?? '',
    country: pickNonEmpty(dbMatch.country, dbMatch.country_code ?? ''),
    date: resolveRaceDate(dbMatch),
    endDate: dbMatch.endDate ?? undefined,
    duration: resolveRaceDuration(dbMatch, durationHours),
    duration_hours: durationHours,
    status: normalizeRaceStatus(dbMatch.status, 'upcoming'),
    flag: pickNonEmpty(dbMatch.flag, '🏁'),
    season: resolveRaceSeason(dbMatch),
    round: resolveRaceRound(dbMatch),
    winner: dbMatch.winner ?? undefined,
    winningTeam: dbMatch.winningTeam ?? undefined,
  };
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
  if (staticMatch) {
    return mergeDbWithStaticRace(dbMatch, staticMatch);
  }
  return normalizeDbRace(dbMatch);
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
