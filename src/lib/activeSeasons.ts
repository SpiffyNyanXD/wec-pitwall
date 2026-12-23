export const SELECTED_SEASON_STORAGE_KEY = 'wec_selected_season_year';

export interface ActiveSeasonRow {
  id: string;
  year: number;
}

export function sortActiveSeasonsNewestFirst<T extends { year: number }>(seasons: T[]): T[] {
  return [...seasons].sort((a, b) => b.year - a.year);
}

/**
 * Selects which active season should be used:
 * - 0 active seasons -> null
 * - 1 active season -> that season (ignoring any stale stored value)
 * - multiple active seasons -> stored year if it is currently active, else newest active season
 */
export function selectActiveSeason(
  activeSeasons: ActiveSeasonRow[],
  storedYear: number | null,
): ActiveSeasonRow | null {
  if (activeSeasons.length === 0) return null;
  const ordered = sortActiveSeasonsNewestFirst(activeSeasons);
  if (ordered.length === 1) return ordered[0];
  if (storedYear !== null) {
    const match = ordered.find((s) => s.year === storedYear);
    if (match) return match;
  }
  return ordered[0];
}

export function readStoredSeasonYear(): number | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SELECTED_SEASON_STORAGE_KEY);
    if (!raw) return null;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function writeStoredSeasonYear(year: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SELECTED_SEASON_STORAGE_KEY, String(year));
  } catch {
    // localStorage may be unavailable in private browsing
  }
}
