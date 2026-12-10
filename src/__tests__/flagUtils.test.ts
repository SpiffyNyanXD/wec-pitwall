import { getFlagEmoji } from '@/lib/flagUtils';

describe('getFlagEmoji', () => {
  it('converts valid two-letter ISO country codes to flag emojis', () => {
    expect(getFlagEmoji('FR')).toBe('🇫🇷');
    expect(getFlagEmoji('it')).toBe('🇮🇹');
    expect(getFlagEmoji('Jp')).toBe('🇯🇵');
    expect(getFlagEmoji('  gb  ')).toBe('🇬🇧');
  });

  it('returns checkered flag fallback for invalid strings', () => {
    expect(getFlagEmoji('')).toBe('🏁');
    expect(getFlagEmoji('   ')).toBe('🏁');
    expect(getFlagEmoji('F')).toBe('🏁');
    expect(getFlagEmoji('FRA')).toBe('🏁');
    expect(getFlagEmoji('12')).toBe('🏁');
    expect(getFlagEmoji('U$')).toBe('🏁');
    expect(getFlagEmoji('ÉÉ')).toBe('🏁');
  });

  it('returns checkered flag fallback for nullish and non-string inputs', () => {
    expect(getFlagEmoji(null)).toBe('🏁');
    expect(getFlagEmoji(undefined)).toBe('🏁');
    expect(getFlagEmoji(123 as unknown as string)).toBe('🏁');
    expect(getFlagEmoji({} as unknown as string)).toBe('🏁');
  });
});
