/** Add one display prefix without stripping the number's leading zeroes. */
export function formatCarNumber(value: string) {
  const number = value.trim().replace(/^#+\s*/, '');
  return number ? `#${number}` : '';
}
