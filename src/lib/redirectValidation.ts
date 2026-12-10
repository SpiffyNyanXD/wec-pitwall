function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * Validates that a redirect target is a safe relative internal path
 * starting with a single forward slash.
 */
export function isSafeRedirectPath(path: string | null | undefined): path is string {
  if (typeof path !== 'string' || path.length === 0) {
    return false;
  }

  if (hasControlCharacters(path)) {
    return false;
  }

  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\')) {
    return false;
  }

  try {
    const parsed = new URL(path, 'https://example.invalid');
    return parsed.origin === 'https://example.invalid';
  } catch {
    return false;
  }
}

/**
 * Returns the path if it is a safe relative internal redirect target,
 * otherwise returns the fallback path (defaults to '/').
 */
export function getSafeRedirectPath(
  rawPath: string | null | undefined,
  fallback = '/',
): string {
  return isSafeRedirectPath(rawPath) ? rawPath : fallback;
}
