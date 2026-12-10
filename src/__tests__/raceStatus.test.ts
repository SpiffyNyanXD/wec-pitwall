import { computeAllRaceStatuses, type RaceForStatus } from '@/utils/raceStatus';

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

  it('returns an empty map for null, undefined, or empty race lists', () => {
    expect(computeAllRaceStatuses([]).size).toBe(0);
    expect(computeAllRaceStatuses(null as unknown as RaceForStatus[]).size).toBe(0);
    expect(computeAllRaceStatuses(undefined as unknown as RaceForStatus[]).size).toBe(0);
  });

  it('skips null and malformed race entries without throwing', () => {
    const races = [
      null,
      undefined,
      { id: '', scheduled_date: '2099-01-01', duration_hours: 6, status: 'scheduled' },
      {
        id: 'valid-race',
        scheduled_date: '2099-05-10',
        duration_hours: 6,
        status: 'scheduled',
      },
    ] as unknown as RaceForStatus[];

    const result = computeAllRaceStatuses(races);
    expect(result.size).toBe(1);
    expect(result.get('valid-race')).toBe('next');
  });

  it('defaults empty start_time_utc to 11:00:00 UTC and classifies live/done/upcoming accurately', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-13T12:00:00Z'));

    const races: RaceForStatus[] = [
      {
        id: 'live-empty-start',
        scheduled_date: '2026-06-13',
        start_time_utc: '',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'done-past',
        scheduled_date: '2026-04-19',
        start_time_utc: '11:00:00',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'next-future',
        scheduled_date: '2026-07-12',
        start_time_utc: '14:00:00',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'later-future',
        scheduled_date: '2026-09-06',
        start_time_utc: '11:00:00',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'postponed-race',
        scheduled_date: '2026-08-01',
        duration_hours: 6,
        status: 'postponed',
      },
    ];

    const result = computeAllRaceStatuses(races);
    expect(result.get('live-empty-start')).toBe('live');
    expect(result.get('done-past')).toBe('done');
    expect(result.get('next-future')).toBe('next');
    expect(result.get('later-future')).toBe('upcoming');
    expect(result.get('postponed-race')).toBe('postponed');
  });

  it('treats both start and end window boundaries as live', () => {
    const race: RaceForStatus = {
      id: 'boundary-race',
      scheduled_date: '2026-06-13',
      start_time_utc: '14:00:00',
      duration_hours: 24,
      status: 'scheduled',
    };

    jest.useFakeTimers().setSystemTime(new Date('2026-06-13T14:00:00Z'));
    expect(computeAllRaceStatuses([race]).get('boundary-race')).toBe('live');

    jest.setSystemTime(new Date('2026-06-14T14:00:00Z'));
    expect(computeAllRaceStatuses([race]).get('boundary-race')).toBe('live');

    jest.setSystemTime(new Date('2026-06-14T14:00:01Z'));
    expect(computeAllRaceStatuses([race]).get('boundary-race')).toBe('done');
  });

  it('handles invalid scheduled_date and non-finite duration_hours safely', () => {
    jest.useFakeTimers().setSystemTime(new Date('2026-06-13T12:00:00Z'));

    const races: RaceForStatus[] = [
      {
        id: 'bad-date',
        scheduled_date: 'not-a-date',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'impossible-date',
        scheduled_date: '2026-02-30',
        duration_hours: 6,
        status: 'scheduled',
      },
      {
        id: 'nan-duration-live',
        scheduled_date: '2026-06-13',
        start_time_utc: '11:00:00',
        duration_hours: Number.NaN,
        status: 'scheduled',
      },
      {
        id: 'valid-next',
        scheduled_date: '2026-07-12',
        duration_hours: Number.POSITIVE_INFINITY,
        status: 'scheduled',
      },
    ];

    const result = computeAllRaceStatuses(races);
    expect(result.get('bad-date')).toBe('upcoming');
    expect(result.get('impossible-date')).toBe('upcoming');
    expect(result.get('nan-duration-live')).toBe('live');
    expect(result.get('valid-next')).toBe('next');
  });
});
