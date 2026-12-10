import { getSafeRedirectPath, isSafeRedirectPath } from '@/lib/redirectValidation';

describe('redirectValidation', () => {
  describe('isSafeRedirectPath', () => {
    it('accepts valid relative paths starting with a single slash', () => {
      expect(isSafeRedirectPath('/')).toBe(true);
      expect(isSafeRedirectPath('/settings')).toBe(true);
      expect(isSafeRedirectPath('/teams/ferrari-af-corse')).toBe(true);
      expect(isSafeRedirectPath('/favorites?tab=teams#top')).toBe(true);
    });

    it('rejects protocol-relative URLs', () => {
      expect(isSafeRedirectPath('//evil.com')).toBe(false);
      expect(isSafeRedirectPath('//evil.com/path')).toBe(false);
      expect(isSafeRedirectPath('///evil.com')).toBe(false);
    });

    it('rejects external URLs and dangerous schemes', () => {
      expect(isSafeRedirectPath('https://evil.com')).toBe(false);
      expect(isSafeRedirectPath('http://evil.com/settings')).toBe(false);
      expect(isSafeRedirectPath('javascript:alert(1)')).toBe(false);
      expect(isSafeRedirectPath('data:text/html,<script>alert(1)</script>')).toBe(false);
    });

    it('rejects backslash bypasses, missing leading slash, control chars, and empty values', () => {
      expect(isSafeRedirectPath('/\\evil.com')).toBe(false);
      expect(isSafeRedirectPath('\\/evil.com')).toBe(false);
      expect(isSafeRedirectPath('settings')).toBe(false);
      expect(isSafeRedirectPath(' /settings')).toBe(false);
      expect(isSafeRedirectPath('/settings\n//evil.com')).toBe(false);
      expect(isSafeRedirectPath('')).toBe(false);
      expect(isSafeRedirectPath(null)).toBe(false);
      expect(isSafeRedirectPath(undefined)).toBe(false);
    });
  });

  describe('getSafeRedirectPath', () => {
    it('returns the path when safe', () => {
      expect(getSafeRedirectPath('/settings')).toBe('/settings');
      expect(getSafeRedirectPath('/race/le-mans?session=race')).toBe('/race/le-mans?session=race');
    });

    it('falls back to / for unsafe or missing values', () => {
      expect(getSafeRedirectPath('//evil.com')).toBe('/');
      expect(getSafeRedirectPath('https://evil.com')).toBe('/');
      expect(getSafeRedirectPath('/\\evil.com')).toBe('/');
      expect(getSafeRedirectPath(null)).toBe('/');
      expect(getSafeRedirectPath(undefined)).toBe('/');
    });

    it('supports a custom fallback path', () => {
      expect(getSafeRedirectPath('https://evil.com', '/auth')).toBe('/auth');
    });
  });
});
