/**
 * Builds the race result set the RaceProfile page renders, from database rows.
 *
 * Kept out of the component so it can be tested without a browser: the page's
 * card and its table must agree, and both come from this one function.
 */

export interface DbRaceResultRow {
  car_id: string;
  finish_position: number | null;
  status: string;
  laps_completed: number | null;
  gap: string | null;
  pole_time: string | null;
  fastest_lap_time: string | null;
  fastest_lap_car_id: string | null;
  car_number: string;
  team_name: string;
  category: 'Hypercar' | 'LMGT3';
  manufacturer: string;
}

export interface DbLineupRow {
  car_id: string;
  lineup_order: number | null;
  drivers: { full_name: string };
}

export interface RaceResultSetView {
  raceId: string;
  winner: string;
  winningTeam: string;
  polePosition: string;
  poleTime: string;
  fastestLap: string;
  fastestLapTime: string;
  fastestLapDriver: string;
  results: {
    position: number;
    carNumber: string;
    team: string;
    manufacturer: string;
    drivers: string[];
    class: 'HYPERCAR' | 'LMGT3';
    laps: number;
    gap: string;
    status: 'Finished' | 'DNF' | 'DSQ';
    color: string;
    flag: string;
    isFastestLap: boolean;
  }[];
}

const DEFAULT_COLOR = '#9ca3af';

export function buildRaceResultSet(
  raceId: string,
  rows: DbRaceResultRow[],
  lineups: DbLineupRow[],
  colorFor: (teamName: string) => string | undefined = () => undefined
): RaceResultSetView | null {
  if (!rows || rows.length === 0) return null;

  const crews = new Map<string, string[]>();
  for (const l of lineups ?? []) {
    const list = crews.get(l.car_id) ?? [];
    list.push(l.drivers.full_name);
    crews.set(l.car_id, list);
  }

  const ordered = [...rows].sort(
    (a, b) => (a.finish_position ?? 999) - (b.finish_position ?? 999)
  );

  // finish_position is the position within class, so both classes have a P1.
  // The overall winner is the Hypercar in P1, never simply the first row.
  const winnerRow = ordered.find(r => r.finish_position === 1 && r.category === 'Hypercar') ?? ordered[0];
  const poleRow =
    ordered.find(r => !!r.pole_time && r.category === 'Hypercar') ?? ordered.find(r => !!r.pole_time);
  const fastestRow = ordered.find(r => !!r.fastest_lap_car_id && r.fastest_lap_car_id === r.car_id)
    ?? ordered.find(r => !!r.fastest_lap_time);

  return {
    raceId,
    winner: winnerRow ? `${winnerRow.manufacturer} #${winnerRow.car_number}` : '',
    winningTeam: winnerRow?.team_name ?? '',
    polePosition: poleRow ? `#${poleRow.car_number} ${poleRow.team_name}` : '',
    poleTime: poleRow?.pole_time ?? '',
    fastestLap: fastestRow ? `#${fastestRow.car_number} ${fastestRow.team_name}` : '',
    fastestLapTime: fastestRow?.fastest_lap_time ?? '',
    fastestLapDriver: fastestRow ? (crews.get(fastestRow.car_id) ?? []).join(' / ') : '',
    results: ordered.map((r, i) => ({
      position: r.finish_position ?? i + 1,
      carNumber: `#${r.car_number}`,
      team: r.team_name,
      manufacturer: r.manufacturer,
      drivers: crews.get(r.car_id) ?? [],
      class: r.category === 'Hypercar' ? 'HYPERCAR' : 'LMGT3',
      laps: r.laps_completed ?? 0,
      gap: r.gap ?? 'Leader',
      status: (r.status === 'finished' ? 'Finished' : r.status.toUpperCase()) as 'Finished' | 'DNF' | 'DSQ',
      color: colorFor(r.team_name) ?? DEFAULT_COLOR,
      flag: '',
      isFastestLap: r.car_id === fastestRow?.car_id,
    })),
  };
}
