import type { Team } from '../types';

export const teams2025: Team[] = [
  // HYPERCAR - 2025 Final Standings
  { 
    id: 'ferrari-51-2025', name: 'Ferrari AF Corse', manufacturer: 'Ferrari', carNumber: '#51', class: 'HYPERCAR',
    points: 133, position: 1, color: '#DC0000', country: 'Italy', countryFlag: '🇮🇹',
    drivers: ['calado-2025', 'pier-guidi-2025', 'giovinazzi-2025'],
    fullName: 'Ferrari AF Corse', chassis: 'Ferrari 499P', engine: 'Ferrari 3.0L Twin-Turbo V6 Hybrid',
    teamPrincipal: 'Antonello Coletta', base: 'Maranello, Italy', founded: '2021', wecDebut: '2023',
    championships: 1, leMansWins: 1, wecWins: 3, poles: 4, fastestLaps: 5,
    about: '2025 FIA WEC Hypercar World Champions. Ferrari AF Corse clinched the title after a dramatic season, proving the 499P to be the class of the field.',
    facts: ['2025 World Champions', 'Won at COTA', 'Strong mid-season form']
  },
  { 
    id: 'toyota-7-2025', name: 'Toyota Gazoo Racing', manufacturer: 'Toyota', carNumber: '#7', class: 'HYPERCAR', 
    points: 192, position: 2, color: '#E60012', country: 'Japan', countryFlag: '🇯🇵', 
    drivers: ['kobayashi-2025', 'conway-2025', 'delacruz-2025'],
    fullName: 'Toyota Gazoo Racing', chassis: 'Toyota GR010 Hybrid', engine: 'Toyota 3.5L Twin-Turbo V6 Hybrid',
    teamPrincipal: 'Kamui Kobayashi', base: 'Cologne, Germany', founded: '1999', wecDebut: '2012',
    championships: 6, leMansWins: 6, wecWins: 38, poles: 30, fastestLaps: 34,
    about: 'Le Mans 2025 winners but narrowly missed the championship. Toyota #7 won the biggest race but lost the title.',
    facts: ['2025 Le Mans Winners', 'Nyck de Vries joined the team', 'Kamui Kobayashi serves as driver and team principal']
  },
  { 
    id: 'toyota-8-2025', name: 'Toyota Gazoo Racing', manufacturer: 'Toyota', carNumber: '#8', class: 'HYPERCAR', 
    points: 176, position: 3, color: '#E60012', country: 'Japan', countryFlag: '🇯🇵', 
    drivers: ['buemi-2025', 'hartley-2025', 'hirakawa-2025'],
    fullName: 'Toyota Gazoo Racing', chassis: 'Toyota GR010 Hybrid', engine: 'Toyota 3.5L Twin-Turbo V6 Hybrid',
    teamPrincipal: 'Kamui Kobayashi', base: 'Cologne, Germany', founded: '1999', wecDebut: '2012',
    championships: 6, leMansWins: 5, wecWins: 37, poles: 28, fastestLaps: 32,
    about: 'The #8 Toyota had a consistent but not winning season in 2025.',
    facts: ['Finished P3 in championship', 'Won at Fuji', 'Strong qualifying pace throughout']
  },
  { 
    id: 'porsche-6-2025', name: 'Porsche Penske Motorsport', manufacturer: 'Porsche', carNumber: '#6', class: 'HYPERCAR',
    points: 135, position: 4, color: '#C4A747', country: 'Germany', countryFlag: '🇩🇪',
    drivers: ['estre-2025', 'lotterer-2025', 'vanthoor-2025'],
    fullName: 'Porsche Penske Motorsport', chassis: 'Porsche 963', engine: 'Porsche 4.6L Twin-Turbo V8 Hybrid',
    teamPrincipal: 'Urs Kuratle', base: 'Mooresville, USA', founded: '2022', wecDebut: '2023',
    championships: 0, leMansWins: 0, wecWins: 6, poles: 6, fastestLaps: 7,
    about: 'Porsche Penske Motorsport #6 had a solid 2025 season.',
    facts: ['Won 3 races', 'Strong early season']
  },
  {
    id: 'porsche-5-2025', name: 'Porsche Penske Motorsport', manufacturer: 'Porsche', carNumber: '#5', class: 'HYPERCAR',
    points: 152, position: 5, color: '#C4A747', country: 'Germany', countryFlag: '🇩🇪',
    drivers: ['campbell', 'christensen', 'makowiecki'],
    fullName: 'Porsche Penske Motorsport', chassis: 'Porsche 963', engine: 'Porsche 4.6L Twin-Turbo V8 Hybrid',
    teamPrincipal: 'Urs Kuratle', base: 'Mooresville, USA', founded: '2022', wecDebut: '2023',
    championships: 0, leMansWins: 0, wecWins: 4, poles: 3, fastestLaps: 4,
    about: 'The #5 Porsche won at Spa 2025 in dominant fashion.',
    facts: ['Won at Spa-Francorchamps', 'P5 in championship']
  },
  { 
    id: 'ferrari-50-2025', name: 'Ferrari AF Corse', manufacturer: 'Ferrari', carNumber: '#50', class: 'HYPERCAR', 
    points: 148, position: 6, color: '#DC0000', country: 'Italy', countryFlag: '🇮🇹', 
    drivers: ['fuoco', 'molina', 'nielsen'],
    fullName: 'Ferrari AF Corse', chassis: 'Ferrari 499P', engine: 'Ferrari 3.0L Twin-Turbo V6 Hybrid',
    teamPrincipal: 'Antonello Coletta', base: 'Maranello, Italy', founded: '2021', wecDebut: '2023',
    championships: 1, leMansWins: 1, wecWins: 5, poles: 5, fastestLaps: 6,
    about: 'The 2024 champions had a difficult 2025 season, unable to defend their title.',
    facts: ['2024 World Champions', 'Struggled with reliability in 2025']
  },
  { id: 'cadillac-2-2025', name: 'Cadillac Racing', manufacturer: 'Cadillac', carNumber: '#2', class: 'HYPERCAR', points: 124, position: 7, color: '#1E1E1E', country: 'USA', countryFlag: '🇺🇸', drivers: ['bamber', 'lynn', 'westbrook'] },
  { id: 'peugeot-93-2025', name: 'Peugeot TotalEnergies', manufacturer: 'Peugeot', carNumber: '#93', class: 'HYPERCAR', points: 108, position: 8, color: '#0066B1', country: 'France', countryFlag: '🇫🇷', drivers: ['jensen', 'vergne', 'muller'] },
  { id: 'alpine-35-2025', name: 'Alpine Endurance Team', manufacturer: 'Alpine', carNumber: '#35', class: 'HYPERCAR', points: 92, position: 9, color: '#0090FF', country: 'France', countryFlag: '🇫🇷', drivers: ['schumacher', 'lapierre', 'chatin'] },
  { id: 'peugeot-94-2025', name: 'Peugeot TotalEnergies', manufacturer: 'Peugeot', carNumber: '#94', class: 'HYPERCAR', points: 86, position: 10, color: '#0066B1', country: 'France', countryFlag: '🇫🇷', drivers: ['vandoorne', 'di-resta', 'duval'] },
  // LMP2 (Le Mans 24h Only)
  { 
    id: 'united-22-2025', name: 'United Autosports', manufacturer: 'Oreca', carNumber: '#22', class: 'LMP2', 
    points: 38, position: 1, color: '#FFD700', country: 'UK', countryFlag: '🇬🇧', 
    drivers: ['hanson', 'scherer', 'albuquerque'],
    fullName: 'United Autosports', chassis: 'Oreca 07', engine: 'Gibson GK428 4.2L V8',
    teamPrincipal: 'Zak Brown', base: 'Leeds, United Kingdom', founded: '2010', wecDebut: '2017',
    championships: 2, leMansWins: 2, wecWins: 9, poles: 6, fastestLaps: 8,
    about: 'United Autosports won LMP2 at Le Mans 2025.',
    facts: ['2025 Le Mans LMP2 Winners']
  },
  // LMGT3
  { 
    id: 'manthey-91-2025', name: 'Manthey EMA', manufacturer: 'Porsche', carNumber: '#91', class: 'LMGT3', 
    points: 142, position: 1, color: '#FFA500', country: 'Germany', countryFlag: '🇩🇪', 
    drivers: ['bachler', 'malykhin', 'sturm'],
    fullName: 'Manthey EMA', chassis: 'Porsche 911 GT3 R (992)', engine: 'Porsche 4.0L Flat-Six',
    teamPrincipal: 'Nicolas Raeder', base: 'Meuspath, Germany', founded: '1996', wecDebut: '2024',
    championships: 1, leMansWins: 1, wecWins: 4, poles: 5, fastestLaps: 4,
    about: '2025 LMGT3 World Champions. Manthey dominated the GT class.',
    facts: ['2025 LMGT3 Champions', 'Won at Le Mans']
  },
  { 
    id: 'hor-27-2025', name: 'Heart of Racing', manufacturer: 'Aston Martin', carNumber: '#27', class: 'LMGT3', 
    points: 128, position: 2, color: '#006400', country: 'USA', countryFlag: '🇺🇸', 
    drivers: ['sorensen', 'gunn', 'de-angelis'],
    fullName: 'Heart of Racing Team', chassis: 'Aston Martin Vantage AMR GT3', engine: 'Aston Martin 4.0L Twin-Turbo V8',
    teamPrincipal: 'Ian James', base: 'Indianapolis, USA', founded: '2020', wecDebut: '2024',
    championships: 0, leMansWins: 0, wecWins: 3, poles: 3, fastestLaps: 4,
    about: 'Heart of Racing finished runner-up in 2025 LMGT3.',
    facts: ['P2 in championship', 'Strong American presence']
  },
  { 
    id: 'afc-55-2025', name: 'AF Corse', manufacturer: 'Ferrari', carNumber: '#55', class: 'LMGT3', 
    points: 118, position: 3, color: '#DC143C', country: 'Italy', countryFlag: '🇮🇹', 
    drivers: ['costa', 'ledogar', 'sernagiotto'],
    fullName: 'AF Corse', chassis: 'Ferrari 296 GT3', engine: 'Ferrari 3.0L Twin-Turbo V6',
    teamPrincipal: 'Amato Ferrari', base: 'Piacenza, Italy', founded: '1995', wecDebut: '2008',
    championships: 5, leMansWins: 4, wecWins: 29, poles: 16, fastestLaps: 21,
    about: 'AF Corse Ferrari finished P3 in LMGT3 2025.',
    facts: ['P3 in championship', 'Most experienced GT team']
  },
];

export const standings2025 = {
  hypercars: {
    champion: {
      drivers: 'Alessandro Pier Guidi / James Calado / Antonio Giovinazzi',
      team: 'Ferrari AF Corse #51',
      manufacturer: 'Ferrari',
    },
    drivers: [
      { position: 1, drivers: 'Pier Guidi / Calado / Giovinazzi', team: 'Ferrari AF Corse #51', points: 133 },
      { position: 2, drivers: 'Kubica / Hanson / Ye', team: 'AF Corse #83', points: 75 },
      { position: 3, drivers: 'Fuoco / Molina / Nielsen', team: 'Ferrari AF Corse #50', points: 60 },
    ],
    manufacturers: [
      { position: 1, manufacturer: 'Ferrari', points: 236 },
      { position: 2, manufacturer: 'Toyota', points: 163 },
      { position: 3, manufacturer: 'Porsche', points: 107 },
      { position: 4, manufacturer: 'Alpine', points: 71 },
      { position: 5, manufacturer: 'BMW', points: 59 },
      { position: 6, manufacturer: 'Cadillac', points: 47 },
      { position: 7, manufacturer: 'Peugeot', points: 34 },
      { position: 8, manufacturer: 'Aston Martin', points: 26 },
    ],
  },
  lmgt3: {
    champion: {
      drivers: 'Richard Lietz / Ryan Hardwick / Riccardo Pera',
      team: 'Manthey 1st Phorm #92',
      manufacturer: 'Porsche',
    },
  },
};
