import {
  drivers2024,
  drivers2025,
  drivers2026,
  getDriverById,
  getTeamById,
  hypercars2026,
  lmgt3Teams2026,
  races,
  races2024,
  races2025,
  races2026,
  teams2024,
  teams2025,
  type Driver,
  type Race,
  type Team,
} from '@/data/wecData';

export interface RaceLinkInput {
  id?: string | null;
  name?: string | null;
  circuit?: string | null;
  date?: string | null;
  scheduled_date?: string | null;
  season?: number | null;
  round?: number | null;
  round_number?: number | null;
}

export interface TeamLinkInput {
  id?: string | null;
  carNumber?: string | number | null;
  teamName?: string | null;
  name?: string | null;
  manufacturer?: string | null;
  class?: string | null;
}

export interface DriverLinkInput {
  id?: string | null;
  name?: string | null;
  displayName?: string | null;
  drivers?: string | null;
  teamId?: string | null;
  teamName?: string | null;
  carNumber?: string | number | null;
  class?: string | null;
}

const STATIC_RACES_BY_SEASON: Record<number, Race[]> = {
  2024: races2024,
  2025: races2025,
  2026: races2026,
};

const STATIC_RACE_IDS = new Set(races.map((r) => r.id));

const ALL_STATIC_TEAMS_2026: Team[] = [...hypercars2026, ...lmgt3Teams2026];
const ALL_HISTORIC_TEAMS: Team[] = [...teams2025, ...teams2024];
const ALL_STATIC_DRIVERS: Driver[] = [...drivers2026, ...drivers2025, ...drivers2024];

const VENUE_KEYWORDS: ReadonlyArray<{ slugSuffix: string; patterns: ReadonlyArray<string> }> = [
  { slugSuffix: '-6', patterns: ['lone star', 'circuit of the americas', 'cota', 'austin'] },
  { slugSuffix: '-1', patterns: ['qatar', 'lusail'] },
  { slugSuffix: '-2', patterns: ['imola', 'enzo e dino ferrari'] },
  { slugSuffix: '-3', patterns: ['spa', 'francorchamps'] },
  { slugSuffix: '-4', patterns: ['le mans', 'sarthe'] },
  { slugSuffix: '-5', patterns: ['sao paulo', 'interlagos'] },
  { slugSuffix: '-7', patterns: ['fuji'] },
  { slugSuffix: '-8', patterns: ['bahrain', 'sakhir'] },
];

export function normalizeText(value?: string | null): string {
  if (!value) return '';
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function normalizeCarNumber(carNumber?: string | number | null): string | null {
  if (carNumber === null || carNumber === undefined) return null;
  const cleaned = String(carNumber).trim().replace(/^#+\s*/, '').trim();
  return cleaned.length > 0 ? cleaned : null;
}

function normalizeClass(carClass?: string | null): string | null {
  if (!carClass) return null;
  const upper = carClass.trim().toUpperCase();
  return upper.length > 0 ? upper : null;
}

function extractSeasonYear(race: RaceLinkInput): number | null {
  if (typeof race.season === 'number' && Number.isFinite(race.season)) {
    return race.season;
  }
  const dateStr = race.date ?? race.scheduled_date;
  if (typeof dateStr === 'string') {
    const match = /^(\d{4})/.exec(dateStr.trim());
    if (match) {
      return Number(match[1]);
    }
  }
  return null;
}

function hasNameOverlap(a?: string | null, b?: string | null): boolean {
  const normA = normalizeText(a);
  const normB = normalizeText(b);
  if (!normA || !normB) return false;
  if (normA === normB || normA.includes(normB) || normB.includes(normA)) return true;

  const stopWords = new Set(['team', 'racing', 'motorsport', 'endurance', 'wec', 'the', 'of']);
  const tokensA = normA.split(' ').filter((t) => t.length > 1 && !stopWords.has(t));
  const tokensB = new Set(normB.split(' ').filter((t) => t.length > 1 && !stopWords.has(t)));
  return tokensA.some((t) => tokensB.has(t));
}

export function resolveRaceSlug(race: RaceLinkInput | null | undefined): string | null {
  if (!race) return null;

  if (race.id && STATIC_RACE_IDS.has(race.id)) {
    return race.id;
  }

  const season = extractSeasonYear(race);
  if (season !== null && !(season in STATIC_RACES_BY_SEASON)) {
    return null;
  }

  const targetSeason = season ?? 2026;
  const candidates = STATIC_RACES_BY_SEASON[targetSeason] ?? [];
  if (candidates.length === 0) return null;

  const normName = normalizeText(race.name);
  const normCircuit = normalizeText(race.circuit);

  // 1. Exact normalized name match
  if (normName) {
    const byExactName = candidates.find((r) => normalizeText(r.name) === normName);
    if (byExactName) return byExactName.id;
  }

  // 2. Exact normalized circuit match
  if (normCircuit) {
    const byExactCircuit = candidates.find((r) => normalizeText(r.circuit) === normCircuit);
    if (byExactCircuit) return byExactCircuit.id;
  }

  // 3. Venue keyword matching (Lone Star Le Mans checked before Le Mans)
  const combined = `${normName} ${normCircuit}`.trim();
  if (combined) {
    for (const venue of VENUE_KEYWORDS) {
      if (venue.patterns.some((pattern) => combined.includes(pattern))) {
        const expectedId = `${targetSeason}${venue.slugSuffix}`;
        const matched = candidates.find((r) => r.id === expectedId);
        if (matched) return matched.id;
      }
    }
  }

  // 4. Season + round fallback
  const round = race.round ?? race.round_number;
  if (typeof round === 'number' && Number.isFinite(round)) {
    const byId = candidates.find((r) => r.id === `${targetSeason}-${round}`);
    if (byId) return byId.id;
    const byRound = candidates.find((r) => r.round === round);
    if (byRound) return byRound.id;
  }

  return null;
}

export function getRaceHref(race: RaceLinkInput | null | undefined): string | null {
  const slug = resolveRaceSlug(race);
  return slug ? `/race/${slug}` : null;
}

export function resolveTeamSlug(team: TeamLinkInput | null | undefined): string | null {
  if (!team) return null;

  // 1. Direct or year-suffix-normalized static ID lookup
  if (team.id) {
    const trimmedId = team.id.trim();
    if (getTeamById(trimmedId)) {
      return trimmedId;
    }
    const baseId = trimmedId.replace(/-(2024|2025|2026)$/, '');
    if (baseId !== trimmedId && getTeamById(baseId)) {
      return baseId;
    }
  }

  const carNumber = normalizeCarNumber(team.carNumber);
  const targetClass = normalizeClass(team.class);
  const teamName = team.teamName ?? team.name;

  // 2. Match 2026 static teams by normalized car number + class
  if (carNumber) {
    const match2026 = ALL_STATIC_TEAMS_2026.find((candidate) => {
      if (targetClass && candidate.class !== targetClass) return false;
      return normalizeCarNumber(candidate.carNumber) === carNumber;
    });
    if (match2026) return match2026.id;

    // 3. Match historical teams by normalized car number + class + compatible name/manufacturer
    const matchHistoric = ALL_HISTORIC_TEAMS.find((candidate) => {
      if (targetClass && candidate.class !== targetClass) return false;
      if (normalizeCarNumber(candidate.carNumber) !== carNumber) return false;
      if (teamName && !hasNameOverlap(teamName, candidate.name) && !hasNameOverlap(teamName, candidate.manufacturer)) {
        return false;
      }
      if (team.manufacturer && !hasNameOverlap(team.manufacturer, candidate.manufacturer)) {
        return false;
      }
      return true;
    });
    if (matchHistoric) return matchHistoric.id;
  }

  // 4. Unique normalized team name match within class
  const normTeamName = normalizeText(teamName);
  if (normTeamName) {
    const pool = [...ALL_STATIC_TEAMS_2026, ...ALL_HISTORIC_TEAMS];
    const nameMatches = pool.filter((candidate) => {
      if (targetClass && candidate.class !== targetClass) return false;
      return normalizeText(candidate.name) === normTeamName;
    });
    if (nameMatches.length === 1) {
      return nameMatches[0].id;
    }
  }

  return null;
}

export function getTeamHref(team: TeamLinkInput | null | undefined): string | null {
  const slug = resolveTeamSlug(team);
  return slug ? `/teams/${slug}` : null;
}

function findDriverByCrewNames(rawNames?: string | null): Driver | undefined {
  if (!rawNames) return undefined;
  const parts = rawNames
    .split('/')
    .map((part) => normalizeText(part))
    .filter((part) => part.length > 0);

  for (const part of parts) {
    // Exact full name match first
    const byFullName = ALL_STATIC_DRIVERS.find((d) => normalizeText(d.name) === part);
    if (byFullName) return byFullName;

    // Exact last name match (handles "Pier Guidi", "van der Linde", "Buemi", etc.)
    const byLastName = ALL_STATIC_DRIVERS.find((d) => normalizeText(d.lastName) === part);
    if (byLastName) return byLastName;
  }

  return undefined;
}

export function resolveDriverSlug(driver: DriverLinkInput | null | undefined): string | null {
  if (!driver) return null;

  // 1. Direct ID or year-suffix resolution (e.g. rast-2026 -> rast-2025, buemi-2026 -> buemi)
  if (driver.id) {
    const trimmedId = driver.id.trim();
    if (getDriverById(trimmedId)) {
      return trimmedId;
    }
    const baseId = trimmedId.replace(/-(2024|2025|2026)$/, '');
    const suffixCandidates = [baseId, `${baseId}-2026`, `${baseId}-2025`, `${baseId}-2024`];
    for (const candidateId of suffixCandidates) {
      if (getDriverById(candidateId)) {
        return candidateId;
      }
    }
  }

  // 2. Match by driver name or slash-separated crew names
  const nameMatch =
    findDriverByCrewNames(driver.drivers) ??
    findDriverByCrewNames(driver.displayName) ??
    findDriverByCrewNames(driver.name);
  if (nameMatch) {
    return nameMatch.id;
  }

  // 3. Match by canonical teamId or normalized carNumber + class
  const targetClass = normalizeClass(driver.class);
  const carNumber = normalizeCarNumber(driver.carNumber);

  if (driver.teamId) {
    const resolvedTeamId = resolveTeamSlug({ id: driver.teamId, class: driver.class });
    const teamCandidates = new Set(
      [driver.teamId, resolvedTeamId].filter((v): v is string => Boolean(v))
    );
    const byTeamId = ALL_STATIC_DRIVERS.find((d) => {
      if (targetClass && d.class !== targetClass) return false;
      const dBaseTeam = d.teamId.replace(/-(2024|2025|2026)$/, '');
      return teamCandidates.has(d.teamId) || teamCandidates.has(dBaseTeam);
    });
    if (byTeamId) return byTeamId.id;
  }

  if (carNumber) {
    const byCarNumber = ALL_STATIC_DRIVERS.find((d) => {
      if (targetClass && d.class !== targetClass) return false;
      if (normalizeCarNumber(d.carNumber) !== carNumber) return false;
      if (driver.teamName && !hasNameOverlap(driver.teamName, d.team)) {
        return false;
      }
      return true;
    });
    if (byCarNumber) return byCarNumber.id;
  }

  return null;
}

export function getDriverHref(driver: DriverLinkInput | null | undefined): string | null {
  const slug = resolveDriverSlug(driver);
  return slug ? `/drivers/${slug}` : null;
}
