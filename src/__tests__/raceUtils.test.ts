import { parseMarginToSeconds } from '@/lib/raceUtils';

describe('parseMarginToSeconds', () => {
  it('parses decimal and integer second strings', () => {
    expect(parseMarginToSeconds('+14.221s')).toBeCloseTo(14.221);
    expect(parseMarginToSeconds('0.5s')).toBeCloseTo(0.5);
    expect(parseMarginToSeconds('12')).toBe(12);
    expect(parseMarginToSeconds('+0.000s')).toBe(0);
  });

  it('parses Xm:Ys margin strings', () => {
    expect(parseMarginToSeconds('+1m:23.456s')).toBeCloseTo(83.456);
    expect(parseMarginToSeconds('2m:05.1s')).toBeCloseTo(125.1);
    expect(parseMarginToSeconds('3m:00')).toBe(180);
  });

  it('parses MM:SS margin strings', () => {
    expect(parseMarginToSeconds('+1:23.456')).toBeCloseTo(83.456);
    expect(parseMarginToSeconds('02:15')).toBe(135);
    expect(parseMarginToSeconds('12:34.5s')).toBeCloseTo(754.5);
  });

  it('parses HH:MM:SS margin strings', () => {
    expect(parseMarginToSeconds('1:02:30')).toBe(3750);
    expect(parseMarginToSeconds('+01:12:05.5s')).toBeCloseTo(4325.5);
  });

  it('returns null for lap gaps', () => {
    expect(parseMarginToSeconds('+1 Lap')).toBeNull();
    expect(parseMarginToSeconds('2 Laps')).toBeNull();
    expect(parseMarginToSeconds('1 lap')).toBeNull();
  });

  it('returns null without throwing or returning NaN for malformed or non-string inputs', () => {
    const invalidInputs = [
      '',
      '   ',
      'N/A',
      'DNF',
      'abc:def',
      '1:',
      ':30',
      '1:75',
      '1:60:00',
      '1:2:3:4',
      '1m:75s',
      '-5.2s',
      null,
      undefined,
      42,
      {},
    ];

    for (const input of invalidInputs) {
      const parsed = parseMarginToSeconds(input as unknown as string);
      expect(parsed).toBeNull();
    }
  });
});
