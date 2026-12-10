import type { Driver, Team } from '../types';
export { races2026 } from './2026Races';
export { hypercars2026, standings2026 } from './2026Standings';

export const drivers2026: Driver[] = [
  {
    id: 'kevin-magnussen',
    name: 'Kevin Magnussen',
    firstName: 'Kevin',
    lastName: 'Magnussen',
    nationality: 'Danish',
    countryFlag: '🇩🇰',
    team: 'BMW M Team WRT',
    teamId: 'bmw-15',
    carNumber: '#15',
    class: 'HYPERCAR',
    points: 0,
    position: 0,
    dateOfBirth: '1992-10-05',
    placeOfBirth: 'Roskilde, Denmark',
    biography: 'Kevin Magnussen is a Danish racing driver with extensive Formula 1 experience. After a decade in F1, he transitioned to endurance racing, joining BMW\'s factory WEC effort for the 2026 season.',
    careerHighlights: [
      'Formula 1 Podium Finisher',
      'IMSA SportsCar Championship race winner',
      'Formula Renault 3.5 Champion (2013)'
    ],
    facts: [
      'Son of former F1 driver and Le Mans class winner Jan Magnussen',
      'Scored a podium on his F1 debut in 2014',
      'Raced alongside his father at Le Mans in 2021'
    ],
    championships: 0,
    leMansWins: 0,
    wecWins: 0,
  },
  {
    id: 'schumacher-2026',
    name: 'Mick Schumacher',
    firstName: 'Mick',
    lastName: 'Schumacher',
    nationality: 'German',
    countryFlag: '🇩🇪',
    team: 'Alpine Endurance Team',
    teamId: 'alpine-35',
    carNumber: '#35',
    class: 'HYPERCAR',
    points: 0,
    wins: 0,
    poles: 0,
    podiums: 0,
    fastestLaps: 0,
    position: 0,
    dateOfBirth: '1999-03-22',
    placeOfBirth: 'Vufflens-le-Château, Switzerland',
    biography: 'Mick Schumacher joins Alpine Endurance Team for the 2026 season.',
    careerHighlights: ['Formula 2 Champion (2020)', 'Formula 1 Driver'],
    facts: ['Son of 7-time F1 World Champion Michael Schumacher'],
    championships: 0,
    leMansWins: 0,
    wecWins: 0,
  }
];

export const lmgt3Teams2026: Team[] = [
  { id: 'manthey-92', name: 'Manthey 1st Phorm', manufacturer: 'Porsche', carNumber: '#92', class: 'LMGT3', points: 0, position: 0, color: '#000000', country: 'Germany', countryFlag: '🇩🇪', drivers: [] },
  { id: 'hor-27', name: 'Heart of Racing', manufacturer: 'Aston Martin', carNumber: '#27', class: 'LMGT3', points: 0, position: 0, color: '#006400', country: 'USA', countryFlag: '🇺🇸', drivers: [] },
  { id: 'iron-85', name: 'Iron Dames', manufacturer: 'Lamborghini', carNumber: '#85', class: 'LMGT3', points: 0, position: 0, color: '#FF1493', country: 'Italy', countryFlag: '🇮🇹', drivers: [] },
];
