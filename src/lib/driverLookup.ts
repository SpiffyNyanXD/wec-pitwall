import { drivers2024, drivers2025, drivers2026, getDriverByName, type Driver } from '@/data/wecData';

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
