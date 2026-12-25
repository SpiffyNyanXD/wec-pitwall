import fs from 'fs';
import path from 'path';
import { countryNameFor, flagToCode } from '@/lib/countryFlags';

const flagAsset = (code: string) =>
  path.join(process.cwd(), 'public', 'flags', `${code}.svg`);

describe('flagToCode', () => {
  it('accepts an alpha-2 code in either case', () => {
    expect(flagToCode('fr')).toBe('FR');
    expect(flagToCode('GB')).toBe('GB');
  });

  it('maps the alpha-3 codes Supabase stores in cars.country', () => {
    expect(flagToCode('BEL')).toBe('BE');
    expect(flagToCode('CAN')).toBe('CA');
    expect(flagToCode('FRA')).toBe('FR');
    expect(flagToCode('GBR')).toBe('GB');
    expect(flagToCode('GER')).toBe('DE');
    expect(flagToCode('ITA')).toBe('IT');
    expect(flagToCode('JPN')).toBe('JP');
    expect(flagToCode('KOR')).toBe('KR');
    expect(flagToCode('LTU')).toBe('LT');
    expect(flagToCode('LUX')).toBe('LU');
    expect(flagToCode('POL')).toBe('PL');
    expect(flagToCode('POR')).toBe('PT');
    expect(flagToCode('PRT')).toBe('PT');
    expect(flagToCode('QAT')).toBe('QA');
    expect(flagToCode('SUI')).toBe('CH');
    expect(flagToCode('USA')).toBe('US');
  });

  it('converts an emoji flag to its alpha-2 code', () => {
    expect(flagToCode('🇰🇷')).toBe('KR');
    expect(flagToCode('🇱🇺')).toBe('LU');
    expect(flagToCode('🇱🇹')).toBe('LT');
  });

  it('never accepts a multi-indicator string', () => {
    expect(flagToCode('🇫🇷🇦')).toBeNull();
    expect(flagToCode('🇫🇷🇦🇳')).toBeNull();
  });

  it('rejects unknown three-letter codes rather than guessing', () => {
    expect(flagToCode('XYZ')).toBeNull();
  });

  it('returns null for empty, missing and non-flag values', () => {
    expect(flagToCode('')).toBeNull();
    expect(flagToCode(null)).toBeNull();
    expect(flagToCode(undefined)).toBeNull();
    expect(flagToCode('🏁')).toBeNull();
  });

  it('ships an asset for every code it resolves, including KR, LU and LT', () => {
    const codes = ['KR', 'LU', 'LT', 'FR', 'GB', 'US', 'JP', 'IT', 'QA'];
    for (const code of codes) {
      expect(fs.existsSync(flagAsset(code)), `${code}.svg missing`).toBe(true);
    }
  });
});

describe('countryNameFor', () => {
  it('names the codes used for alt text', () => {
    expect(countryNameFor('KR')).toBe('South Korea');
    expect(countryNameFor('LU')).toBe('Luxembourg');
    expect(countryNameFor('LT')).toBe('Lithuania');
    expect(countryNameFor('gb')).toBe('United Kingdom');
  });

  it('returns null when the code is unknown', () => {
    expect(countryNameFor('ZZ')).toBeNull();
    expect(countryNameFor(null)).toBeNull();
  });
});
