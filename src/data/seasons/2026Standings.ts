import type { Team } from '../types';

export const hypercars2026: Team[] = [
  { id: 'ferrari-50', name: 'Ferrari AF Corse', manufacturer: 'Ferrari', carNumber: '#50', class: 'HYPERCAR', points: 24, position: 0, color: '#DC0000', country: 'Italy', countryFlag: '🇮🇹', drivers: [] },
  { id: 'ferrari-51', name: 'Ferrari AF Corse', manufacturer: 'Ferrari', carNumber: '#51', class: 'HYPERCAR', points: 0, position: 0, color: '#DC0000', country: 'Italy', countryFlag: '🇮🇹', drivers: [] },
  { id: 'toyota-7', name: 'Toyota Gazoo Racing', manufacturer: 'Toyota', carNumber: '#7', class: 'HYPERCAR', points: 25, position: 0, color: '#E60012', country: 'Japan', countryFlag: '🇯🇵', drivers: [] },
  { id: 'toyota-8', name: 'Toyota Gazoo Racing', manufacturer: 'Toyota', carNumber: '#8', class: 'HYPERCAR', points: 26, position: 0, color: '#E60012', country: 'Japan', countryFlag: '🇯🇵', drivers: [] },
  { id: 'porsche-5', name: 'Porsche Penske Motorsport', manufacturer: 'Porsche', carNumber: '#5', class: 'HYPERCAR', points: 0, position: 0, color: '#C4A747', country: 'Germany', countryFlag: '🇩🇪', drivers: [] },
  { id: 'porsche-6', name: 'Porsche Penske Motorsport', manufacturer: 'Porsche', carNumber: '#6', class: 'HYPERCAR', points: 0, position: 0, color: '#C4A747', country: 'Germany', countryFlag: '🇩🇪', drivers: [] },
  { id: 'cadillac-12', name: 'Hertz Team JOTA', manufacturer: 'Cadillac', carNumber: '#12', class: 'HYPERCAR', points: 0, position: 0, color: '#6B9FD4', country: 'UK', countryFlag: '🇬🇧', drivers: [] },
  { id: 'cadillac-38', name: 'Hertz Team JOTA', manufacturer: 'Cadillac', carNumber: '#38', class: 'HYPERCAR', points: 0, position: 0, color: '#6B9FD4', country: 'UK', countryFlag: '🇬🇧', drivers: [] },
  { id: 'peugeot-93', name: 'Peugeot TotalEnergies', manufacturer: 'Peugeot', carNumber: '#93', class: 'HYPERCAR', points: 0, position: 0, color: '#E8C840', country: 'France', countryFlag: '🇫🇷', drivers: [] },
  { id: 'peugeot-94', name: 'Peugeot TotalEnergies', manufacturer: 'Peugeot', carNumber: '#94', class: 'HYPERCAR', points: 0, position: 0, color: '#E8C840', country: 'France', countryFlag: '🇫🇷', drivers: [] },
  { id: 'alpine-35', name: 'Alpine Endurance Team', manufacturer: 'Alpine', carNumber: '#35', class: 'HYPERCAR', points: 0, position: 0, color: '#0039A6', country: 'France', countryFlag: '🇫🇷', drivers: [] },
  { id: 'alpine-36', name: 'Alpine Endurance Team', manufacturer: 'Alpine', carNumber: '#36', class: 'HYPERCAR', points: 0, position: 0, color: '#0039A6', country: 'France', countryFlag: '🇫🇷', drivers: [] },
  { id: 'bmw-15', name: 'BMW M Team WRT', manufacturer: 'BMW', carNumber: '#15', class: 'HYPERCAR', points: 24, position: 0, color: '#1C69D4', country: 'Germany', countryFlag: '🇩🇪', drivers: [] },
  { id: 'bmw-20', name: 'BMW M Team WRT', manufacturer: 'BMW', carNumber: '#20', class: 'HYPERCAR', points: 35, position: 0, color: '#1C69D4', country: 'Germany', countryFlag: '🇩🇪', drivers: [] },
  { id: 'aston-007', name: 'Aston Martin Thor Team', manufacturer: 'Aston Martin', carNumber: '#007', class: 'HYPERCAR', points: 0, position: 0, color: '#006400', country: 'UK', countryFlag: '🇬🇧', drivers: [] },
  { id: 'aston-009', name: 'Aston Martin Thor Team', manufacturer: 'Aston Martin', carNumber: '#009', class: 'HYPERCAR', points: 0, position: 0, color: '#006400', country: 'UK', countryFlag: '🇬🇧', drivers: [] },
  { id: 'genesis-17', name: 'Genesis Magma Racing', manufacturer: 'Genesis', carNumber: '#17', class: 'HYPERCAR', points: 0, position: 0, color: '#FF4500', country: 'South Korea', countryFlag: '🇰🇷', drivers: [] },
  { id: 'genesis-19', name: 'Genesis Magma Racing', manufacturer: 'Genesis', carNumber: '#19', class: 'HYPERCAR', points: 0, position: 0, color: '#FF4500', country: 'South Korea', countryFlag: '🇰🇷', drivers: [] },
];

export const standings2026 = {
  hypercars: {
    drivers: [
      { id: 'rast-2026', position: 1, drivers: 'Frijns / Rast / van der Linde', name: 'Frijns / Rast / van der Linde', displayName: 'Frijns / Rast / van der Linde', team: 'BMW M Team WRT #20', class: 'HYPERCAR', teamId: 'bmw-20', points: 35, countryFlag: '🇩🇪' },
      { id: 'buemi-2026', position: 2, drivers: 'Buemi / Hartley / Hirakawa', name: 'Buemi / Hartley / Hirakawa', displayName: 'Buemi / Hartley / Hirakawa', team: 'Toyota Gazoo Racing #8', class: 'HYPERCAR', teamId: 'toyota-8', points: 26, countryFlag: '🇯🇵' },
      { id: 'conway-2026', position: 3, drivers: 'Conway / Kobayashi / de Vries', name: 'Conway / Kobayashi / de Vries', displayName: 'Conway / Kobayashi / de Vries', team: 'Toyota Gazoo Racing #7', class: 'HYPERCAR', teamId: 'toyota-7', points: 25, countryFlag: '🇯🇵' },
      { id: 'kevin-magnussen', position: 4, drivers: 'Magnussen / Marciello / Vanthoor', name: 'Magnussen / Marciello / Vanthoor', displayName: 'Magnussen / Marciello / Vanthoor', team: 'BMW M Team WRT #15', class: 'HYPERCAR', teamId: 'bmw-15', points: 24, countryFlag: '🇩🇪' },
      { id: 'fuoco-2026', position: 5, drivers: 'Fuoco / Molina / Nielsen', name: 'Fuoco / Molina / Nielsen', displayName: 'Fuoco / Molina / Nielsen', team: 'Ferrari AF Corse #50', class: 'HYPERCAR', teamId: 'ferrari-50', points: 24, countryFlag: '🇮🇹' },
      { id: 'guidi-2026', position: 6, drivers: 'Pier Guidi / Calado / Giovinazzi', name: 'Pier Guidi / Calado / Giovinazzi', displayName: 'Pier Guidi / Calado / Giovinazzi', team: 'Ferrari AF Corse #51', class: 'HYPERCAR', teamId: 'ferrari-51', points: 0, countryFlag: '🇮🇹' },
      { id: 'deletraz-2026', position: 7, drivers: 'Delétraz / Stevens / Nato', name: 'Delétraz / Stevens / Nato', displayName: 'Delétraz / Stevens / Nato', team: 'Hertz Team JOTA #12', class: 'HYPERCAR', teamId: 'cadillac-12', points: 0, countryFlag: '🇬🇧' },
      { id: 'bourdais-2026', position: 8, drivers: 'Bourdais / Bamber / Aitken', name: 'Bourdais / Bamber / Aitken', displayName: 'Bourdais / Bamber / Aitken', team: 'Hertz Team JOTA #38', class: 'HYPERCAR', teamId: 'cadillac-38', points: 0, countryFlag: '🇬🇧' },
      { id: 'lotterer-2026', position: 9, drivers: 'Lotterer / Derani / Jaubert', name: 'Lotterer / Derani / Jaubert', displayName: 'Lotterer / Derani / Jaubert', team: 'Genesis Magma Racing #17', class: 'HYPERCAR', teamId: 'genesis-17', points: 0, countryFlag: '🇰🇷' },
      { id: 'estre-2026', position: 10, drivers: 'Estre / Campbell / Andlauer', name: 'Estre / Campbell / Andlauer', displayName: 'Estre / Campbell / Andlauer', team: 'Porsche Penske Motorsport #6', class: 'HYPERCAR', teamId: 'porsche-6', points: 0, countryFlag: '🇩🇪' },
      { id: 'dacosta-2026', position: 11, drivers: 'da Costa / Milesi / Habsburg', name: 'da Costa / Milesi / Habsburg', displayName: 'da Costa / Milesi / Habsburg', team: 'Alpine Endurance Team #35', class: 'HYPERCAR', teamId: 'alpine-35', points: 0, countryFlag: '🇫🇷' },
      { id: 'makowiecki-2026', position: 12, drivers: 'Makowiecki / Gounon / Martins', name: 'Makowiecki / Gounon / Martins', displayName: 'Makowiecki / Gounon / Martins', team: 'Alpine Endurance Team #36', class: 'HYPERCAR', teamId: 'alpine-36', points: 0, countryFlag: '🇫🇷' },
      { id: 'tincknell-2026', position: 13, drivers: 'Tincknell / Gamble / Gunn', name: 'Tincknell / Gamble / Gunn', displayName: 'Tincknell / Gamble / Gunn', team: 'Aston Martin Thor Team #007', class: 'HYPERCAR', teamId: 'aston-007', points: 0, countryFlag: '🇬🇧' },
    ],
    manufacturers: [
      { position: 1, manufacturer: 'Toyota', points: 50 },
      { position: 2, manufacturer: 'Ferrari', points: 41 },
      { position: 3, manufacturer: 'BMW', points: 41 },
      { position: 4, manufacturer: 'Aston Martin', points: 14 },
      { position: 5, manufacturer: 'Alpine', points: 12 },
      { position: 6, manufacturer: 'Cadillac', points: 6 },
      { position: 7, manufacturer: 'Peugeot', points: 6 },
      { position: 8, manufacturer: 'Genesis', points: 4 },
    ]
  }
};
