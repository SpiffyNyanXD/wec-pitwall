import { useEffect, useState } from 'react';
import { countryNameFor, flagToCode } from '@/lib/countryFlags';

type CountryFlagProps = {
  /** ISO 3166-1 alpha-2 (or alpha-3) code, when the row has one. */
  code?: string | null;
  /** Emoji flag or country code, which the static data and getFlagEmoji still use. */
  flag?: string | null;
  /** Country name for the alt text and tooltip; falls back to a lookup by code. */
  label?: string | null;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
};

/** Every size is an exact 3:2 box, the aspect ratio of the bundled 513x342 SVGs. */
const SIZE_CLASSES: Record<NonNullable<CountryFlagProps['size']>, string> = {
  sm: 'h-4 w-6',
  md: 'h-6 w-9',
  lg: 'h-12 w-[4.5rem]',
  xl: 'h-12 w-[4.5rem] md:h-20 md:w-[7.5rem]',
};

const CountryFlag = ({ code, flag, label, size = 'sm', className = '' }: CountryFlagProps) => {
  const resolved = flagToCode(code) ?? flagToCode(flag);
  const src = resolved ? `/flags/${resolved}.svg` : null;

  // Track the failed source rather than a boolean: when the prop changes to a flag that
  // does exist, the image must be attempted again instead of staying on the emoji.
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  useEffect(() => {
    setFailedSrc(null);
  }, [src]);

  const fallback = flag?.trim() || '🏁';
  const name = label?.trim() || countryNameFor(resolved) || resolved || undefined;

  if (!src || failedSrc === src) {
    return (
      <span className={`inline-block leading-none ${className}`} aria-label={name}>
        {fallback}
      </span>
    );
  }

  return (
    <img
      src={src}
      alt={name ?? resolved ?? ''}
      title={name ?? resolved ?? ''}
      loading="lazy"
      onError={() => setFailedSrc(src)}
      className={`inline-block rounded-sm object-cover align-middle ${SIZE_CLASSES[size]} ${className}`}
    />
  );
};

export default CountryFlag;
