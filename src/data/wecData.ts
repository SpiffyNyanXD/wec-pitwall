/**
 * WEC Pitwall — Data Layer
 *
 * I started this project because when I was studying
 * (trying to study btw) I thought for this and started doing this.
 *
 * — SpiffyNyanXD
 */

import type { Driver, Race, Team } from './types';
import { drivers2024, races2024, standings2024, teams2024 } from './seasons/2024';
import { drivers2025, races2025, standings2025, teams2025 } from './seasons/2025';
import { drivers2026, hypercars2026, lmgt3Teams2026, races2026, standings2026 } from './seasons/2026';

export type {
  Driver,
  Team,
  Session,
  RaceResult,
  RaceResultSet,
  Race,
} from './types';

export { circuits, weather } from './circuits';
export { raceResults } from './raceResults';
export { drivers2024, teams2024, races2024, standings2024 };
export { drivers2025, teams2025, races2025, standings2025 };
export { drivers2026, hypercars2026, lmgt3Teams2026, races2026, standings2026 };

// Export combined data
export const drivers = drivers2024;
export const teams = teams2024;
export const races = [...races2024, ...races2025, ...races2026];

// Helper functions
// Lazy-initialized lookup Maps — built on first call, O(1) lookups thereafter.
let _driverMap: Map<string, Driver> | null = null;
let _teamMap: Map<string, Team> | null = null;

const getDriverMap = (): Map<string, Driver> => {
  if (!_driverMap) {
    _driverMap = new Map(
      [...drivers2024, ...drivers2025, ...drivers2026].map(d => [d.id, d])
    );
  }
  return _driverMap;
};

const getTeamMap = (): Map<string, Team> => {
  if (!_teamMap) {
    _teamMap = new Map(
      [...teams2024, ...teams2025, ...hypercars2026, ...lmgt3Teams2026].map(t => [t.id, t])
    );
  }
  return _teamMap;
};

export const getDriverById = (id: string): Driver | undefined => getDriverMap().get(id);

export const getTeamById = (id: string): Team | undefined => getTeamMap().get(id);

export const getDriversByClass = (carClass: 'HYPERCAR' | 'LMP2' | 'LMGT3'): Driver[] => {
  return drivers2024.filter(d => d.class === carClass);
};

export const getTeamsByClass = (carClass: 'HYPERCAR' | 'LMP2' | 'LMGT3'): Team[] => {
  return teams2024.filter(t => t.class === carClass);
};

export const getRacesBySeason = (season: number): Race[] => {
  return races.filter(r => r.season === season);
};

export const getNextRace = (): Race | undefined => {
  const now = new Date();
  return races.find(r => new Date(r.date) > now && r.status === 'upcoming');
};

export const isRaceWeek = (race: Race): boolean => {
  const now = new Date();
  const raceDate = new Date(race.date);
  const weekBefore = new Date(raceDate);
  weekBefore.setDate(weekBefore.getDate() - 7);
  return now >= weekBefore && now <= raceDate;
};

export const getCurrentOrNextRaceWeekRace = (): Race | undefined => {
  const now = new Date();
  // First check for any race in its race week
  const raceWeekRace = races.find(r => isRaceWeek(r));
  if (raceWeekRace) return raceWeekRace;
  // Otherwise return next upcoming race
  return races.find(r => new Date(r.date) > now);
};

export const getDriversBySeason = (season: number): Record<string, unknown>[] => {
  return season === 2025 ? standings2025.hypercars.drivers : drivers2024;
};

export const getTeamsBySeason = (season: number): Team[] => {
  return season === 2025 ? teams2025 : teams2024;
};
