export type SeasonStatusType = 'completed' | 'in-progress' | 'upcoming';
export type ScheduleStatusState = 'loading' | 'error' | 'empty';
export type DriverProfileStatusState = 'loading' | 'unavailable';
export type CircuitRaceStatusState = 'loading' | 'error' | 'loaded' | 'unavailable';

const SEASON_STATUS_LABELS: Record<SeasonStatusType, string> = {
  completed: 'Season completed.',
  'in-progress': 'Season in progress.',
  upcoming: 'Season upcoming.',
};

export function formatSeasonAnnouncement(
  season: number,
  completedRounds: number,
  totalRounds: number,
  status: SeasonStatusType
): string {
  const roundLabel = totalRounds === 1 ? 'round' : 'rounds';
  const statusLabel = SEASON_STATUS_LABELS[status];
  return `Showing ${season} FIA World Endurance Championship standings. ${completedRounds} of ${totalRounds} ${roundLabel} completed. ${statusLabel}`;
}

export function formatDriverComparisonAnnouncement(
  driver1Name?: string | null,
  driver2Name?: string | null
): string {
  const d1 = driver1Name?.trim();
  const d2 = driver2Name?.trim();

  if (d1 && d2) {
    return `Comparing ${d1} and ${d2} 2025 season stats.`;
  }

  if (d1 || d2) {
    return `Selected ${d1 || d2}. Select a second driver to compare 2025 season stats.`;
  }

  return 'Select two drivers to compare their 2025 season stats.';
}

export function formatScheduleStatus(
  state: ScheduleStatusState,
  errorMessage?: string | null
): string {
  switch (state) {
    case 'loading':
      return 'Loading 2026 race schedule...';
    case 'error':
      return errorMessage
        ? `Error loading races: ${errorMessage}`
        : 'Error loading 2026 race schedule.';
    case 'empty':
      return 'No 2026 races available at this time.';
  }
}

export function formatDriverProfileStatus(
  driverName: string,
  state: DriverProfileStatusState
): string {
  const name = driverName.trim() || 'driver';
  if (state === 'loading') {
    return `Loading career profile for ${name}...`;
  }
  return `Extended profile for ${name} is coming soon.`;
}

export function formatCircuitRaceStatus(
  circuitName: string,
  state: CircuitRaceStatusState,
  raceName?: string | null
): string {
  const circuit = circuitName.trim() || 'this circuit';
  switch (state) {
    case 'loading':
      return `Loading 2026 race information for ${circuit}...`;
    case 'error':
      return `Unable to load 2026 race information for ${circuit}.`;
    case 'loaded':
      return raceName?.trim()
        ? `2026 WEC race at ${circuit}: ${raceName.trim()}.`
        : `2026 WEC race information loaded for ${circuit}.`;
    case 'unavailable':
      return 'Race information not available yet.';
  }
}
