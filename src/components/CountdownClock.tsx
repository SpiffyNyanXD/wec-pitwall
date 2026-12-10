import { memo, useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

export type CountdownVariant = 'primary' | 'gold';

interface TimeLeft {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
}

const VARIANT_STYLES: Record<
  CountdownVariant,
  { container: string; card: string; value: string }
> = {
  primary: {
    container: 'flex gap-2 justify-between md:gap-4',
    card: 'glass-card px-2 py-2 md:px-6 md:py-4 min-w-[55px] md:min-w-[90px] text-center border-primary/30',
    value: 'font-racing text-2xl md:text-4xl font-bold text-foreground',
  },
  gold: {
    container: 'flex gap-3 md:gap-4',
    card: 'glass-card px-4 py-3 md:px-6 md:py-4 min-w-[70px] md:min-w-[90px] text-center border-wec-gold/30',
    value: 'text-2xl md:text-4xl font-bold text-foreground',
  },
};

const ZERO_TIME_LEFT: TimeLeft = { days: 0, hours: 0, minutes: 0, seconds: 0 };

const computeRemaining = (targetTimeMs: number): { expired: boolean; timeLeft: TimeLeft } => {
  const difference = targetTimeMs - Date.now();
  if (!(difference > 0)) {
    return { expired: true, timeLeft: ZERO_TIME_LEFT };
  }

  return {
    expired: false,
    timeLeft: {
      days: Math.floor(difference / (1000 * 60 * 60 * 24)),
      hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutes: Math.floor((difference / 1000 / 60) % 60),
      seconds: Math.floor((difference / 1000) % 60),
    },
  };
};

interface TimeBlockProps {
  value: number;
  label: string;
  variant: CountdownVariant;
}

export const TimeBlock = memo(({ value, label, variant }: TimeBlockProps) => {
  const styles = VARIANT_STYLES[variant];

  return (
    <motion.div
      className="flex flex-col items-center"
      whileHover={{ scale: 1.05 }}
    >
      <div className={styles.card}>
        <span className={styles.value}>
          {value.toString().padStart(2, '0')}
        </span>
      </div>
      <span className="text-xs md:text-sm text-muted-foreground mt-2 uppercase tracking-wider">
        {label}
      </span>
    </motion.div>
  );
});

TimeBlock.displayName = 'TimeBlock';

export interface CountdownClockProps {
  targetTimeMs: number;
  variant?: CountdownVariant;
  onExpired?: () => void;
  expiredFallback?: ReactNode;
  className?: string;
}

const CountdownClock = ({
  targetTimeMs,
  variant = 'primary',
  onExpired,
  expiredFallback = null,
  className,
}: CountdownClockProps) => {
  const [state, setState] = useState(() => computeRemaining(targetTimeMs));
  const onExpiredRef = useRef(onExpired);
  onExpiredRef.current = onExpired;

  const expiredFiredRef = useRef(false);

  useEffect(() => {
    expiredFiredRef.current = false;
    let timerId: ReturnType<typeof setInterval> | null = null;

    const stopInterval = () => {
      if (timerId !== null) {
        clearInterval(timerId);
        timerId = null;
      }
    };

    const tick = (): boolean => {
      const next = computeRemaining(targetTimeMs);
      setState((prev) => {
        if (
          prev.expired === next.expired &&
          prev.timeLeft.days === next.timeLeft.days &&
          prev.timeLeft.hours === next.timeLeft.hours &&
          prev.timeLeft.minutes === next.timeLeft.minutes &&
          prev.timeLeft.seconds === next.timeLeft.seconds
        ) {
          return prev;
        }
        return next;
      });

      if (next.expired) {
        stopInterval();
        if (!expiredFiredRef.current) {
          expiredFiredRef.current = true;
          onExpiredRef.current?.();
        }
        return true;
      }

      return false;
    };

    const startInterval = () => {
      if (timerId === null && !document.hidden) {
        timerId = setInterval(tick, 1000);
      }
    };

    const alreadyExpired = tick();
    if (alreadyExpired) {
      return undefined;
    }

    startInterval();

    const handleVisibilityChange = () => {
      if (document.hidden) {
        stopInterval();
      } else {
        const expiredNow = tick();
        if (!expiredNow) {
          startInterval();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      stopInterval();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [targetTimeMs]);

  if (state.expired) {
    return expiredFallback ? <>{expiredFallback}</> : null;
  }

  return (
    <div className={cn(VARIANT_STYLES[variant].container, className)}>
      <TimeBlock value={state.timeLeft.days} label="Days" variant={variant} />
      <TimeBlock value={state.timeLeft.hours} label="Hours" variant={variant} />
      <TimeBlock value={state.timeLeft.minutes} label="Mins" variant={variant} />
      <TimeBlock value={state.timeLeft.seconds} label="Secs" variant={variant} />
    </div>
  );
};

export default CountdownClock;
