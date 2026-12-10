import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { AuthGate } from "@/components/AuthGate";
import Header from '@/components/Header';
import SEOHead from '@/components/SEOHead';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { drivers2025 } from '@/data/wecData';

const DriverComparison = () => {
  const [driver1Id, setDriver1Id] = useState<string>('');
  const [driver2Id, setDriver2Id] = useState<string>('');

  const driver1 = useMemo(() => drivers2025.find(d => d.id === driver1Id), [driver1Id]);
  const driver2 = useMemo(() => drivers2025.find(d => d.id === driver2Id), [driver2Id]);

  // Metrics to compare
  const metrics = [
    { label: 'Points', key: 'points' as const },
    { label: 'Wins', key: 'wins' as const },
    { label: 'Poles', key: 'poles' as const },
    { label: 'Podiums', key: 'podiums' as const },
    { label: 'Fastest Laps', key: 'fastestLaps' as const },
  ];

  const getWinner = (key: keyof typeof driver1, d1: typeof driver1, d2: typeof driver2) => {
    if (!d1 || !d2) return null;
    const v1 = (d1[key] as number) || 0;
    const v2 = (d2[key] as number) || 0;
    if (v1 > v2) return 'left';
    if (v2 > v1) return 'right';
    return 'tie';
  };

  return (
    <div className="min-h-screen bg-background">

            <SEOHead
        title="Driver Comparison | WEC Pitwall"
        description="Head-to-head WEC driver comparison — points, wins, podiums, pole positions and fastest laps side by side."
        url="/compare"
      />
      <Header />
      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 px-4">
        <AuthGate featureName="Driver Comparison">
        <div className="mb-8 pt-2">
          <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-foreground">
            Driver Comparison
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Head-to-head 2025 season stats
          </p>
        </div>

        {/* Driver selectors */}
        <div className="grid grid-cols-2 gap-4 mb-8">
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground mb-2 block">
              Driver 1
            </label>
            <select
              value={driver1Id}
              onChange={e => setDriver1Id(e.target.value)}
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50"
            >
              <option value="">Select driver...</option>
              {drivers2025.map(d => (
                <option key={d.id} value={d.id} disabled={d.id === driver2Id}>
                  {d.carNumber} {d.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs uppercase tracking-widest text-muted-foreground mb-2 block">
              Driver 2
            </label>
            <select
              value={driver2Id}
              onChange={e => setDriver2Id(e.target.value)}
              className="w-full bg-muted/30 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50"
            >
              <option value="">Select driver...</option>
              {drivers2025.map(d => (
                <option key={d.id} value={d.id} disabled={d.id === driver1Id}>
                  {d.carNumber} {d.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Comparison table */}
        {driver1 && driver2 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="glass-card overflow-hidden"
          >
            <Table className="table-fixed w-full">
              <TableCaption className="sr-only">
                2025 head-to-head driver comparison between {driver1.name} and {driver2.name}
              </TableCaption>

              {/* Driver headers */}
              <TableHeader className="[&_tr]:border-b [&_tr]:border-border">
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead
                    id="compare-driver-1"
                    scope="col"
                    className="w-1/3 h-auto p-2.5 sm:p-4 text-center border-r border-border align-top"
                  >
                    <p className="font-racing text-base sm:text-lg font-bold text-primary tabular-nums">
                      {driver1.carNumber}
                    </p>
                    <p className="font-bold text-foreground text-xs sm:text-sm mt-1 break-words">
                      {driver1.name}
                    </p>
                    <p className="text-[11px] sm:text-xs font-normal text-muted-foreground break-words">
                      {driver1.team}
                    </p>
                    <p className="text-base sm:text-lg mt-1" aria-hidden="true">
                      {driver1.countryFlag}
                    </p>
                  </TableHead>
                  <TableHead
                    id="compare-metric"
                    scope="col"
                    className="w-1/3 h-auto p-2.5 sm:p-4 text-center align-middle"
                  >
                    <span className="text-xl sm:text-2xl font-black text-muted-foreground/30" aria-hidden="true">
                      VS
                    </span>
                    <span className="sr-only">Metric</span>
                  </TableHead>
                  <TableHead
                    id="compare-driver-2"
                    scope="col"
                    className="w-1/3 h-auto p-2.5 sm:p-4 text-center border-l border-border align-top"
                  >
                    <p className="font-racing text-base sm:text-lg font-bold text-primary tabular-nums">
                      {driver2.carNumber}
                    </p>
                    <p className="font-bold text-foreground text-xs sm:text-sm mt-1 break-words">
                      {driver2.name}
                    </p>
                    <p className="text-[11px] sm:text-xs font-normal text-muted-foreground break-words">
                      {driver2.team}
                    </p>
                    <p className="text-base sm:text-lg mt-1" aria-hidden="true">
                      {driver2.countryFlag}
                    </p>
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {/* Metrics rows */}
                {metrics.map(metric => {
                  const winner = getWinner(metric.key, driver1, driver2);
                  const v1 = (driver1[metric.key] as number) || 0;
                  const v2 = (driver2[metric.key] as number) || 0;
                  const metricId = `compare-metric-${metric.key}`;

                  return (
                    <TableRow key={metric.key} className="border-b border-border hover:bg-transparent">
                      <TableCell
                        headers={`compare-driver-1 ${metricId}`}
                        className={`p-2.5 sm:p-4 text-center align-middle ${winner === 'left' ? 'bg-primary/10' : ''}`}
                      >
                        <span className={`font-racing text-xl sm:text-2xl font-bold tabular-nums ${winner === 'left' ? 'text-primary' : 'text-foreground'}`}>
                          {v1}
                        </span>
                        {winner === 'left' && (
                          <>
                            <span className="ml-1.5 sm:ml-2 text-xs text-primary font-bold" aria-hidden="true">▲</span>
                            <span className="sr-only"> ({driver1.name} leads)</span>
                          </>
                        )}
                      </TableCell>
                      <TableHead
                        id={metricId}
                        scope="row"
                        className="h-auto p-2.5 sm:p-4 text-center align-middle font-normal"
                      >
                        <span className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest text-muted-foreground">
                          {metric.label}
                        </span>
                      </TableHead>
                      <TableCell
                        headers={`compare-driver-2 ${metricId}`}
                        className={`p-2.5 sm:p-4 text-center align-middle ${winner === 'right' ? 'bg-primary/10' : ''}`}
                      >
                        {winner === 'right' && (
                          <span className="mr-1.5 sm:mr-2 text-xs text-primary font-bold" aria-hidden="true">▲</span>
                        )}
                        <span className={`font-racing text-xl sm:text-2xl font-bold tabular-nums ${winner === 'right' ? 'text-primary' : 'text-foreground'}`}>
                          {v2}
                        </span>
                        {winner === 'right' && (
                          <span className="sr-only"> ({driver2.name} leads)</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}

                {/* Class and nationality info */}
                <TableRow className="bg-muted/20 border-0 hover:bg-muted/20">
                  <TableCell
                    headers="compare-driver-1 compare-metric-class"
                    className="p-2.5 sm:p-4 text-center align-middle"
                  >
                    <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary font-medium">
                      {driver1.class}
                    </span>
                  </TableCell>
                  <TableHead
                    id="compare-metric-class"
                    scope="row"
                    className="h-auto p-2.5 sm:p-4 text-center align-middle font-normal"
                  >
                    <span className="text-[11px] sm:text-xs uppercase tracking-wider sm:tracking-widest text-muted-foreground">
                      Class
                    </span>
                  </TableHead>
                  <TableCell
                    headers="compare-driver-2 compare-metric-class"
                    className="p-2.5 sm:p-4 text-center align-middle"
                  >
                    <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary font-medium">
                      {driver2.class}
                    </span>
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </motion.div>
        ) : (
          <div className="glass-card p-12 text-center text-muted-foreground text-sm">
            Select two drivers above to compare their 2025 season stats
          </div>
        )}
      </AuthGate>
      </main>
    </div>
  );
};

export default DriverComparison;