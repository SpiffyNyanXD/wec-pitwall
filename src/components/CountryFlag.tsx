import { useState } from 'react';
import { flagToCode } from '@/lib/countryFlags';

type CountryFlagProps = {
  /** ISO 3166-1 alpha-2 code, when the row has one. */
  code?: string | null;
  /** Emoji flag, which the static data and getFlagEmoji still use. */
  flag?: string | null;
  /** Country name for the alt text and tooltip. */
  label?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
};

const SIZE_CLASSES: Record<NonNullable<CountryFlagProps['size']>, string> = {
  sm: 'h-4 w-6',
  md: 'h-6 w-9',
  lg: 'h-12 w-20',
};

const CountryFlag = ({ code, flag, label, size = 'sm', className = '' }: CountryFlagProps) => {
  const [failed, setFailed] = useState(false);
  const resolved = flagToCode(code) ?? flagToCode(flag);
  const fallback = flag?.trim() || '—';

  if (!resolved || failed) {
    return (
      <span className={`inline-block leading-none ${className}`} aria-label={label ?? undefined}>
        {fallback}
      </span>
    );
  }

  return (
    <img
      src={`/flags/${resolved}.svg`}
      alt={label ?? resolved}
      title={label ?? resolved}
      width={24}
      height={16}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`inline-block rounded-sm object-cover align-middle ${SIZE_CLASSES[size]} ${className}`}
    />
  );
};

export default CountryFlag;
