import {
  findDbRaceTwin,
  formatCarListLabel,
  formatClassificationPosition,
  formatWinnerLabel,
  getFastestLapRowIds,
  getNotClassifiedReason,
  isNotClassifiedStatus,
  mapRaceStatus,
  parseLapTimeToSeconds,
  sortRaceResults,
  shouldUseDbClassification,
} from '@/lib/raceUtils';

describe('mapRaceStatus', () => {
  it('maps cancelled and canceled to cancelled', () => {
    expect(mapRaceStatus('cancelled')).toBe('cancelled');
    expect(mapRaceStatus('canceled')).toBe('cancelled');
    expect(mapRaceStatus(' CANCELED ')).toBe('cancelled');
  });

  it('keeps postponed mapped to postponed', () => {
    expect(mapRaceStatus('postponed')).toBe('postponed');
  });

  it('falls back to upcoming for unknown or empty values', () => {
    expect(mapRaceStatus('unknown_status')).toBe('upcoming');
    expect(mapRaceStatus(null)).toBe('upcoming');
    expect(mapRaceStatus(undefined)).toBe('upcoming');
  });
});

describe('raceUtils', () => {
  it('formats winner labels consistently across schedule and race pages', () => {
    expect(formatWinnerLabel('Porsche', '6')).toBe('Porsche #6');
    expect(formatWinnerLabel('Toyota', '#7')).toBe('Toyota #7');
    expect(formatWinnerLabel('Ferrari', '83')).toBe('Ferrari #83');
    expect(formatWinnerLabel('', '12')).toBe('#12');
    expect(formatWinnerLabel('Porsche', null)).toBeNull();
  });

  it('formats multiple cars for tied fastest-lap displays', () => {
    expect(
      formatCarListLabel([
        { manufacturer: 'Ferrari', car_number: '51' },
        { manufacturer: 'Toyota', car_number: '#7' },
      ]),
    ).toBe('Ferrari #51, Toyota #7');
  });

  it('parses lap time strings into seconds and rejects invalid values', () => {
    expect(parseLapTimeToSeconds('1:30.140')).toBeCloseTo(90.14, 6);
    expect(parseLapTimeToSeconds('3:22.982')).toBeCloseTo(202.982, 6);
    expect(parseLapTimeToSeconds('58.421')).toBeCloseTo(58.421, 6);
    expect(parseLapTimeToSeconds('1:02:03.456')).toBeCloseTo(3723.456, 6);
    expect(parseLapTimeToSeconds('')).toBeNull();
    expect(parseLapTimeToSeconds(null)).toBeNull();
    expect(parseLapTimeToSeconds('1:65.000')).toBeNull();
    expect(parseLapTimeToSeconds('invalid')).toBeNull();
  });

  it('derives fastest lap from minimum fastest_lap_time with tie handling when DB flags are false', () => {
    const derived = getFastestLapRowIds([
      { id: 'a', is_fastest_lap: false, fastest_lap_time: '1:31.500' },
      { id: 'b', is_fastest_lap: false, fastest_lap_time: '1:30.120' },
      { id: 'c', is_fastest_lap: false, fastest_lap_time: '1:30.12' },
      { id: 'd', is_fastest_lap: false, fastest_lap_time: null },
    ]);
    expect(Array.from(derived).sort()).toEqual(['b', 'c']);
  });

  it('honors explicit DB is_fastest_lap flags when present', () => {
    const flagged = getFastestLapRowIds([
      { id: 'a', is_fastest_lap: true, fastest_lap_time: '1:31.000' },
      { id: 'b', is_fastest_lap: false, fastest_lap_time: '1:30.000' },
    ]);
    expect(Array.from(flagged)).toEqual(['a']);
  });

  it('formats classification statuses including not_classified as NC', () => {
    expect(formatClassificationPosition(1, 'finished')).toBe('1');
    expect(formatClassificationPosition(null, 'not_classified')).toBe('NC');
    expect(formatClassificationPosition(null, 'dnf')).toBe('DNF');
    expect(formatClassificationPosition(null, 'dsq')).toBe('DSQ');
    expect(formatClassificationPosition(null, 'dns')).toBe('DNS');
    expect(isNotClassifiedStatus('not_classified')).toBe(true);
    expect(isNotClassifiedStatus('dnf')).toBe(false);
    expect(getNotClassifiedReason(309)).toContain('309 laps');
    expect(getNotClassifiedReason(null)).toContain('Not classified');
  });

  it('sorts classes in Hypercar, LMP2, LMGT3 order with NC/DNF after classified finishers', () => {
    const rows = sortRaceResults([
      { category: 'LMGT3', classified: true, finish_position: 1, laps_completed: 299, car_number: '92' },
      { category: 'Hypercar', classified: false, finish_position: null, laps_completed: 157, car_number: '11' },
      { category: 'LMP2', classified: true, finish_position: 1, laps_completed: 300, car_number: '22' },
      { category: 'Hypercar', classified: true, finish_position: 2, laps_completed: 335, car_number: '12' },
      { category: 'Hypercar', classified: false, finish_position: null, laps_completed: 309, car_number: '38' },
      { category: 'Hypercar', classified: true, finish_position: 1, laps_completed: 335, car_number: '6' },
    ]);
    expect(rows.map((r) => `${r.category}:#${r.car_number}`)).toEqual([
      'Hypercar:#6',
      'Hypercar:#12',
      'Hypercar:#38',
      'Hypercar:#11',
      'LMP2:#22',
      'LMGT3:#92',
    ]);
  });

  it('prefers DB classification for 2024/2025 whenever rows exist and for 2026 only when complete', () => {
    const winnerRow = { category: 'Hypercar', classified: true, finish_position: 1 };
    expect(
      shouldUseDbClassification({ seasonYear: 2024, dbRaceStatus: 'completed', dbResults: [winnerRow] }),
    ).toBe(true);
    expect(
      shouldUseDbClassification({ seasonYear: 2025, dbRaceStatus: 'completed', dbResults: [] }),
    ).toBe(false);
    expect(
      shouldUseDbClassification({
        seasonYear: 2026,
        dbRaceStatus: 'completed',
        dbResults: [winnerRow],
        seasonCarCount: 35,
      }),
    ).toBe(false);
    expect(
      shouldUseDbClassification({
        seasonYear: 2026,
        dbRaceStatus: 'completed',
        dbResults: Array.from({ length: 35 }, (_, i) => ({
          category: i === 0 ? 'Hypercar' : 'LMGT3',
          classified: true,
          finish_position: i + 1,
        })),
        seasonCarCount: 35,
      }),
    ).toBe(true);
  });

  it('matches static race to DB twin by circuit + date/round, never round alone', () => {
    const dbRaces = [
      { id: 'qatar', scheduled_date: '2024-03-02', round_number: 1, circuit: 'Lusail International Circuit' },
      { id: 'imola', scheduled_date: '2024-04-21', round_number: 2, circuit: 'Autodromo Enzo e Dino Ferrari' },
    ];
    expect(
      findDbRaceTwin(
        { date: '2024-03-02', round: 1, circuit: 'Lusail International Circuit' },
        dbRaces,
      )?.id,
    ).toBe('qatar');
    expect(
      findDbRaceTwin(
        { date: '2024-04-21', round: 2, circuit: 'Monza' },
        dbRaces,
      ),
    ).toBeUndefined();
  });
});
