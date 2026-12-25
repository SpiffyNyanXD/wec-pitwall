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
  const chars = Array.from(trimmed);
  if (chars.length !== 2) return null;
  const points = chars.map(char => char.codePointAt(0) ?? 0);
  if (points.some(point => point < REGIONAL_INDICATOR_A || point > REGIONAL_INDICATOR_A + 25)) {
    return null;
  }
  return points.map(point => String.fromCharCode(65 + point - REGIONAL_INDICATOR_A)).join('');
};
