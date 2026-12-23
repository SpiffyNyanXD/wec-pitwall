import { getTeamById, type Team } from '@/data/wecData';

const normalizeCarNumber = (value: string): string =>
  value.trim().replace(/^#+/, '');

/**
 * Resolves a car number within a known team list to a verified `/teams/<slug>`
 * route. Falls back to `/standings` rather than returning a dead link.
 */
export function resolveTeamHrefByCarNumber(
  carNumber: string | null | undefined,
  teamPool: Team[],
  teamName?: string,
): string {
  if (!carNumber) return '/standings';
  const normalized = normalizeCarNumber(carNumber);
  if (!normalized) return '/standings';

  if (teamName) {
    const exactMatch = teamPool.find(
      (t) =>
        normalizeCarNumber(t.carNumber) === normalized &&
        t.name.toLowerCase() === teamName.trim().toLowerCase(),
    );
    if (exactMatch && getTeamById(exactMatch.id)) {
      return `/teams/${exactMatch.id}`;
    }
  }

  const byNumber = teamPool.find((t) => normalizeCarNumber(t.carNumber) === normalized);
  if (byNumber && getTeamById(byNumber.id)) {
    return `/teams/${byNumber.id}`;
  }

  return '/standings';
}

/**
 * Resolves a display label like "Ferrari AF Corse #51" to a verified
 * `/teams/<slug>` route within `teamPool`. Falls back to `/standings`.
 */
export function resolveTeamHrefByLabel(
  label: string | null | undefined,
  teamPool: Team[],
): string {
  if (!label) return '/standings';
  const carMatch = label.match(/#([0-9]+[A-Za-z]?)\b/);
  const carNumber = carMatch ? carMatch[1] : undefined;
  const teamName = label.replace(/#[0-9]+[A-Za-z]?\b/, '').trim();

  if (carNumber) {
    return resolveTeamHrefByCarNumber(carNumber, teamPool, teamName || undefined);
  }

  if (teamName) {
    const byName = teamPool.find((t) => t.name.toLowerCase() === teamName.toLowerCase());
    if (byName && getTeamById(byName.id)) {
      return `/teams/${byName.id}`;
    }
  }

  return '/standings';
}
