export const circuits = [
  { id: 'qatar', name: 'Lusail International Circuit', location: 'Lusail', country: 'Qatar', flag: '🇶🇦', length: '5.419 km', turns: 16, lapRecord: '1:46.783', firstWEC: 2024, description: 'Lusail International Circuit is a motorsport venue in Lusail, Qatar. Originally built for MotoGP, it was upgraded for Formula 1 and WEC racing with extensive lighting for night races.' },
  { id: 'imola', name: 'Autodromo Enzo e Dino Ferrari', location: 'Imola', country: 'Italy', flag: '🇮🇹', length: '4.909 km', turns: 19, lapRecord: '1:30.140', firstWEC: 2024, description: 'Autodromo Enzo e Dino Ferrari is a historic Italian circuit named after Ferrari founder Enzo Ferrari and his son Dino. Known for its challenging, old-school layout with elevation changes.' },
  { id: 'spa', name: 'Circuit de Spa-Francorchamps', location: 'Stavelot', country: 'Belgium', flag: '🇧🇪', length: '7.004 km', turns: 19, lapRecord: '2:01.540', firstWEC: 2012, description: 'Circuit de Spa-Francorchamps is one of the most celebrated tracks in motorsport, featuring the iconic Eau Rouge/Raidillon sequence. Located in the Ardennes forest, it often experiences multiple weather conditions during a single race.' },
  { id: 'le-mans', name: 'Circuit de la Sarthe', location: 'Le Mans', country: 'France', flag: '🇫🇷', length: '13.626 km', turns: 38, lapRecord: '3:26.9 (Hypercar Race)', firstWEC: 2012, description: "Circuit de la Sarthe is the legendary venue of the 24 Hours of Le Mans, the world's oldest active sports car endurance race. The circuit combines permanent sections with public roads closed for the event." },
  { id: 'sao-paulo', name: 'Interlagos', location: 'São Paulo', country: 'Brazil', flag: '🇧🇷', length: '4.309 km', turns: 15, lapRecord: '1:25.789', firstWEC: 2012, description: 'Autódromo José Carlos Pace (Interlagos) is a challenging circuit with significant elevation changes and passionate local fans. Known for unpredictable weather and dramatic racing.' },
  { id: 'cota', name: 'Circuit of the Americas', location: 'Austin, Texas', country: 'USA', flag: '🇺🇸', length: '5.513 km', turns: 20, lapRecord: '1:48.123', firstWEC: 2013, description: 'Circuit of the Americas features a mix of high-speed straights and technical sections inspired by classic circuits. The iconic Turn 1 hill provides spectacular racing action.' },
  { id: 'fuji', name: 'Fuji Speedway', location: 'Oyama', country: 'Japan', flag: '🇯🇵', length: '4.563 km', turns: 16, lapRecord: '1:28.234', firstWEC: 2012, description: 'Fuji Speedway sits at the base of Mount Fuji, offering stunning views and challenging racing conditions. The 1.475km start/finish straight is one of the longest in motorsport.' },
  { id: 'barcelona', name: 'Circuit de Barcelona-Catalunya', location: 'Montmeló', country: 'Spain', flag: '🇪🇸', length: '4.657 km', turns: 14, lapRecord: '1:31.812', firstWEC: 2026, description: 'Circuit de Barcelona-Catalunya is an all-around test of chassis and aero performance, featuring a mix of high and low-speed corners and a long main straight.' },
  // Race lap record: Lando Norris, 2025 Italian GP (https://www.formula1.com/en/results/2025/races/1268/italy/fastest-laps).
  { id: 'monza', name: 'Autodromo Nazionale Monza', location: 'Monza', country: 'Italy', flag: '🇮🇹', length: '5.793 km', turns: 11, lapRecord: '1:20.901 (F1 Race)', firstWEC: 2021, description: 'Autodromo Nazionale Monza, known as the Temple of Speed, is one of the fastest circuits in motorsport with long straights and historic chicanes.' },
  { id: 'bahrain', name: 'Bahrain International Circuit', location: 'Sakhir', country: 'Bahrain', flag: '🇧🇭', length: '5.412 km', turns: 15, lapRecord: '1:46.567', firstWEC: 2012, description: 'Bahrain International Circuit hosts the season finale under dramatic floodlights in the desert. The abrasive surface and high temperatures create unique challenges for teams.' }
];

export const weather = {
  location: 'Le Mans, France',
  temperature: 22,
  condition: 'Partly Cloudy',
  humidity: 65,
  windSpeed: 12,
  trackTemp: 38,
  rainChance: 15,
};
