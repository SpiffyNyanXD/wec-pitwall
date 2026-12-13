import { buildRaceResultSet } from '@/lib/raceResultSet';

const row = (over: Partial<Parameters<typeof buildRaceResultSet>[1][number]>) => ({
  car_id: 'c1',
  finish_position: 1,
  status: 'finished',
  laps_completed: 100,
  gap: null,
  pole_time: null,
  fastest_lap_time: null,
  fastest_lap_car_id: null,
  car_number: '8',
  team_name: 'Toyota Gazoo Racing',
  category: 'Hypercar' as const,
  manufacturer: 'Toyota',
  ...over,
});

const lineup = (car_id: string, name: string, order: number) => ({
  car_id,
  lineup_order: order,
  drivers: { full_name: name },
});

describe('buildRaceResultSet', () => {
  it('returns null when there are no rows', () => {
    expect(buildRaceResultSet('2026-1', [], [])).toBeNull();
  });

  it('takes the winner from the Hypercar P1, not from an LMGT3 P1', () => {
    const rows = [
      row({ car_id: 'lmgt3', car_number: '33', team_name: 'TF Sport', category: 'LMGT3', manufacturer: 'Chevrolet', finish_position: 1 }),
      row({ car_id: 'hyper', car_number: '7', team_name: 'Toyota Gazoo Racing', finish_position: 1 }),
    ];
    const set = buildRaceResultSet('2026-1', rows, [])!;
    expect(set.winner).toBe('Toyota #7');
    expect(set.winningTeam).toBe('Toyota Gazoo Racing');
  });

  it('prefers the Hypercar pole when both classes set a pole time', () => {
    const rows = [
      row({ car_id: 'lmgt3', car_number: '34', category: 'LMGT3', finish_position: 1, pole_time: '1:41.642' }),
      row({ car_id: 'hyper', car_number: '50', finish_position: 5, pole_time: '1:30.088' }),
    ];
    const set = buildRaceResultSet('2026-1', rows, [])!;
    expect(set.polePosition).toBe('#50 Toyota Gazoo Racing');
    expect(set.poleTime).toBe('1:30.088');
  });

  it('leaves the pole empty when no pole time is sourced', () => {
    const rows = [row({ car_id: 'a', finish_position: 1 })];
    const set = buildRaceResultSet('2026-3', rows, [])!;
    expect(set.polePosition).toBe('');
    expect(set.poleTime).toBe('');
  });

  it('marks the fastest lap and names its crew', () => {
    const rows = [
      row({ car_id: 'a', car_number: '7', finish_position: 1 }),
      row({ car_id: 'b', car_number: '8', finish_position: 3, fastest_lap_time: '3:25.041', fastest_lap_car_id: 'b' }),
    ];
    const lineups = [lineup('b', 'Sébastien Buemi', 1), lineup('b', 'Brendon Hartley', 2)];
    const set = buildRaceResultSet('2026-3', rows, lineups)!;
    expect(set.fastestLapTime).toBe('3:25.041');
    expect(set.fastestLap).toBe('#8 Toyota Gazoo Racing');
    expect(set.fastestLapDriver).toBe('Sébastien Buemi / Brendon Hartley');
    expect(set.results.find(r => r.carNumber === '#8')!.isFastestLap).toBe(true);
  });

  it('shows Leader for a missing gap and keeps the class gap otherwise', () => {
    const rows = [
      row({ car_id: 'a', finish_position: 1, gap: null }),
      row({ car_id: 'b', finish_position: 2, gap: '+10.913' }),
    ];
    const set = buildRaceResultSet('2026-3', rows, [])!;
    expect(set.results[0].gap).toBe('Leader');
    expect(set.results[1].gap).toBe('+10.913');
  });
});
