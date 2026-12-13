import { computeAllRaceStatuses, RaceBadgeStatus } from '../utils/raceStatus';
import { races2024, races2025, races2026 } from '../data/wecData';

const VALID_BADGE_STATUSES: ReadonlySet<RaceBadgeStatus> = new Set([
  'done',
  'live',
  'next',
  'upcoming',
  'postponed',
  'cancelled',
]);

describe('computeAllRaceStatuses', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('correctly sets cancelled status for cancelled races', () => {
    const races = [
      {
        id: 'race-1',
        scheduled_date: '2026-10-18',
        duration_hours: 6,
        status: 'cancelled',
      },
      {
        id: 'race-2',
        scheduled_date: '2026-04-19',
        duration_hours: 6,
        status: 'completed',
      },
      {
        id: 'race-3',
        scheduled_date: '2099-01-01',
        duration_hours: 6,
        status: 'scheduled',
      },
    ];

    const result = computeAllRaceStatuses(races);
    expect(result.get('race-1')).toBe('cancelled');
    expect(result.get('race-2')).toBe('done');
    expect(result.get('race-3')).toBe('next');
  });

  it('preserves postponed status and distinguishes next from upcoming races', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-01T00:00:00Z'));

    const result = computeAllRaceStatuses([
      {
        id: 'postponed-race',
        scheduled_date: '2026-03-28',
        duration_hours: 10,
        status: 'postponed',
      },
      {
        id: 'later-upcoming',
        scheduled_date: '2026-07-12',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'earliest-upcoming',
        scheduled_date: '2026-05-09',
        duration_hours: 6,
        status: 'scheduled',
      },
    ]);

    expect(result.get('postponed-race')).toBe('postponed');
    expect(result.get('earliest-upcoming')).toBe('next');
    expect(result.get('later-upcoming')).toBe('upcoming');
  });

  it('marks a race live during its UTC window and done once the window passes', () => {
    jest.useFakeTimers();
    const race = {
      id: 'imola-2026',
      scheduled_date: '2026-04-19',
      start_time_utc: '11:00:00',
      duration_hours: 6,
      status: 'scheduled',
    };

    jest.setSystemTime(new Date('2026-04-19T11:00:00Z'));
    expect(computeAllRaceStatuses([race]).get('imola-2026')).toBe('live');

    jest.setSystemTime(new Date('2026-04-19T14:30:00Z'));
    expect(computeAllRaceStatuses([race]).get('imola-2026')).toBe('live');

    jest.setSystemTime(new Date('2026-04-19T17:00:00Z'));
    expect(computeAllRaceStatuses([race]).get('imola-2026')).toBe('live');

    jest.setSystemTime(new Date('2026-04-19T17:00:01Z'));
    expect(computeAllRaceStatuses([race]).get('imola-2026')).toBe('done');
  });

  it('defaults missing duration_hours to 6 hours when mapping race inputs', () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-05-09T16:30:00Z'));

    const rawRaces: Array<{
      id: string;
      date: string;
      duration_hours?: number;
      status?: string;
    }> = [
      {
        id: 'default-duration-race',
        date: '2026-05-09',
      },
    ];

    const result = computeAllRaceStatuses(
      rawRaces.map((r) => ({
        id: r.id,
        scheduled_date: r.date,
        duration_hours: r.duration_hours ?? 6,
        status: r.status || 'scheduled',
      }))
    );

    expect(result.get('default-duration-race')).toBe('live');
  });

  it('returns undefined when looking up an unknown race ID', () => {
    const result = computeAllRaceStatuses([
      {
        id: 'known-race',
        scheduled_date: '2026-04-19',
        duration_hours: 6,
        status: 'completed',
      },
    ]);

    expect(result.get('non-existent-race')).toBeUndefined();
  });

  it('computes a valid badge status for every static race in wecData', () => {
    const allStaticRaces = [...races2026, ...races2025, ...races2024];
    const result = computeAllRaceStatuses(
      allStaticRaces.map((r) => ({
        id: r.id,
        scheduled_date: r.date,
        duration_hours: r.duration_hours ?? 6,
        status: r.status || 'scheduled',
      }))
    );

    expect(result.size).toBe(allStaticRaces.length);
    for (const race of allStaticRaces) {
      const status = result.get(race.id);
      expect(status).toBeDefined();
      expect(VALID_BADGE_STATUSES.has(status as RaceBadgeStatus)).toBe(true);
    }

    const postponedRace = races2026.find((r) => r.status === 'postponed');
    if (postponedRace) {
      expect(result.get(postponedRace.id)).toBe('postponed');
    }
  });
});
