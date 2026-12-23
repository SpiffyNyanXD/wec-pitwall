import {
  isDriverUuid,
  normalizeDriverName,
  findStaticDriverByName,
  resolveDriverFromDbRow,
  splitDriverName,
} from '@/lib/driverLookup';

describe('driverLookup', () => {
  it('recognizes valid Supabase UUIDs and rejects slugs or malformed strings', () => {
    expect(isDriverUuid('f9667aa9-35db-4684-a0b5-4e296ffb7ad5')).toBe(true);
    expect(isDriverUuid('F9667AA9-35DB-4684-A0B5-4E296FFB7AD5')).toBe(true);
    expect(isDriverUuid('buemi')).toBe(false);
    expect(isDriverUuid('33')).toBe(false);
    expect(isDriverUuid('')).toBe(false);
    expect(isDriverUuid(undefined)).toBe(false);
  });

  it('normalizes accents and whitespace in driver names', () => {
    expect(normalizeDriverName('Sébastien  Buemi')).toBe('sebastien buemi');
    expect(normalizeDriverName('Ryō Hirakawa')).toBe('ryo hirakawa');
  });

  it('matches static driver records across accents', () => {
    const driver = findStaticDriverByName('Sebastien Buemi');
    expect(driver).toBeDefined();
    expect(driver?.name).toMatch(/Buemi/);
  });

  it('splits single and multi-word driver names cleanly', () => {
    expect(splitDriverName('Alex Lynn')).toEqual({ firstName: 'Alex', lastName: 'Lynn' });
    expect(splitDriverName('José María López')).toEqual({ firstName: 'José', lastName: 'María López' });
    expect(splitDriverName('Ronaldo')).toEqual({ firstName: '', lastName: 'Ronaldo' });
  });

  it('resolves DB rows matching a static driver with DB car overrides', () => {
    const resolved = resolveDriverFromDbRow(
      {
        id: '11111111-1111-1111-1111-111111111111',
        full_name: 'Sébastien Buemi',
        cars: {
          car_number: '8',
          team_name: 'Toyota Gazoo Racing',
          category: 'Hypercar',
          country: 'JP',
        },
      },
      (code) => `flag:${code}`,
    );
    expect(resolved.id).toBe('sebastien-buemi-2026');
    expect(resolved.carNumber).toBe('#8');
    expect(resolved.team).toBe('Toyota Gazoo Racing');
    expect(resolved.class).toBe('HYPERCAR');
  });

  it('synthesizes a profile record for DB-only drivers not in wecData', () => {
    const resolved = resolveDriverFromDbRow(
      {
        id: '22222222-2222-2222-2222-222222222222',
        full_name: 'Rookie Testdriver',
        cars: {
          car_number: '99',
          team_name: 'Test Racing',
          category: 'Hypercar',
          country: 'FR',
        },
      },
      (code) => `flag:${code}`,
    );
    expect(resolved.id).toBe('22222222-2222-2222-2222-222222222222');
    expect(resolved.firstName).toBe('Rookie');
    expect(resolved.lastName).toBe('Testdriver');
    expect(resolved.carNumber).toBe('#99');
    expect(resolved.team).toBe('Test Racing');
    expect(resolved.countryFlag).toBe('flag:FR');
  });
});
