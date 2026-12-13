import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type LivePoliteness = 'polite' | 'assertive';

export interface LiveStatusProps {
  message?: string | null;
  children?: ReactNode;
  politeness?: LivePoliteness;
  srOnly?: boolean;
  busy?: boolean;
  className?: string;
}

/**
 * Persistent ARIA live region that stays mounted in the DOM so screen readers
 * reliably announce dynamic state updates.
 */
export const LiveStatus = ({
  message,
  children,
  politeness = 'polite',
  srOnly = true,
  busy = false,
  className,
}: LiveStatusProps) => {
  const role = politeness === 'assertive' ? 'alert' : 'status';

  return (
    <div
      role={role}
      aria-live={politeness}
      aria-atomic="true"
      aria-busy={busy ? 'true' : undefined}
      className={cn(srOnly && 'sr-only', className)}
    >
      {children ?? message ?? ''}
    </div>
  );
};

export interface LoadingRegionProps {
  label?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * Wraps skeleton or placeholder content with status semantics, aria-busy, and a
 * visually hidden loading label without altering visual layout.
 */
export const LoadingRegion = ({
  label = 'Loading content...',
  className,
  children,
}: LoadingRegionProps) => (
  <div role="status" aria-busy="true" className={className}>
    <span className="sr-only">{label}</span>
    {children}
  </div>
);
