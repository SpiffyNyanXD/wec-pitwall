const ISO_ALPHA_2_PATTERN = /^[A-Za-z]{2}$/;

export const getFlagEmoji = (code: string | null | undefined): string => {
  if (typeof code !== 'string') return '🏁';
  const trimmed = code.trim();
  if (!ISO_ALPHA_2_PATTERN.test(trimmed)) return '🏁';

  return trimmed
    .toUpperCase()
    .split('')
    .map(c => String.fromCodePoint(0x1F1E6 + c.charCodeAt(0) - 65))
    .join('');
};
