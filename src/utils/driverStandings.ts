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
 * Normalizes a driver name for grouping split multi-car rows within a season
 * (strips diacritics, lowercases, and removes spaces/punctuation).
 */
export function normalizeDriverName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

function compareCarNumbers(a: string | null, b: string | null): number {
  return (a ?? '').localeCompare(b ?? '', undefined, { numeric: true });
}

/**
 * Merges Hypercar driver rows that share the same normalized driver name within
 * a season (e.g. a driver who raced two different cars). Sums total_points,
 * joins car numbers as "35/36", and remaps round entries to the canonical
 * driver_id (preserving each entry's original car_id) so countback arrays are
 * combined before ranking. Single-car drivers pass through unchanged.
 */
export function mergeSplitHypercarDrivers(
  rows: HypercarDriverStandingRow[],
  roundEntries: DriverRoundEntry[],
  driverDefaultCarMap: Map<string, string>,
): { rows: HypercarDriverStandingRow[]; roundEntries: DriverRoundEntry[] } {
  const groups = new Map<string, HypercarDriverStandingRow[]>();
  for (const row of rows) {
    const normName = normalizeDriverName(row.driver_name ?? '');
    const key = normName ? `${row.season_id ?? ''}::${normName}` : `${row.season_id ?? ''}::id:${row.driver_id ?? ''}`;
    const list = groups.get(key) ?? [];
    list.push(row);
    groups.set(key, list);
  }

  const mergedRows: HypercarDriverStandingRow[] = [];
  const driverIdToCanonical = new Map<string, string>();

  for (const group of groups.values()) {
    if (group.length === 1) {
      mergedRows.push(group[0]);
      continue;
    }

    // Prefer the highest-scoring row as canonical (tie-break: lowest car number)
    const sorted = [...group].sort((a, b) => {
      if (b.total_points !== a.total_points) return b.total_points - a.total_points;
      return compareCarNumbers(a.car_number, b.car_number);
    });
    const canonical = sorted[0];
    const totalPoints = group.reduce((sum, r) => sum + r.total_points, 0);
    const anyRoundsScored = group.some((r) => r.rounds_scored !== null && r.rounds_scored !== undefined);
    const roundsScored = anyRoundsScored
      ? group.reduce((sum, r) => sum + (r.rounds_scored ?? 0), 0)
      : null;

    const uniqueCars = Array.from(
      new Set(group.map((r) => r.car_number).filter((n): n is string => !!n)),
    ).sort(compareCarNumbers);

    if (canonical.driver_id) {
      for (const r of group) {
        if (r.driver_id) {
          driverIdToCanonical.set(r.driver_id, canonical.driver_id);
        }
      }
    }

    mergedRows.push({
      ...canonical,
      car_number: uniqueCars.length > 0 ? uniqueCars.join('/') : canonical.car_number,
      total_points: totalPoints,
      rounds_scored: roundsScored,
    });
  }

  if (driverIdToCanonical.size === 0) {
    return { rows: mergedRows, roundEntries };
  }

  const mergedEntries: DriverRoundEntry[] = roundEntries.map((entry) => {
    const canonicalId = driverIdToCanonical.get(entry.driver_id);
    if (!canonicalId || canonicalId === entry.driver_id) return entry;
    return {
      ...entry,
      driver_id: canonicalId,
      car_id: entry.car_id ?? driverDefaultCarMap.get(entry.driver_id) ?? null,
    };
  });

  return { rows: mergedRows, roundEntries: mergedEntries };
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
