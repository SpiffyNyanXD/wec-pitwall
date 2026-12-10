import * as React from 'react';
import { Link } from 'react-router-dom';
import { Crown, Medal, Award } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';

export interface StandingsTableRow {
  id: string;
  position: number;
  name: string;
  carNumber?: string;
  subtitle?: string;
  points: number | string;
  href?: string;
  leadingVisual?: React.ReactNode;
}

export interface StandingsTableProps {
  caption: string;
  entrantLabel: string;
  rows: StandingsTableRow[];
  variant?: 'card' | 'historic';
}

const getRankLabel = (position: number): string | null => {
  switch (position) {
    case 1:
      return '1st place';
    case 2:
      return '2nd place';
    case 3:
      return '3rd place';
    default:
      return null;
  }
};

const renderPositionCell = (position: number) => {
  const rankLabel = getRankLabel(position);

  if (position === 1) {
    return (
      <span className="inline-flex items-center justify-center w-6">
        <Crown className="w-5 h-5 text-wec-gold" aria-hidden="true" />
        <span className="sr-only">{rankLabel}</span>
      </span>
    );
  }
  if (position === 2) {
    return (
      <span className="inline-flex items-center justify-center w-6">
        <Medal className="w-5 h-5 text-wec-silver" aria-hidden="true" />
        <span className="sr-only">{rankLabel}</span>
      </span>
    );
  }
  if (position === 3) {
    return (
      <span className="inline-flex items-center justify-center w-6">
        <Award className="w-5 h-5 text-wec-bronze" aria-hidden="true" />
        <span className="sr-only">{rankLabel}</span>
      </span>
    );
  }

  return (
    <span className="font-racing text-base sm:text-lg 3xl:text-2xl tabular-nums text-muted-foreground">
      {position}
    </span>
  );
};

export const StandingsTable = ({
  caption,
  entrantLabel,
  rows,
  variant = 'card',
}: StandingsTableProps) => {
  const cellBgClass =
    variant === 'historic'
      ? 'bg-muted/20 group-hover:bg-muted/30'
      : 'bg-card/50 group-hover:bg-card/80';

  const baseCellClass = cn(
    'align-middle border-y border-border/50 transition-colors',
    cellBgClass,
  );

  return (
    <Table className="border-separate border-spacing-y-2">
      <TableCaption className="sr-only">{caption}</TableCaption>
      <TableHeader className="[&_tr]:border-b-0">
        <TableRow className="border-0 hover:bg-transparent">
          <TableHead
            scope="col"
            className="h-8 w-14 sm:w-16 pl-3 pr-2 text-center text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Position
          </TableHead>
          <TableHead
            scope="col"
            className="h-8 px-2 sm:px-3 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            {entrantLabel}
          </TableHead>
          <TableHead
            scope="col"
            className="h-8 w-20 sm:w-24 pl-2 pr-3 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground"
          >
            Points
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => {
          const entrantText = (
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 min-w-0">
                {row.carNumber && (
                  <span className="font-racing text-xs sm:text-sm font-bold text-primary shrink-0 tabular-nums">
                    {row.carNumber}
                  </span>
                )}
                <span
                  className={cn(
                    'font-medium text-foreground text-sm 3xl:text-lg break-words',
                    row.href && 'group-hover:text-primary transition-colors',
                  )}
                >
                  {row.name}
                </span>
              </div>
              {row.subtitle && (
                <p className="text-xs text-muted-foreground break-words mt-0.5">
                  {row.subtitle}
                </p>
              )}
            </div>
          );

          return (
            <TableRow
              key={row.id}
              className="border-0 hover:bg-transparent group tap-highlight"
            >
              <TableCell
                className={cn(
                  baseCellClass,
                  'pl-3 pr-2 py-3 3xl:py-5 text-center whitespace-nowrap border-l rounded-l-lg',
                )}
              >
                {renderPositionCell(row.position)}
              </TableCell>

              <TableCell className={cn(baseCellClass, 'px-2 sm:px-3 py-3 3xl:py-5')}>
                <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                  {row.leadingVisual && (
                    <div className="shrink-0">{row.leadingVisual}</div>
                  )}
                  {row.href ? (
                    <Link
                      to={row.href}
                      className="flex-1 min-w-0 flex items-center min-h-[44px] md:min-h-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                    >
                      {entrantText}
                    </Link>
                  ) : (
                    entrantText
                  )}
                </div>
              </TableCell>

              <TableCell
                className={cn(
                  baseCellClass,
                  'pl-2 pr-3 py-3 3xl:py-5 text-right whitespace-nowrap border-r rounded-r-lg',
                )}
              >
                <span className="font-racing text-base sm:text-lg 3xl:text-2xl font-bold text-foreground tabular-nums">
                  {row.points}
                </span>
                <span className="text-xs text-muted-foreground ml-1">pts</span>
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
};

export default StandingsTable;
