export type RaceResultStatus = 'finished' | 'dnf' | 'dsq' | 'dns' | 'not_classified';

export type MappedRaceStatus = 'upcoming' | 'live' | 'completed' | 'postponed' | 'cancelled';

/**
 * Normalizes database race status values onto the app's canonical status union.
 * Both `cancelled` and `canceled` map to `cancelled`; unknown values fall back to `upcoming`.
 */
export function mapRaceStatus(status?: string | null): MappedRaceStatus {
  switch ((status ?? '').trim().toLowerCase()) {
    case 'completed':
    case 'finished':
      return 'completed';
    case 'live':
    case 'in_progress':
    case 'running':
      return 'live';
    case 'postponed':
      return 'postponed';
    case 'cancelled':
    case 'canceled':
      return 'cancelled';
    case 'upcoming':
    case 'scheduled':
    default:
      return 'upcoming';
  }
}

export type RaceCategory = 'Hypercar' | 'LMP2' | 'LMGT3';

export const CATEGORY_ORDER: Record<string, number> = {
  Hypercar: 0,
  LMP2: 1,
  LMGT3: 2,
};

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

/**
 * Formats a race winner consistently between Schedule cards and RaceProfile.
 * Returns null if no car number is provided.
 */
export function formatWinnerLabel(
  manufacturer: string | null | undefined,
  carNumber: string | null | undefined,
): string | null {
  const num = (carNumber ?? '').trim().replace(/^#+/, '');
  if (!num) return null;
  const mfr = (manufacturer ?? '').trim();
  return mfr ? `${mfr} #${num}` : `#${num}`;
}

export function formatCarListLabel(
  rows: Array<{ manufacturer?: string | null; car_number?: string | null }>,
): string {
  return rows
    .map((r) => formatWinnerLabel(r.manufacturer, r.car_number))
    .filter((label): label is string => Boolean(label))
    .join(', ');
}

/**
 * Parses a lap time string (`ss.sss`, `mm:ss.sss`, or `hh:mm:ss.sss`) into seconds.
 * Returns null for missing, zero, negative, or malformed values.
 */
export function parseLapTimeToSeconds(value: string | null | undefined): number | null {
  const trimmed = (value ?? '').trim();
  if (!trimmed) return null;
  const parts = trimmed.split(':');
  if (parts.length > 3) return null;

  let seconds = 0;
  for (let i = 0; i < parts.length; i += 1) {
    const raw = parts[i].trim();
    const isLast = i === parts.length - 1;
    const pattern = isLast ? /^\d+(?:\.\d+)?$/ : /^\d+$/;
    if (!pattern.test(raw)) return null;
    const num = Number(raw);
    if (!Number.isFinite(num)) return null;
    if (i > 0 && num >= 60) return null;
    seconds = seconds * 60 + num;
  }

  return seconds > 0 ? seconds : null;
}

export interface FastestLapCandidate {
  id: string;
  is_fastest_lap?: boolean | null;
  fastest_lap_time?: string | null;
}

/**
 * Identifies the fastest-lap row IDs for a race.
 * - If any row carries an explicit `is_fastest_lap === true` flag from the DB, honors those.
 * - Otherwise (e.g. 2024/2025 rows where `is_fastest_lap` is false on every row), derives the
 *   minimum valid `fastest_lap_time` in the race and returns all tied rows.
 */
export function getFastestLapRowIds<T extends FastestLapCandidate>(rows: T[]): Set<string> {
  const flagged = rows.filter((row) => row.is_fastest_lap === true);
  if (flagged.length > 0) {
    return new Set(flagged.map((row) => row.id));
  }

  let minSeconds = Infinity;
  const timed: Array<{ id: string; seconds: number }> = [];
  for (const row of rows) {
    const seconds = parseLapTimeToSeconds(row.fastest_lap_time);
    if (seconds === null) continue;
    timed.push({ id: row.id, seconds });
    if (seconds < minSeconds) {
      minSeconds = seconds;
    }
  }

  if (!Number.isFinite(minSeconds)) return new Set();
  const EPSILON = 1e-6;
  return new Set(
    timed.filter((entry) => Math.abs(entry.seconds - minSeconds) < EPSILON).map((entry) => entry.id),
  );
}

/**
 * Maps database classification status / finish position to a concise display label.
 */
export function formatClassificationPosition(
  finishPosition: number | null | undefined,
  status: string | null | undefined,
): string {
  const normalized = (status ?? '').trim().toLowerCase();
  switch (normalized) {
    case 'not_classified':
    case 'nc':
      return 'NC';
    case 'dnf':
    case 'retired':
    case 'ret':
      return 'DNF';
    case 'dsq':
    case 'disqualified':
    case 'dq':
      return 'DSQ';
    case 'dns':
    case 'did not start':
      return 'DNS';
    default:
      if (finishPosition != null && Number.isFinite(finishPosition)) {
        return String(finishPosition);
      }
      return status ? status : '—';
  }
}

export function isNotClassifiedStatus(status: string | null | undefined): boolean {
  const normalized = (status ?? '').trim().toLowerCase();
  return normalized === 'not_classified' || normalized === 'nc';
}

/**
 * Returns an accurate, non-fabricated explanation for the FIA `not_classified` status.
 * Several official NC entries completed >90% of class leader distance, so we avoid
 * claiming a single lap-percentage cutoff as the sole cause.
 */
export function getNotClassifiedReason(lapsCompleted?: number | null): string {
  const base =
    'Not classified — did not meet FIA classification criteria (did not take the chequered flag or complete the minimum required distance).';
  if (lapsCompleted != null && Number.isFinite(lapsCompleted)) {
    return `${base} Completed ${lapsCompleted} laps.`;
  }
  return base;
}

export function normalizeCircuitName(value?: string | null): string {
  return (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
}

export function sameCircuitName(a?: string | null, b?: string | null): boolean {
  const left = normalizeCircuitName(a);
  return left.length > 0 && left === normalizeCircuitName(b);
}

export interface SortableResultRow {
  category: string;
  classified: boolean;
  finish_position: number | null;
  laps_completed?: number | null;
  car_number: string;
}

/**
 * Sorts WEC classification rows in canonical class order (Hypercar, LMP2, LMGT3),
 * classified finishers by position, then non-classified cars by laps completed desc.
 */
export function sortRaceResults<T extends SortableResultRow>(rows: T[]): T[] {
  return [...rows].sort((a, b) => {
    const catDiff = (CATEGORY_ORDER[a.category] ?? 99) - (CATEGORY_ORDER[b.category] ?? 99);
    if (catDiff !== 0) return catDiff;

    const aHasPos = a.classified && a.finish_position != null;
    const bHasPos = b.classified && b.finish_position != null;
    if (aHasPos && bHasPos) return (a.finish_position as number) - (b.finish_position as number);
    if (aHasPos) return -1;
    if (bHasPos) return 1;

    const lapsDiff = (b.laps_completed ?? -1) - (a.laps_completed ?? -1);
    if (lapsDiff !== 0) return lapsDiff;

    return a.car_number.localeCompare(b.car_number, undefined, { numeric: true });
  });
}

/**
 * Determines whether RaceProfile should render database classification rows instead of
 * static fallback data.
 * - For 2024 and 2025: prefer DB whenever any rows exist.
 * - For 2026: prefer DB when the race is completed and the classification is complete
 *   (has a classified Hypercar winner and covers the season's car entries).
 * - For DB-only/other seasons: prefer DB whenever any rows exist.
 */
export function shouldUseDbClassification(params: {
  seasonYear: number | null | undefined;
  dbRaceStatus: string | null | undefined;
  dbResults: Array<{ category: string; classified: boolean; finish_position: number | null }>;
  seasonCarCount?: number;
}): boolean {
  const { seasonYear, dbRaceStatus, dbResults, seasonCarCount = 0 } = params;
  if (dbResults.length === 0) return false;

  if (seasonYear === 2026) {
    if ((dbRaceStatus ?? '').trim().toLowerCase() !== 'completed') return false;
    const hasHypercarWinner = dbResults.some(
      (r) => r.category === 'Hypercar' && r.classified && r.finish_position === 1,
    );
    if (!hasHypercarWinner) return false;
    if (seasonCarCount > 0 && dbResults.length < seasonCarCount) return false;
    return true;
  }

  return true;
}

export interface RaceTwinCandidate {
  scheduled_date?: string | null;
  round_number?: number | null;
  circuit?: string | null;
}

export interface StaticRaceCandidate {
  date: string;
  round: number | null;
  circuit: string;
}

/**
 * Matches a static race record to its DB row using exact date + circuit first,
 * then round number + circuit. Never matches on round number alone.
 */
export function findDbRaceTwin<T extends RaceTwinCandidate>(
  staticRace: StaticRaceCandidate,
  dbRaces: T[],
): T | undefined {
  return (
    dbRaces.find(
      (r) => r.scheduled_date === staticRace.date && sameCircuitName(r.circuit, staticRace.circuit),
    ) ??
    dbRaces.find(
      (r) =>
        staticRace.round != null &&
        r.round_number === staticRace.round &&
        sameCircuitName(r.circuit, staticRace.circuit),
    )
  );
}
