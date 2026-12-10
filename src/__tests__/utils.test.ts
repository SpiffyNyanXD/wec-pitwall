import { cn } from '@/lib/utils';

describe('cn', () => {
  it('merges plain class strings', () => {
    expect(cn('px-4', 'py-2', 'text-sm')).toBe('px-4 py-2 text-sm');
  });

  it('ignores falsy and nullish values', () => {
    expect(cn('base', false, null, undefined, '', 'active')).toBe('base active');
  });

  it('supports conditional object and array syntax', () => {
    expect(
      cn(['flex', 'items-center'], {
        'bg-primary': true,
        'bg-muted': false,
      })
    ).toBe('flex items-center bg-primary');
  });

  it('resolves conflicting Tailwind utility classes in favor of the last class', () => {
    expect(cn('px-2 py-1 text-muted-foreground', 'px-6 text-foreground')).toBe(
      'py-1 px-6 text-foreground'
    );
  });

  it('returns an empty string when called with no classes', () => {
    expect(cn()).toBe('');
  });
});
