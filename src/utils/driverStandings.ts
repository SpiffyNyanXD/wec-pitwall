export interface HypercarDriverStandingRow {
  season_id: string | null;
  driver_id: string | null;
  driver_name: string | null;
  car_number: string | null;
  team_name: string | null;
  manufacturer: string | null;
  total_points: number;
  rounds_scored: number | null;
  position: number;
}

export interface DriverRoundEntry {
  driver_id: string;
  race_id: string;
  car_id: string | null;
}

export interface RaceFinishEntry {
  race_id: string;
  car_id: string;
  finish_position: number | null;
}

const MAX_COUNTBACK_POSITION = 20;

function buildCountback(finishPositions: (number | null | undefined)[]): number[] {
  const counts = new Array<number>(MAX_COUNTBACK_POSITION).fill(0);
  for (const pos of finishPositions) {
    if (pos !== null && pos !== undefined && pos >= 1 && pos <= MAX_COUNTBACK_POSITION) {
      counts[pos - 1] += 1;
    }
  }
  return counts;
}

function compareCountbackDesc(a: number[], b: number[]): number {
  for (let i = 0; i < MAX_COUNTBACK_POSITION; i++) {
    if (a[i] !== b[i]) return b[i] - a[i];
  }
  return 0;
}

/**
 * Ranks individual Hypercar drivers using FIA WEC championship order:
 * 1. Total individual points (descending)
 * 2. Official countback: count of 1st places, 2nd places, ..., 20th places (descending)
 * Drivers tied on both total points and full countback share the same dense rank position.
 * Display ties are ordered stably by car number then driver name.
 */
export function rankHypercarDriversByCountback(
  rows: HypercarDriverStandingRow[],
  roundEntries: DriverRoundEntry[],
  raceFinishes: RaceFinishEntry[],
  driverDefaultCarMap: Map<string, string>,
): HypercarDriverStandingRow[] {
  const finishByRaceAndCar = new Map<string, number | null>();
  for (const rr of raceFinishes) {
    finishByRaceAndCar.set(`${rr.race_id}:${rr.car_id}`, rr.finish_position);
  }

  const finishesByDriver = new Map<string, (number | null | undefined)[]>();
  for (const entry of roundEntries) {
    const carId = entry.car_id ?? driverDefaultCarMap.get(entry.driver_id);
    if (!carId) continue;
    const finish = finishByRaceAndCar.get(`${entry.race_id}:${carId}`);
    const list = finishesByDriver.get(entry.driver_id) ?? [];
    list.push(finish);
    finishesByDriver.set(entry.driver_id, list);
  }

  const decorated = rows.map((row) => ({
    row,
    countback: buildCountback(row.driver_id ? (finishesByDriver.get(row.driver_id) ?? []) : []),
  }));

  decorated.sort((a, b) => {
    if (b.row.total_points !== a.row.total_points) {
      return b.row.total_points - a.row.total_points;
    }
    const cbCmp = compareCountbackDesc(a.countback, b.countback);
    if (cbCmp !== 0) return cbCmp;
    const carCmp = (a.row.car_number ?? '').localeCompare(b.row.car_number ?? '');
    if (carCmp !== 0) return carCmp;
    return (a.row.driver_name ?? '').localeCompare(b.row.driver_name ?? '');
  });

  let currentPos = 0;
  return decorated.map((item, idx) => {
    if (idx === 0) {
      currentPos = 1;
    } else {
      const prev = decorated[idx - 1];
      const samePoints = item.row.total_points === prev.row.total_points;
      const sameCountback = compareCountbackDesc(item.countback, prev.countback) === 0;
      if (!samePoints || !sameCountback) {
        currentPos += 1;
      }
    }
    return {
      ...item.row,
      position: currentPos,
    };
  });
}
