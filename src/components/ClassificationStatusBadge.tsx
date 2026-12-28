import { useRef, useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import {
  formatClassificationPosition,
  getNotClassifiedReason,
  isNotClassifiedStatus,
} from '@/lib/raceUtils';
import { cn } from '@/lib/utils';

interface ClassificationStatusBadgeProps {
  finishPosition: number | null | undefined;
  status: string | null | undefined;
  lapsCompleted?: number | null;
  className?: string;
}

/**
 * Renders a classification position or concise status label (e.g. "NC", "DNF", "DSQ", "DNS").
 * For `not_classified` rows, displays "NC" with the reason available on hover, focus, or tap.
 */
export function ClassificationStatusBadge({
  finishPosition,
  status,
  lapsCompleted,
  className,
}: ClassificationStatusBadgeProps) {
  const [open, setOpen] = useState(false);
  const openedByHoverRef = useRef(false);
  const label = formatClassificationPosition(finishPosition, status);

  if (!isNotClassifiedStatus(status)) {
    return <span className={cn('font-racing tabular-nums', className)}>{label}</span>;
  }

  const reason = getNotClassifiedReason(lapsCompleted);

  return (
    <Popover
      open={open}
      onOpenChange={(nextOpen) => {
        openedByHoverRef.current = false;
        setOpen(nextOpen);
      }}
    >
      <PopoverTrigger asChild>
        <button
          type="button"
          aria-label="Not classified — show reason"
          title={reason}
          onPointerEnter={(e) => {
            if (e.pointerType === 'mouse' && !open) {
              openedByHoverRef.current = true;
              setOpen(true);
            }
          }}
          onPointerLeave={(e) => {
            if (e.pointerType === 'mouse' && openedByHoverRef.current) {
              openedByHoverRef.current = false;
              setOpen(false);
            }
          }}
          className={cn(
            'font-racing tabular-nums underline decoration-dotted underline-offset-4 cursor-help rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
            className,
          )}
        >
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        onOpenAutoFocus={(e) => e.preventDefault()}
        onPointerEnter={(e) => {
          if (e.pointerType === 'mouse' && openedByHoverRef.current) {
            setOpen(true);
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType === 'mouse' && openedByHoverRef.current) {
            openedByHoverRef.current = false;
            setOpen(false);
          }
        }}
        className="w-64 p-3 text-xs leading-relaxed"
      >
        <p className="font-semibold text-foreground mb-1">NC — Not Classified</p>
        <p className="text-muted-foreground">{reason}</p>
      </PopoverContent>
    </Popover>
  );
}
