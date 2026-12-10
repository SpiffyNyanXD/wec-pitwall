import { races2024, races2025, races2026 } from '@/data/wecData';
import { resolveRaceById, type DbRaceRow } from '@/lib/raceUtils';

const allStaticRaces = [...races2026, ...races2025, ...races2024];

describe('resolveRaceById', () => {
  it('resolves static race IDs across 2026, 2025, and 2024', () => {
    const imola2026 = resolveRaceById('2026-2', allStaticRaces);
    expect(imola2026?.name).toBe('6 Hours of Imola');
    expect(imola2026?.season).toBe(2026);
    expect(imola2026?.staticId).toBe('2026-2');

    const leMans2025 = resolveRaceById('2025-4', allStaticRaces);
    expect(leMans2025?.name).toBe('24 Hours of Le Mans');
    expect(leMans2025?.season).toBe(2025);

    const bahrain2024 = resolveRaceById('2024-8', allStaticRaces);
    expect(bahrain2024?.name).toBe('8 Hours of Bahrain');
    expect(bahrain2024?.season).toBe(2024);
  });

  it('resolves a 2026 Supabase UUID and merges matching static race metadata', () => {
    const dbRaces: DbRaceRow[] = [
      {
        id: '20000001-0000-0000-0000-000000000002',
        name: '6 Hours of Imola',
        circuit: 'Autodromo Enzo e Dino Ferrari',
        country_code: 'IT',
        scheduled_date: '2026-04-19',
        date: '2026-04-19',
        duration_hours: 6,
        duration: '6 Hours',
        status: 'completed',
        flag: '🇮🇹',
        round_number: 2,
        winner: 'Toyota #8',
        winningTeam: 'Toyota Gazoo Racing',
      },
    ];

    const resolved = resolveRaceById(
      '20000001-0000-0000-0000-000000000002',
      allStaticRaces,
      dbRaces
    );

    expect(resolved).toBeDefined();
    expect(resolved?.id).toBe('20000001-0000-0000-0000-000000000002');
    expect(resolved?.staticId).toBe('2026-2');
    expect(resolved?.name).toBe('6 Hours of Imola');
    expect(resolved?.season).toBe(2026);
    expect(resolved?.round).toBe(2);
    expect(resolved?.status).toBe('completed');
    expect(resolved?.sessions?.length).toBeGreaterThan(0);
    expect(resolved?.trackLength).toBe('4.909 km');
  });

  it('matches postponed Qatar 2026 by circuit/date and preserves null round', () => {
    const dbRaces: DbRaceRow[] = [
      {
        id: '20000001-0000-0000-0000-000000000001',
        name: '1812 km of Qatar',
        circuit: 'Lusail International Circuit',
        country_code: 'QA',
        scheduled_date: '2026-10-17',
        date: '2026-10-17',
        duration_hours: 10,
        status: 'postponed',
        flag: '🇶🇦',
        round: null,
      },
    ];

    const resolved = resolveRaceById(
      '20000001-0000-0000-0000-000000000001',
      allStaticRaces,
      dbRaces
    );

    expect(resolved).toBeDefined();
    expect(resolved?.staticId).toBe('2026-1');
    expect(resolved?.round).toBeNull();
    expect(resolved?.status).toBe('postponed');
    expect(resolved?.sessions?.length).toBeGreaterThan(0);
  });

  it('normalizes a Supabase race directly when no static entry matches', () => {
    const dbRaces: DbRaceRow[] = [
      {
        id: '99999999-0000-0000-0000-000000000099',
        name: '6 Hours of Silverstone',
        circuit: 'Silverstone Circuit',
        country_code: 'GB',
        scheduled_date: '2027-08-15',
        duration_hours: 6,
        status: 'scheduled',
        round_number: 5,
      },
    ];

    const resolved = resolveRaceById(
      '99999999-0000-0000-0000-000000000099',
      allStaticRaces,
      dbRaces
    );

    expect(resolved).toEqual({
      id: '99999999-0000-0000-0000-000000000099',
      name: '6 Hours of Silverstone',
      circuit: 'Silverstone Circuit',
      country: 'GB',
      date: '2027-08-15',
      endDate: undefined,
      duration: '6 Hours',
      duration_hours: 6,
      status: 'upcoming',
      flag: '🏁',
      season: 2027,
      round: 5,
      winner: undefined,
      winningTeam: undefined,
    });
  });

  it('returns undefined for unknown or missing IDs', () => {
    expect(resolveRaceById('nonexistent-race', allStaticRaces, [])).toBeUndefined();
    expect(resolveRaceById(undefined, allStaticRaces, [])).toBeUndefined();
  });
});
