import { computeAllRaceStatuses, RaceBadgeStatus } from '../utils/raceStatus';

describe('computeAllRaceStatuses', () => {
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
      {
        id: 'race-4',
        scheduled_date: '2026-11-01',
        duration_hours: 6,
        status: 'canceled',
      },
      {
        id: 'race-5',
        scheduled_date: '2026-10-17',
        duration_hours: 10,
        status: 'postponed',
      },
    ];

    const result = computeAllRaceStatuses(races);
    expect(result.get('race-1')).toBe('cancelled');
    expect(result.get('race-2')).toBe('done');
    expect(result.get('race-3')).toBe('next');
    expect(result.get('race-4')).toBe('cancelled');
    expect(result.get('race-5')).toBe('postponed');
  });
});

describe('calendar badges without confirmed start times', () => {
  const now = new Date('2027-04-25T12:00:00Z');
  const race = { id: 'silverstone', scheduled_date: '2027-04-25', duration_hours: 6, status: 'scheduled' };
  const options = { requireKnownStartForLive: true };

  it('picks next without treating a date as a live start time', () => {
    const later = { ...race, id: 'later', scheduled_date: '2027-05-15' };
    const past = { ...race, id: 'past', scheduled_date: '2027-04-11' };
    const result = computeAllRaceStatuses([past, race, later], now, options);
    expect(result.get('past')).toBeUndefined();
    expect(result.get('silverstone')).toBe('next');
    expect(result.get('later')).toBe('upcoming');
  });

  it('shows live when the start time is confirmed', () => {
    const result = computeAllRaceStatuses([{ ...race, start_time_utc: '11:30:00' }], now, options);
    expect(result.get('silverstone')).toBe('live');
  });
});
