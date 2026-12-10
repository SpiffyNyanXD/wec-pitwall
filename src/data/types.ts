// ============= Types =============

export interface Driver {
  id: string;
  name: string;
  firstName: string;
  lastName: string;
  nationality: string;
  countryFlag: string;
  team: string;
  teamId: string;
  carNumber: string;
  class: 'HYPERCAR' | 'LMP2' | 'LMGT3';
  points: number;
  position: number;
  dateOfBirth?: string;
  placeOfBirth?: string;
  biography: string;
  careerHighlights: string[];
  facts: string[];
  championships: number;
  leMansWins: number;
  wecWins: number;
  wins?: number;
  poles?: number;
  podiums?: number;
  fastestLaps?: number;
  imageUrl?: string;
  socialLinks?: {
    twitter?: string;
    instagram?: string;
    website?: string;
  };
}

export interface Team {
  id: string;
  name: string;
  manufacturer: string;
  carNumber: string;
  class: 'HYPERCAR' | 'LMP2' | 'LMGT3';
  points: number;
  position: number;
  color: string;
  country: string;
  countryFlag: string;
  drivers: string[];
  // Extended team profile data
  fullName?: string;
  chassis?: string;
  engine?: string;
  teamPrincipal?: string;
  base?: string;
  founded?: string;
  wecDebut?: string;
  championships?: number;
  leMansWins?: number;
  wecWins?: number;
  poles?: number;
  fastestLaps?: number;
  about?: string;
  facts?: string[];
}

export interface Session {
  type: 'FP1' | 'FP2' | 'Qualifying' | 'Hyperpole' | 'Warm Up' | 'Race';
  date: string;
  startTime: string;
  endTime: string;
  duration: string;
  duration_hours?: number;
}

export interface RaceResult {
  position: number;
  carNumber: string;
  team: string;
  manufacturer: string;
  drivers: string[];
  class: 'HYPERCAR' | 'LMP2' | 'LMGT3';
  laps: number;
  gap: string; // '+1:23.456' or 'Leader' or '+1 Lap'
  fastestLap?: string; // '1:34.567'
  isFastestLap?: boolean;
  status: 'Finished' | 'DNF' | 'DSQ';
  color: string;
  flag: string;
}

export interface RaceResultSet {
  raceId: string;
  polePosition: string;
  poleTime: string;
  fastestLap: string;
  fastestLapTime: string;
  fastestLapDriver: string;
  results: RaceResult[];
}

export interface Race {
  id: string;
  name: string;
  circuit: string;
  country: string;
  date: string;
  endDate?: string;
  duration: string;
  duration_hours?: number;
  status: 'upcoming' | 'live' | 'completed' | 'postponed';
  flag: string;
  season: number;
  round: number | null;
  roundNote?: string;
  winner?: string;
  winningTeam?: string;
  polePosition?: string;
  fastestLap?: string;
  trackLength?: string;
  laps?: number;
  sessions?: Session[];
}
