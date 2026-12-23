import {
  rankHypercarDriversByCountback,
  type DriverRoundEntry,
  type HypercarDriverStandingRow,
  type RaceFinishEntry,
} from '@/utils/driverStandings';

const makeRow = (
  driver_id: string,
  driver_name: string,
  car_number: string,
  total_points: number,
): HypercarDriverStandingRow => ({
  season_id: '2026',
  driver_id,
  driver_name,
  car_number,
  team_name: `Team #${car_number}`,
  manufacturer: 'Test',
  total_points,
  rounds_scored: null,
  position: 0,
});

describe('rankHypercarDriversByCountback', () => {
  it('reproduces official 2026 FIA Hypercar countback positions for #38 and #20', () => {
    const rows: HypercarDriverStandingRow[] = [
      makeRow('hartley', 'Brendon Hartley', '8', 115),
      makeRow('hirakawa', 'Ryō Hirakawa', '8', 115),
      makeRow('buemi', 'Sébastien Buemi', '8', 115),
      makeRow('kobayashi', 'Kamui Kobayashi', '7', 97),
      makeRow('magnussen', 'Kevin Magnussen', '15', 85),
      makeRow('rast', 'René Rast', '20', 81),
      makeRow('frijns', 'Robin Frijns', '20', 81),
      makeRow('bamber', 'Earl Bamber', '38', 81),
      makeRow('bourdais', 'Sébastien Bourdais', '38', 81),
      makeRow('vanthoor', 'Dries Vanthoor', '15', 79),
      makeRow('aitken', 'Jack Aitken', '38', 77),
      makeRow('pierguidi', 'Alessandro Pier Guidi', '51', 74),
      makeRow('fuoco', 'Antonio Fuoco', '50', 72),
      makeRow('vdl', 'Sheldon van der Linde', '20', 71),
    ];

    const raceFinishes: RaceFinishEntry[] = [
      // #38: 1st, 2nd, two 4ths, 5th, 8th, two DNFs
      { race_id: 'r1', car_id: 'c38', finish_position: 8 },
      { race_id: 'r2', car_id: 'c38', finish_position: null },
      { race_id: 'r3', car_id: 'c38', finish_position: null },
      { race_id: 'r4', car_id: 'c38', finish_position: 4 },
      { race_id: 'r5', car_id: 'c38', finish_position: 2 },
      { race_id: 'r6', car_id: 'c38', finish_position: 5 },
      { race_id: 'r7', car_id: 'c38', finish_position: 4 },
      { race_id: 'r8', car_id: 'c38', finish_position: 1 },
      // #20: 1st, 2nd, zero 4ths, 5th, 7th, 8th, 12th, 13th, 14th
      { race_id: 'r1', car_id: 'c20', finish_position: 5 },
      { race_id: 'r2', car_id: 'c20', finish_position: 1 },
      { race_id: 'r3', car_id: 'c20', finish_position: 2 },
      { race_id: 'r4', car_id: 'c20', finish_position: 8 },
      { race_id: 'r5', car_id: 'c20', finish_position: 12 },
      { race_id: 'r6', car_id: 'c20', finish_position: 13 },
      { race_id: 'r7', car_id: 'c20', finish_position: 14 },
      { race_id: 'r8', car_id: 'c20', finish_position: 7 },
    ];

    const allRounds = ['r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'];
    const r2ToR8 = ['r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8'];
    const roundEntries: DriverRoundEntry[] = [
      ...allRounds.map((race_id) => ({ driver_id: 'bamber', race_id, car_id: 'c38' })),
      ...allRounds.map((race_id) => ({ driver_id: 'bourdais', race_id, car_id: 'c38' })),
      ...r2ToR8.map((race_id) => ({ driver_id: 'aitken', race_id, car_id: null })), // tests fallback car map
      ...allRounds.map((race_id) => ({ driver_id: 'rast', race_id, car_id: 'c20' })),
      ...allRounds.map((race_id) => ({ driver_id: 'frijns', race_id, car_id: 'c20' })),
      ...r2ToR8.map((race_id) => ({ driver_id: 'vdl', race_id, car_id: 'c20' })),
    ];

    const defaultCars = new Map<string, string>([['aitken', 'c38']]);
    const ranked = rankHypercarDriversByCountback(rows, roundEntries, raceFinishes, defaultCars);
    const byName = new Map(ranked.map((r) => [r.driver_name, r]));

    expect(byName.get('Brendon Hartley')?.position).toBe(1);
    expect(byName.get('Ryō Hirakawa')?.position).toBe(1);
    expect(byName.get('Sébastien Buemi')?.position).toBe(1);
    expect(byName.get('Kamui Kobayashi')?.position).toBe(2);
    expect(byName.get('Kevin Magnussen')?.position).toBe(3);

    // #38 (two 4ths) beats #20 (zero 4ths) at 81 pts
    expect(byName.get('Earl Bamber')).toMatchObject({ position: 4, total_points: 81 });
    expect(byName.get('Sébastien Bourdais')).toMatchObject({ position: 4, total_points: 81 });
    expect(byName.get('Robin Frijns')).toMatchObject({ position: 5, total_points: 81 });
    expect(byName.get('René Rast')).toMatchObject({ position: 5, total_points: 81 });

    expect(byName.get('Dries Vanthoor')).toMatchObject({ position: 6, total_points: 79 });
    expect(byName.get('Jack Aitken')).toMatchObject({ position: 7, total_points: 77 });
    expect(byName.get('Alessandro Pier Guidi')).toMatchObject({ position: 8, total_points: 74 });
    expect(byName.get('Antonio Fuoco')).toMatchObject({ position: 9, total_points: 72 });
    expect(byName.get('Sheldon van der Linde')).toMatchObject({ position: 10, total_points: 71 });
  });
});
