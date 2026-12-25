/**
 * Country flags are stored as emoji across the static data and produced by
 * getFlagEmoji for rows that only carry a country code. Neither renders on
 * Windows, which has no flag emoji font, so the app ships its own SVGs in
 * public/flags and resolves either shape to an ISO 3166-1 alpha-2 code.
 */
const REGIONAL_INDICATOR_A = 0x1f1e6;

export const flagToCode = (value?: string | null): string | null => {
  if (!value) return null;
  const trimmed = value.trim();
  if (/^[A-Za-z]{2}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^[A-Za-z]{3}$/.test(trimmed)) return ALPHA3_TO_ALPHA2[trimmed.toUpperCase()] ?? null;
  const chars = Array.from(trimmed);
  // Exactly one flag is two indicators; a longer run (for example a three-letter code
  // expanded into three indicators) is not a flag and must never be emitted.
  if (chars.length !== 2) return null;
  const points = chars.map(char => char.codePointAt(0) ?? 0);
  if (points.some(point => point < REGIONAL_INDICATOR_A || point > REGIONAL_INDICATOR_A + 25)) {
    return null;
  }
  return points.map(point => String.fromCharCode(65 + point - REGIONAL_INDICATOR_A)).join('');
};

/**
 * Supabase stores some countries as ISO 3166-1 alpha-3 (`cars.country`), while the
 * static data and `driver_profiles.nationality_code` use alpha-2. Alpha-3 values are
 * mapped here so a DB-only row still resolves to a real flag instead of a fallback.
 */
const ALPHA3_TO_ALPHA2: Record<string, string> = {
  ARG: 'AR', AUS: 'AU', AUT: 'AT', BEL: 'BE', BRA: 'BR', CAN: 'CA', CHE: 'CH', CHN: 'CN',
  DEU: 'DE', DNK: 'DK', ESP: 'ES', FIN: 'FI', FRA: 'FR', GBR: 'GB', GER: 'DE', HKG: 'HK',
  IDN: 'ID', IRL: 'IE', ISR: 'IL', ITA: 'IT', JPN: 'JP', KOR: 'KR', KNA: 'KN', LIE: 'LI',
  LTU: 'LT', LUX: 'LU', MCO: 'MC', MEX: 'MX', NLD: 'NL', NOR: 'NO', NZL: 'NZ', OMN: 'OM',
  POL: 'PL', POR: 'PT', PRT: 'PT', QAT: 'QA', ROU: 'RO', RUS: 'RU', SUI: 'CH', SWE: 'SE',
  THA: 'TH', TUR: 'TR', USA: 'US', ZAF: 'ZA',
};

/** Human-readable country names for the alt text and tooltip. */
export const COUNTRY_NAMES: Record<string, string> = {
  AO: 'Angola', AR: 'Argentina', AT: 'Austria', AU: 'Australia', BE: 'Belgium', BH: 'Bahrain',
  BH: 'Bahrain', BR: 'Brazil', CA: 'Canada', CH: 'Switzerland', CL: 'Chile', CN: 'China', DE: 'Germany',
  CL: 'Chile', DK: 'Denmark', ES: 'Spain', FI: 'Finland', FR: 'France', GB: 'United Kingdom', GD: 'Grenada',
  HK: 'Hong Kong', ID: 'Indonesia', IE: 'Ireland', IL: 'Israel', IT: 'Italy', JP: 'Japan',
  KN: 'Saint Kitts and Nevis', KR: 'South Korea', LI: 'Liechtenstein', LT: 'Lithuania',
  LU: 'Luxembourg', MC: 'Monaco', MX: 'Mexico', NL: 'Netherlands', NO: 'Norway', NZ: 'New Zealand',
  OM: 'Oman', PL: 'Poland', PT: 'Portugal', QA: 'Qatar', RO: 'Romania', RU: 'Russia',
  SE: 'Sweden', TH: 'Thailand', TR: 'Turkey', US: 'United States', ZA: 'South Africa',
};

export const countryNameFor = (code?: string | null): string | null => {
  if (!code) return null;
  return COUNTRY_NAMES[code.toUpperCase()] ?? null;
};
