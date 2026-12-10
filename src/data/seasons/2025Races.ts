import type { Race } from '../types';

// 2025 Season Races (COMPLETED)
export const races2025: Race[] = [
  { 
    id: '2025-1', name: 'Qatar 1812 km', circuit: 'Lusail International Circuit', country: 'Qatar',
    date: '2025-02-28', duration: '10 Hours', duration_hours: 10, status: 'completed', flag: '🇶🇦', season: 2025, round: 1,
    winner: 'Ferrari #51', winningTeam: 'Ferrari AF Corse', trackLength: '5.419 km', laps: 336,
    sessions: [
      { type: 'FP1', date: '2025-02-26', startTime: '11:00', endTime: '12:30', duration: '1h 30m' },
      { type: 'FP2', date: '2025-02-26', startTime: '16:00', endTime: '17:30', duration: '1h 30m' },
      { type: 'Qualifying', date: '2025-02-27', startTime: '17:30', endTime: '18:30', duration: '1h' },
      { type: 'Hyperpole', date: '2025-02-27', startTime: '18:40', endTime: '18:55', duration: '15m' },
      { type: 'Race', date: '2025-02-28', startTime: '12:00', endTime: '22:00', duration: '10h' },
    ]
  },
  { 
    id: '2025-2', name: '6 Hours of Imola', circuit: 'Autodromo Enzo e Dino Ferrari', country: 'Italy', 
    date: '2025-04-20', duration: '6 Hours', duration_hours: 6, status: 'completed', flag: '🇮🇹', season: 2025, round: 2,
    winner: 'Ferrari #51', winningTeam: 'Ferrari AF Corse', trackLength: '4.909 km', laps: 210,
    sessions: [
      { type: 'FP1', date: '2025-04-18', startTime: '10:25', endTime: '11:55', duration: '1h 30m' },
      { type: 'FP2', date: '2025-04-18', startTime: '15:30', endTime: '17:00', duration: '1h 30m' },
      { type: 'Qualifying', date: '2025-04-19', startTime: '14:40', endTime: '15:40', duration: '1h' },
      { type: 'Hyperpole', date: '2025-04-19', startTime: '15:50', endTime: '16:05', duration: '15m' },
      { type: 'Race', date: '2025-04-20', startTime: '12:00', endTime: '18:00', duration: '6h' },
    ]
  },
  { 
    id: '2025-3', name: '6 Hours of Spa', circuit: 'Circuit de Spa-Francorchamps', country: 'Belgium', 
    date: '2025-05-10', duration: '6 Hours', duration_hours: 6, status: 'completed', flag: '🇧🇪', season: 2025, round: 3,
    winner: 'Porsche #5', winningTeam: 'Porsche Penske Motorsport', trackLength: '7.004 km', laps: 164,
    sessions: [
      { type: 'FP1', date: '2025-05-08', startTime: '14:00', endTime: '15:30', duration: '1h 30m' },
      { type: 'FP2', date: '2025-05-08', startTime: '19:00', endTime: '20:30', duration: '1h 30m' },
      { type: 'Qualifying', date: '2025-05-09', startTime: '17:10', endTime: '18:10', duration: '1h' },
      { type: 'Hyperpole', date: '2025-05-09', startTime: '18:20', endTime: '18:35', duration: '15m' },
      { type: 'Race', date: '2025-05-10', startTime: '13:00', endTime: '19:00', duration: '6h' },
    ]
  },
  { 
    id: '2025-4', name: '24 Hours of Le Mans', circuit: 'Circuit de la Sarthe', country: 'France', 
    date: '2025-06-14', endDate: '2025-06-15', duration: '24 Hours', duration_hours: 24, status: 'completed', flag: '🇫🇷', season: 2025, round: 4,
    winner: 'AF Corse #83', winningTeam: 'AF Corse', trackLength: '13.626 km', laps: 315,
    sessions: [
                  { type: 'FP1', date: '2025-06-11', startTime: '14:00', endTime: '19:00', duration: '5h' },
      { type: 'FP2', date: '2025-06-12', startTime: '14:00', endTime: '19:00', duration: '5h' },
      { type: 'Qualifying', date: '2025-06-11', startTime: '20:00', endTime: '23:00', duration: '3h' },
      { type: 'Hyperpole', date: '2025-06-12', startTime: '20:00', endTime: '21:00', duration: '1h' },
      { type: 'Warm Up', date: '2025-06-14', startTime: '10:00', endTime: '10:30', duration: '30min' },
      { type: 'Race', date: '2025-06-14', startTime: '16:00', endTime: '16:00', duration: '24h' }


    ]
  }
];
