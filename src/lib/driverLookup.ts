import { drivers2024, drivers2025, drivers2026, getDriverById, getDriverByName, type Driver } from '@/data/wecData';

export const DRIVER_UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const isDriverUuid = (value?: string): boolean =>
  DRIVER_UUID_PATTERN.test(value ?? '');

export const normalizeDriverName = (name: string): string =>
  name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Legacy bare 2024 driver slugs mapped to their single canonical
 * `/drivers/<slug>-<year>` form (latest static season where the driver exists).
 */
export const CANONICAL_DRIVER_REDIRECTS: Record<string, string> = {
  buemi: 'sebastien-buemi-2026',
  hartley: 'brendon-hartley-2026',
  hirakawa: 'ryo-hirakawa-2026',
  estre: 'estre-2025',
  lotterer: 'andre-lotterer-2026',
  vanthoor: 'vanthoor-2025',
  fuoco: 'antonio-fuoco-2026',
  molina: 'miguel-molina-2026',
  nielsen: 'nicklas-nielsen-2026',
  nato: 'norman-nato-2026',
  deletraz: 'deletraz-2024',
  sorensen: 'marco-srensen-2026',
};

const YEAR_SUFFIX_PATTERN = /-20\d{2}$/;

/**
 * Resolves a static driver id (or legacy bare 2024 slug) to its canonical
 * `<slug>-<year>` id, or undefined if not a known static driver.
 */
export const resolveCanonicalDriverSlug = (id?: string | null): string | undefined => {
  if (!id) return undefined;
  const trimmed = id.trim();
  if (!trimmed) return undefined;
  if (trimmed === 'deletraz-2024') return 'deletraz-2024';
  const redirected = CANONICAL_DRIVER_REDIRECTS[trimmed];
  if (redirected) return redirected;
  if (YEAR_SUFFIX_PATTERN.test(trimmed) && getDriverById(trimmed)) return trimmed;
  return undefined;
};

/**
 * Resolves a static driver id (or legacy bare slug) to its canonical `/drivers/<slug>-<year>` href.
 */
export const resolveCanonicalDriverHref = (id?: string | null): string | undefined => {
  const slug = resolveCanonicalDriverSlug(id);
  return slug ? `/drivers/${slug}` : undefined;
};

/**
 * Resolves a static driver record by canonical `<slug>-<year>` id, including
 * the 2024-only Louis Delétraz alias (`deletraz-2024`).
 */
export const resolveDriverByCanonicalId = (id?: string | null): Driver | undefined => {
  if (!id) return undefined;
  if (id === 'deletraz-2024') {
    const legacy = getDriverById('deletraz');
    return legacy ? { ...legacy, id: 'deletraz-2024' } : undefined;
  }
  const direct = getDriverById(id);
  if (!direct) return undefined;
  const canonical = CANONICAL_DRIVER_REDIRECTS[direct.id];
  if (canonical) return undefined;
  return direct;
};

let _normalizedDriverMap: Map<string, Driver> | null = null;

/**
 * Matches a database driver's full_name against static driver records, falling
 * back to accent- and case-insensitive matching (e.g. "Ryō Hirakawa" <-> "Ryo Hirakawa").
 * Later seasons win, matching getDriverByName/getDriverMap.
 */
export const findStaticDriverByName = (fullName: string): Driver | undefined => {
  const exact = getDriverByName(fullName);
  if (exact) return exact;

  if (!_normalizedDriverMap) {
    _normalizedDriverMap = new Map<string, Driver>();
    for (const d of [...drivers2024, ...drivers2025, ...drivers2026]) {
      if (d?.name) _normalizedDriverMap.set(normalizeDriverName(d.name), d);
    }
  }
  return _normalizedDriverMap.get(normalizeDriverName(fullName));
};

/**
 * Resolves a driver's full name to a canonical `/drivers/<slug>-<year>` href,
 * or undefined when the driver has no profile page.
 */
export const resolveCanonicalDriverHrefByName = (fullName?: string | null): string | undefined => {
  if (!fullName) return undefined;
  const match = findStaticDriverByName(fullName);
  return match ? resolveCanonicalDriverHref(match.id) : undefined;
};

export interface DbDriverWithCar {
  id: string;
  full_name: string;
  car_id?: string | null;
  cars?: {
    car_number?: string | null;
    team_name?: string | null;
    category?: string | null;
    country?: string | null;
    manufacturers?: { name?: string | null } | null;
    seasons?: { year?: number | null } | null;
  } | null;
}

const mapCarClass = (category?: string | null): Driver['class'] => {
  switch ((category ?? '').trim().toUpperCase()) {
    case 'HYPERCAR':
      return 'HYPERCAR';
    case 'LMP2':
      return 'LMP2';
    case 'LMGT3':
      return 'LMGT3';
    default:
      return 'HYPERCAR';
  }
};

export const splitDriverName = (fullName: string): { firstName: string; lastName: string } => {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { firstName: '', lastName: parts[0] ?? '' };
  }
  return {
    firstName: parts[0],
    lastName: parts.slice(1).join(' '),
  };
};

export const resolveDriverFromDbRow = (
  row: DbDriverWithCar,
  flagFromCode: (code: string) => string,
): Driver => {
  const staticMatch = findStaticDriverByName(row.full_name);
  const car = row.cars;
  const formattedCarNumber = car?.car_number ? `#${car.car_number.replace(/^#+/, '')}` : undefined;

  if (staticMatch) {
    return {
      ...staticMatch,
      team: car?.team_name ?? staticMatch.team,
      carNumber: formattedCarNumber ?? staticMatch.carNumber,
      class: car?.category ? mapCarClass(car.category) : staticMatch.class,
    };
  }

  const { firstName, lastName } = splitDriverName(row.full_name);
  return {
    id: row.id,
    name: row.full_name,
    firstName,
    lastName,
    nationality: '',
    countryFlag: car?.country ? flagFromCode(car.country) : '🏁',
    team: car?.team_name ?? '',
    teamId: '',
    carNumber: formattedCarNumber ?? '',
    class: mapCarClass(car?.category),
    points: 0,
    position: 0,
    dateOfBirth: '',
    placeOfBirth: '',
    biography: '',
    careerHighlights: [],
    facts: [],
    championships: 0,
    leMansWins: 0,
    wecWins: 0,
  };
};
