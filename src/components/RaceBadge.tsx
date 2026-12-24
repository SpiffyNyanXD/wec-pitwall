import { RaceBadgeStatus } from '@/utils/raceStatus';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface RaceBadgeProps {
  status: RaceBadgeStatus;
  className?: string;
}

/**
 * Renders the label and styling for a computed race status, with a pulsing live
 * indicator and optional additional CSS classes.
 */
export function RaceBadge({ status, className }: RaceBadgeProps) {
  const badgeStyles: Record<RaceBadgeStatus, string> = {
    done:      'bg-muted text-muted-foreground',
    live:      'bg-secondary text-secondary-foreground animate-pulse',
    next:      'bg-primary text-primary-foreground font-semibold',
    upcoming:  'bg-muted text-foreground',
    postponed: 'bg-wec-gold text-background',
    cancelled: 'bg-muted text-muted-foreground/70',
  }

  const badgeLabels: Record<RaceBadgeStatus, string> = {
    done:      'Done',
    live:      'LIVE',
    next:      'Next',
    upcoming:  'Upcoming',
    postponed: 'Postponed',
    cancelled: 'Cancelled',
  }

  return (
    <Badge className={cn("px-2 py-0.5 text-xs rounded border-0 uppercase tracking-wider", badgeStyles[status], className)}>
      {status === 'live' ? (
        <span className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-400 animate-pulse" />
          {badgeLabels[status]}
        </span>
      ) : (
        badgeLabels[status]
      )}
    </Badge>
  );
}
