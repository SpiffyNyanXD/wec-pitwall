import { formatCarNumber } from '../lib/entryList';

describe('formatCarNumber', () => {
  test.each([['007', '#007'], ['#009', '#009'], ['##012', '#012'], ['12', '#12'], ['', '']])(
    'formats %s as %s',
    (input, expected) => expect(formatCarNumber(input)).toBe(expected),
  );
});
