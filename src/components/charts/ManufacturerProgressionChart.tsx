import { useId, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { LineChart as LineChartIcon, Table2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface ManufacturerProgressionChartProps {
  season: string;
}

type ProgressionDatum = {
  round: string;
  [manufacturer: string]: string | number;
};

type MarkerShape =
  | 'circle'
  | 'triangle'
  | 'diamond'
  | 'square'
  | 'ring'
  | 'cross'
  | 'star'
  | 'pentagon'
  | 'hexagon'
  | 'square-hollow';

interface SeriesStyle {
  color: string;
  strokeDasharray: string;
  strokeWidth: number;
  marker: MarkerShape;
}

interface CustomDotProps {
  cx?: number;
  cy?: number;
  index?: number;
}

// Points data per manufacturer per round — 2025 season (completed)
const PROGRESSION_DATA_2025: ProgressionDatum[] = [
  { round: 'R1\nQatar', Ferrari: 26, Toyota: 20, Porsche: 15, Alpine: 12, BMW: 10, Cadillac: 8, Peugeot: 6, 'Aston Martin': 4 },
  { round: 'R2\nImola', Ferrari: 51, Toyota: 38, Porsche: 28, Alpine: 22, BMW: 19, Cadillac: 14, Peugeot: 11, 'Aston Martin': 7 },
  { round: 'R3\nSpa', Ferrari: 76, Toyota: 58, Porsche: 44, Alpine: 31, BMW: 27, Cadillac: 21, Peugeot: 16, 'Aston Martin': 10 },
  { round: 'R4\nLe Mans', Ferrari: 133, Toyota: 59, Porsche: 50, Alpine: 31, BMW: 27, Cadillac: 21, Peugeot: 16, 'Aston Martin': 16 },
  { round: 'R5\nSao Paulo', Ferrari: 148, Toyota: 84, Porsche: 65, Alpine: 41, BMW: 35, Cadillac: 27, Peugeot: 20, 'Aston Martin': 18 },
  { round: 'R6\nCOTA', Ferrari: 173, Toyota: 99, Porsche: 77, Alpine: 51, BMW: 43, Cadillac: 33, Peugeot: 24, 'Aston Martin': 20 },
  { round: 'R7\nFuji', Ferrari: 198, Toyota: 124, Porsche: 89, Alpine: 59, BMW: 49, Cadillac: 39, Peugeot: 28, 'Aston Martin': 22 },
  { round: 'R8\nBahrain', Ferrari: 236, Toyota: 163, Porsche: 107, Alpine: 71, BMW: 59, Cadillac: 47, Peugeot: 34, 'Aston Martin': 26 },
];

// 2024
const PROGRESSION_DATA_2024: ProgressionDatum[] = [
  { round: 'R1\nQatar', Porsche: 39, Toyota: 9, Ferrari: 12, Alpine: 15, BMW: 3, Cadillac: 12, Peugeot: 0, Lamborghini: 0 },
  { round: 'R2\nImola', Porsche: 53, Toyota: 43, Ferrari: 31, Alpine: 15, BMW: 15, Cadillac: 12, Peugeot: 4, Lamborghini: 0 },
  { round: 'R3\nSpa', Porsche: 83, Toyota: 58, Ferrari: 49, Alpine: 23, BMW: 21, Cadillac: 12, Peugeot: 4, Lamborghini: 0 },
  { round: 'R4\nLe Mans', Porsche: 108, Toyota: 96, Ferrari: 99, Alpine: 23, BMW: 21, Cadillac: 14, Peugeot: 4, Lamborghini: 2 },
  { round: 'R5\nSao Paulo', Porsche: 126, Toyota: 122, Ferrari: 109, Alpine: 25, BMW: 25, Cadillac: 14, Peugeot: 10, Lamborghini: 2 },
  { round: 'R6\nCOTA', Porsche: 141, Toyota: 147, Ferrari: 128, Alpine: 37, BMW: 37, Cadillac: 24, Peugeot: 12, Lamborghini: 2 },
  { round: 'R7\nFuji', Porsche: 161, Toyota: 151, Ferrari: 134, Alpine: 52, BMW: 49, Peugeot: 34, Cadillac: 30, Lamborghini: 11 },
  { round: 'R8\nBahrain', Toyota: 190, Porsche: 188, Ferrari: 137, Alpine: 70, BMW: 64, Peugeot: 57, Cadillac: 42, Lamborghini: 11 },
];

// 2026
const PROGRESSION_DATA_2026: ProgressionDatum[] = [
  { round: 'R1\nImola', Ferrari: 18, Toyota: 25, BMW: 16, 'Aston Martin': 6, Alpine: 4, Cadillac: 4, Peugeot: 0, Genesis: 0 },
  { round: 'R2\nSpa', Toyota: 50, Ferrari: 41, BMW: 41, 'Aston Martin': 14, Alpine: 12, Cadillac: 6, Peugeot: 6, Genesis: 4 },
];

const MANUFACTURER_SERIES_CONFIG: Record<string, SeriesStyle> = {
  Ferrari: {
    color: '#EF4444',
    strokeDasharray: '',
    strokeWidth: 2.5,
    marker: 'circle',
  },
  Toyota: {
    color: '#F97316',
    strokeDasharray: '7 4',
    strokeWidth: 2.25,
    marker: 'triangle',
  },
  Porsche: {
    color: '#EAB308',
    strokeDasharray: '2 4',
    strokeWidth: 2.25,
    marker: 'diamond',
  },
  Alpine: {
    color: '#3B82F6',
    strokeDasharray: '8 3 2 3',
    strokeWidth: 2,
    marker: 'square',
  },
  BMW: {
    color: '#38BDF8',
    strokeDasharray: '11 4',
    strokeWidth: 2,
    marker: 'ring',
  },
  Cadillac: {
    color: '#A855F7',
    strokeDasharray: '4 3',
    strokeWidth: 2,
    marker: 'cross',
  },
  Peugeot: {
    color: '#14B8A6',
    strokeDasharray: '6 2 6 5',
    strokeWidth: 2,
    marker: 'star',
  },
  'Aston Martin': {
    color: '#10B981',
    strokeDasharray: '10 3 2 3 2 3',
    strokeWidth: 2,
    marker: 'pentagon',
  },
  Genesis: {
    color: '#EC4899',
    strokeDasharray: '3 3 9 3',
    strokeWidth: 2,
    marker: 'hexagon',
  },
};

const FALLBACK_SERIES_STYLES: SeriesStyle[] = [
  {
    color: '#94A3B8',
    strokeDasharray: '1 3 5 3',
    strokeWidth: 2,
    marker: 'square-hollow',
  },
  {
    color: '#84CC16',
    strokeDasharray: '5 2 1 2 1 2',
    strokeWidth: 2,
    marker: 'diamond',
  },
];

function getSeriesStyle(manufacturer: string, fallbackIndex: number): SeriesStyle {
  return (
    MANUFACTURER_SERIES_CONFIG[manufacturer] ??
    FALLBACK_SERIES_STYLES[fallbackIndex % FALLBACK_SERIES_STYLES.length]
  );
}

function normalizeRoundLabel(round: string): string {
  return round.replace(/\s*\n\s*/g, ' ').trim();
}

function getPolygonPoints(cx: number, cy: number, radius: number, sides: number, rotationDeg = -90): string {
  const points: string[] = [];
  const rotationRad = (rotationDeg * Math.PI) / 180;
  for (let i = 0; i < sides; i++) {
    const angle = rotationRad + (2 * Math.PI * i) / sides;
    points.push(`${(cx + Math.cos(angle) * radius).toFixed(1)},${(cy + Math.sin(angle) * radius).toFixed(1)}`);
  }
  return points.join(' ');
}

function getStarPoints(cx: number, cy: number, outerRadius: number, innerRadius: number): string {
  const points: string[] = [];
  for (let i = 0; i < 10; i++) {
    const angle = (Math.PI / 5) * i - Math.PI / 2;
    const r = i % 2 === 0 ? outerRadius : innerRadius;
    points.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return points.join(' ');
}

function renderMarkerShape(shape: MarkerShape, cx: number, cy: number, size: number, color: string) {
  switch (shape) {
    case 'circle':
      return <circle cx={cx} cy={cy} r={size} fill={color} />;
    case 'ring':
      return <circle cx={cx} cy={cy} r={size} fill="hsl(var(--card))" stroke={color} strokeWidth={2} />;
    case 'square':
      return <rect x={cx - size} y={cy - size} width={size * 2} height={size * 2} fill={color} />;
    case 'square-hollow':
      return (
        <rect
          x={cx - size}
          y={cy - size}
          width={size * 2}
          height={size * 2}
          fill="hsl(var(--card))"
          stroke={color}
          strokeWidth={1.8}
        />
      );
    case 'triangle':
      return (
        <polygon
          points={`${cx},${cy - size * 1.2} ${cx + size * 1.1},${cy + size * 0.9} ${cx - size * 1.1},${cy + size * 0.9}`}
          fill={color}
        />
      );
    case 'diamond':
      return (
        <polygon
          points={`${cx},${cy - size * 1.2} ${cx + size * 1.1},${cy} ${cx},${cy + size * 1.2} ${cx - size * 1.1},${cy}`}
          fill={color}
        />
      );
    case 'cross':
      return (
        <g stroke={color} strokeWidth={2.2} strokeLinecap="round">
          <line x1={cx - size} y1={cy} x2={cx + size} y2={cy} />
          <line x1={cx} y1={cy - size} x2={cx} y2={cy + size} />
        </g>
      );
    case 'star':
      return <polygon points={getStarPoints(cx, cy, size * 1.3, size * 0.55)} fill={color} />;
    case 'pentagon':
      return <polygon points={getPolygonPoints(cx, cy, size * 1.2, 5)} fill={color} />;
    case 'hexagon':
      return <polygon points={getPolygonPoints(cx, cy, size * 1.2, 6, 0)} fill={color} />;
  }
}

function buildChartSummary(data: ProgressionDatum[], manufacturers: string[]): string {
  if (data.length === 0 || manufacturers.length === 0) {
    return 'No manufacturer points data available for this season.';
  }

  const finalRound = data[data.length - 1];
  const finalRoundLabel = normalizeRoundLabel(finalRound.round);
  const totalRounds = data.length;
  const roundWord = totalRounds === 1 ? 'round' : 'rounds';

  const standings = manufacturers
    .map((name) => ({
      name,
      points: typeof finalRound[name] === 'number' ? finalRound[name] : 0,
    }))
    .sort((a, b) => b.points - a.points);

  const topPoints = standings[0].points;
  const leaders = standings.filter((entry) => entry.points === topPoints);

  if (leaders.length > 1) {
    const leaderNames = leaders.map((entry) => entry.name).join(' and ');
    return `${leaderNames} are tied for the lead with ${topPoints} points after ${totalRounds} ${roundWord} (${finalRoundLabel}).`;
  }

  const leader = standings[0];
  const runnerUp = standings[1];

  if (runnerUp) {
    return `${leader.name} leads with ${leader.points} points after ${totalRounds} ${roundWord} (${finalRoundLabel}), ahead of ${runnerUp.name} with ${runnerUp.points} points.`;
  }

  return `${leader.name} leads with ${leader.points} points after ${totalRounds} ${roundWord} (${finalRoundLabel}).`;
}

const ManufacturerProgressionChart = ({ season }: ManufacturerProgressionChartProps) => {
  const [showTable, setShowTable] = useState(false);
  const summaryId = useId();
  const tablePanelId = useId();

  const data =
    season === '2025'
      ? PROGRESSION_DATA_2025
      : season === '2024'
        ? PROGRESSION_DATA_2024
        : PROGRESSION_DATA_2026;

  const knownManufacturers = Object.keys(MANUFACTURER_SERIES_CONFIG).filter((manufacturer) =>
    data.some((entry) => entry[manufacturer] !== undefined)
  );

  const extraManufacturers: string[] = [];
  for (const entry of data) {
    for (const key of Object.keys(entry)) {
      if (key !== 'round' && !MANUFACTURER_SERIES_CONFIG[key] && !extraManufacturers.includes(key)) {
        extraManufacturers.push(key);
      }
    }
  }

  const manufacturers = [...knownManufacturers, ...extraManufacturers];

  const seriesByManufacturer: Record<string, SeriesStyle> = {};
  let fallbackCounter = 0;
  for (const manufacturer of manufacturers) {
    if (MANUFACTURER_SERIES_CONFIG[manufacturer]) {
      seriesByManufacturer[manufacturer] = MANUFACTURER_SERIES_CONFIG[manufacturer];
    } else {
      seriesByManufacturer[manufacturer] = getSeriesStyle(manufacturer, fallbackCounter);
      fallbackCounter += 1;
    }
  }

  const finalRound = data[data.length - 1];
  const sortedForTable = [...manufacturers].sort((a, b) => {
    const pointsA = finalRound && typeof finalRound[a] === 'number' ? finalRound[a] : 0;
    const pointsB = finalRound && typeof finalRound[b] === 'number' ? finalRound[b] : 0;
    return pointsB - pointsA;
  });

  const summaryText = buildChartSummary(data, manufacturers);
  const chartAriaLabel = `Manufacturers Championship ${season} cumulative points progression chart`;

  return (
    <div className="glass-card p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-foreground">
            Manufacturers Championship — {season}
          </h2>
          <p className="text-xs text-muted-foreground">
            Cumulative points after each round
          </p>
          <p id={summaryId} className="text-xs text-muted-foreground pt-0.5">
            {summaryText}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          aria-pressed={showTable}
          aria-controls={tablePanelId}
          onClick={() => setShowTable((prev) => !prev)}
          className="shrink-0 self-start"
        >
          {showTable ? (
            <>
              <LineChartIcon aria-hidden="true" className="h-4 w-4" />
              View chart
            </>
          ) : (
            <>
              <Table2 aria-hidden="true" className="h-4 w-4" />
              View data table
            </>
          )}
        </Button>
      </div>

      {!showTable && (
        <div
          role="img"
          aria-label={chartAriaLabel}
          aria-describedby={summaryId}
          className="w-full"
        >
          <div aria-hidden="true">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data} margin={{ top: 10, right: 32, left: 4, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis
                  dataKey="round"
                  tickFormatter={(value: string) => normalizeRoundLabel(value)}
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  padding={{ left: 12, right: 16 }}
                  interval="preserveStartEnd"
                  minTickGap={14}
                />
                <YAxis
                  tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }}
                  width={40}
                />
                <Tooltip
                  labelFormatter={(label) => normalizeRoundLabel(String(label))}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '8px',
                    color: 'hsl(var(--foreground))',
                  }}
                />
                {manufacturers.map((manufacturer) => {
                  const style = seriesByManufacturer[manufacturer];
                  return (
                    <Line
                      key={manufacturer}
                      type="monotone"
                      dataKey={manufacturer}
                      stroke={style.color}
                      strokeWidth={style.strokeWidth}
                      strokeDasharray={style.strokeDasharray || undefined}
                      isAnimationActive={false}
                      dot={(props: CustomDotProps) => {
                        if (props.cx == null || props.cy == null) {
                          return <g key={`${manufacturer}-empty-${props.index ?? 0}`} />;
                        }
                        return (
                          <g key={`${manufacturer}-dot-${props.index ?? 0}`}>
                            {renderMarkerShape(style.marker, props.cx, props.cy, 4, style.color)}
                          </g>
                        );
                      }}
                      activeDot={(props: CustomDotProps) => {
                        if (props.cx == null || props.cy == null) {
                          return <g key={`${manufacturer}-active-empty-${props.index ?? 0}`} />;
                        }
                        return (
                          <g key={`${manufacturer}-active-dot-${props.index ?? 0}`}>
                            {renderMarkerShape(style.marker, props.cx, props.cy, 5.5, style.color)}
                          </g>
                        );
                      }}
                    />
                  );
                })}
              </LineChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap items-center justify-center gap-x-4 sm:gap-x-5 gap-y-2 pt-3 border-t border-border/50 mt-3">
              {manufacturers.map((manufacturer) => {
                const style = seriesByManufacturer[manufacturer];
                return (
                  <span
                    key={manufacturer}
                    className="inline-flex items-center gap-2 text-xs text-muted-foreground"
                  >
                    <svg
                      width="28"
                      height="14"
                      viewBox="0 0 28 14"
                      className="shrink-0"
                      aria-hidden="true"
                    >
                      <line
                        x1="1"
                        y1="7"
                        x2="27"
                        y2="7"
                        stroke={style.color}
                        strokeWidth={style.strokeWidth}
                        strokeDasharray={style.strokeDasharray || undefined}
                      />
                      {renderMarkerShape(style.marker, 14, 7, 3.8, style.color)}
                    </svg>
                    <span className="text-foreground">{manufacturer}</span>
                  </span>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <div id={tablePanelId} className={showTable ? 'w-full' : 'sr-only'}>
        <Table>
          <TableCaption>
            Manufacturers Championship {season} cumulative points after each round
          </TableCaption>
          <TableHeader>
            <TableRow>
              <TableHead scope="col">Manufacturer</TableHead>
              {data.map((entry, idx) => (
                <TableHead
                  key={entry.round}
                  scope="col"
                  className={idx === data.length - 1 ? 'text-right text-foreground' : 'text-right'}
                >
                  {normalizeRoundLabel(entry.round)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {sortedForTable.map((manufacturer) => {
              const style = seriesByManufacturer[manufacturer];
              return (
                <TableRow key={manufacturer}>
                  <TableHead scope="row" className="font-medium text-foreground">
                    <span className="inline-flex items-center gap-2 whitespace-nowrap">
                      <svg
                        width="24"
                        height="12"
                        viewBox="0 0 24 12"
                        className="shrink-0"
                        aria-hidden="true"
                      >
                        <line
                          x1="1"
                          y1="6"
                          x2="23"
                          y2="6"
                          stroke={style.color}
                          strokeWidth={style.strokeWidth}
                          strokeDasharray={style.strokeDasharray || undefined}
                        />
                        {renderMarkerShape(style.marker, 12, 6, 3.2, style.color)}
                      </svg>
                      {manufacturer}
                    </span>
                  </TableHead>
                  {data.map((entry, idx) => {
                    const value = entry[manufacturer];
                    return (
                      <TableCell
                        key={`${manufacturer}-${entry.round}`}
                        className={
                          idx === data.length - 1
                            ? 'text-right tabular-nums font-semibold text-foreground'
                            : 'text-right tabular-nums text-muted-foreground'
                        }
                      >
                        {typeof value === 'number' ? value : '—'}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};

export default ManufacturerProgressionChart;