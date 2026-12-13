import {
  getDriverById,
  getTeamById,
  races2026,
  standings2026,
} from '@/data/wecData';
import {
  getDriverHref,
  getRaceHref,
  getTeamHref,
  normalizeCarNumber,
  resolveDriverSlug,
  resolveRaceSlug,
  resolveTeamSlug,
} from '@/lib/entityLinks';

describe('entityLinks — car number normalization', () => {
  it('strips leading # and whitespace while preserving leading zeros', () => {
    expect(normalizeCarNumber('#7')).toBe('7');
    expect(normalizeCarNumber('7')).toBe('7');
    expect(normalizeCarNumber('#007')).toBe('007');
    expect(normalizeCarNumber('007')).toBe('007');
    expect(normalizeCarNumber(' # 50 ')).toBe('50');
    expect(normalizeCarNumber(83)).toBe('83');
  });

  it('returns null for empty or missing car numbers', () => {
    expect(normalizeCarNumber('')).toBeNull();
    expect(normalizeCarNumber('#')).toBeNull();
    expect(normalizeCarNumber(null)).toBeNull();
    expect(normalizeCarNumber(undefined)).toBeNull();
  });
});

describe('entityLinks — race UUID-to-slug resolution', () => {
  it('preserves canonical static race IDs directly', () => {
    races2026.forEach((race) => {
      expect(resolveRaceSlug(race)).toBe(race.id);
      expect(getRaceHref(race)).toBe(`/race/${race.id}`);
    });
    expect(resolveRaceSlug({ id: '2025-4' })).toBe('2025-4');
    expect(resolveRaceSlug({ id: '2024-1' })).toBe('2024-1');
  });

  it('resolves all 8 2026 Supabase UUID races by name or circuit', () => {
    const dbRaces = [
      { id: 'uuid-1', name: '1812 km of Qatar', circuit: 'Lusail International Circuit', scheduled_date: '2026-10-17', expected: '2026-1' },
      { id: 'uuid-2', name: '6 Hours of Imola', circuit: 'Autodromo Enzo e Dino Ferrari', scheduled_date: '2026-04-19', expected: '2026-2' },
      { id: 'uuid-3', name: '6 Hours of Spa-Francorchamps', circuit: 'Circuit de Spa-Francorchamps', scheduled_date: '2026-05-09', expected: '2026-3' },
      { id: 'uuid-4', name: '24 Hours of Le Mans', circuit: 'Circuit de la Sarthe', scheduled_date: '2026-06-13', expected: '2026-4' },
      { id: 'uuid-5', name: '6 Hours of São Paulo', circuit: 'Autódromo José Carlos Pace (Interlagos)', scheduled_date: '2026-07-12', expected: '2026-5' },
      { id: 'uuid-6', name: 'Lone Star Le Mans', circuit: 'Circuit of the Americas', scheduled_date: '2026-09-06', expected: '2026-6' },
      { id: 'uuid-7', name: '6 Hours of Fuji', circuit: 'Fuji Speedway', scheduled_date: '2026-09-27', expected: '2026-7' },
      { id: 'uuid-8', name: '8 Hours of Bahrain', circuit: 'Bahrain International Circuit', scheduled_date: '2026-11-07', expected: '2026-8' },
    ];

    dbRaces.forEach((race) => {
      expect(resolveRaceSlug(race)).toBe(race.expected);
      expect(getRaceHref(race)).toBe(`/race/${race.expected}`);
    });
  });

  it('distinguishes Lone Star Le Mans from 24 Hours of Le Mans', () => {
    expect(resolveRaceSlug({ id: 'uuid-cota', name: 'Lone Star Le Mans', date: '2026-09-06' })).toBe('2026-6');
    expect(resolveRaceSlug({ id: 'uuid-lm', name: '24 Hours of Le Mans', date: '2026-06-13' })).toBe('2026-4');
  });

  it('falls back to season and round when name and circuit are omitted', () => {
    expect(resolveRaceSlug({ id: 'uuid-r4', season: 2026, round: 4 })).toBe('2026-4');
    expect(resolveRaceSlug({ id: 'uuid-r2', date: '2025-04-20', round_number: 2 })).toBe('2025-2');
  });

  it('returns null for future or unmapped races', () => {
    expect(resolveRaceSlug({ id: 'uuid-2027', name: '24 Hours of Le Mans', date: '2027-06-12', season: 2027 })).toBeNull();
    expect(getRaceHref({ id: 'uuid-unknown', name: '6 Hours of Silverstone', circuit: 'Silverstone Circuit', date: '2026-08-01' })).toBeNull();
  });
});

describe('entityLinks — team slug resolution', () => {
  it('resolves 2026 Hypercar and LMGT3 entries by car number and class', () => {
    expect(resolveTeamSlug({ carNumber: '7', teamName: 'Toyota Gazoo Racing', class: 'HYPERCAR' })).toBe('toyota-7');
    expect(resolveTeamSlug({ carNumber: '#007', teamName: 'Aston Martin Thor Team', class: 'HYPERCAR' })).toBe('aston-007');
    expect(resolveTeamSlug({ carNumber: '50', teamName: 'Ferrari AF Corse', class: 'HYPERCAR' })).toBe('ferrari-50');
    expect(resolveTeamSlug({ carNumber: '92', teamName: 'Manthey 1st Phorm', class: 'LMGT3' })).toBe('manthey-92');
    expect(resolveTeamSlug({ carNumber: '#27', teamName: 'Heart of Racing', class: 'LMGT3' })).toBe('hor-27');
    expect(getTeamHref({ carNumber: '85', teamName: 'Iron Dames', class: 'LMGT3' })).toBe('/teams/iron-85');
  });

  it('does not cross-match classes or emit raw car numbers for unmapped LMGT3 teams', () => {
    // #33 in 2024 is LMP2 (tds-33), so LMGT3 #33 (TF Sport) must NOT resolve to tds-33 or /teams/33
    expect(resolveTeamSlug({ carNumber: '33', teamName: 'TF Sport', class: 'LMGT3' })).toBeNull();
    expect(getTeamHref({ carNumber: '33', teamName: 'TF Sport', class: 'LMGT3' })).toBeNull();
    expect(resolveTeamSlug({ carNumber: '999', teamName: 'Unknown Entry', class: 'HYPERCAR' })).toBeNull();
  });

  it('resolves existing static IDs and year-suffixed team IDs', () => {
    expect(resolveTeamSlug({ id: 'ferrari-51-2025' })).toBe('ferrari-51-2025');
    expect(resolveTeamSlug({ id: 'toyota-8-2026' })).toBe('toyota-8');
    const resolved = resolveTeamSlug({ id: 'toyota-8-2026' });
    expect(resolved && getTeamById(resolved)).toBeDefined();
  });
});

describe('entityLinks — driver slug resolution', () => {
  it('resolves 2025 and 2026 suffixed driver IDs to valid static driver profiles', () => {
    expect(resolveDriverSlug({ id: 'rast-2026' })).toBe('rast-2025');
    expect(resolveDriverSlug({ id: 'buemi-2026' })).toBe('buemi');
    expect(resolveDriverSlug({ id: 'conway-2026' })).toBe('conway-2025');
    expect(resolveDriverSlug({ id: 'kevin-magnussen' })).toBe('kevin-magnussen');
    expect(resolveDriverSlug({ id: 'calado-2025' })).toBe('calado-2025');
  });

  it('resolves every driver row in standings2026.hypercars.drivers to a valid DriverProfile target', () => {
    standings2026.hypercars.drivers.forEach((row) => {
      const slug = resolveDriverSlug({
        id: row.id,
        name: row.name,
        displayName: row.displayName,
        drivers: row.drivers,
        teamId: row.teamId,
        teamName: row.team,
        class: row.class,
      });
      expect(slug).not.toBeNull();
      expect(getDriverById(slug!)).toBeDefined();
      expect(getDriverHref({
        id: row.id,
        name: row.name,
        displayName: row.displayName,
        drivers: row.drivers,
        teamId: row.teamId,
        teamName: row.team,
        class: row.class,
      })).toBe(`/drivers/${slug}`);
    });
  });

  it('resolves 2026 DB Hypercar standings rows by car number and returns null for unmapped entries', () => {
    const toyota7Slug = resolveDriverSlug({ carNumber: '7', teamName: 'Toyota Gazoo Racing', class: 'HYPERCAR' });
    expect(toyota7Slug).not.toBeNull();
    expect(getDriverById(toyota7Slug!)).toBeDefined();

    const bmw15Slug = resolveDriverSlug({ carNumber: '#15', teamName: 'BMW M Team WRT', class: 'HYPERCAR' });
    expect(bmw15Slug).toBe('kevin-magnussen');

    // Unmapped LMGT3 and unknown car numbers must return null rather than emitting raw car numbers
    expect(resolveDriverSlug({ carNumber: '33', teamName: 'TF Sport', class: 'LMGT3' })).toBeNull();
    expect(getDriverHref({ carNumber: '33', teamName: 'TF Sport', class: 'LMGT3' })).toBeNull();
    expect(resolveDriverSlug({ id: 'unknown-driver-2026' })).toBeNull();
  });
});
