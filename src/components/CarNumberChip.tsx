import { cn } from '@/lib/utils';

export interface CarNumberChipProps {
  carNumber: string;
  color: string;
  size?: 'sm' | 'lg';
  className?: string;
}

const sizeClasses: Record<NonNullable<CarNumberChipProps['size']>, string> = {
  sm: 'w-12 h-12 rounded-lg text-lg',
  lg: 'w-16 h-16 rounded-xl text-2xl',
};

/**
 * Displays a car number on a high-contrast neutral surface with a 4px left
 * accent stripe in the team or manufacturer livery color.
 */
export function CarNumberChip({
  carNumber,
  color,
  size = 'lg',
  className,
}: CarNumberChipProps) {
  return (
    <div
      className={cn(
        'shrink-0 flex items-center justify-center bg-card border border-border border-l-4 shadow-sm font-racing font-bold text-foreground',
        sizeClasses[size],
        className
      )}
      style={{ borderLeftColor: color }}
    >
      <span>{carNumber}</span>
    </div>
  );
}

export default CarNumberChip;
