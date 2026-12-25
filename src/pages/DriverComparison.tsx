import { useState, useMemo } from 'react';
import CountryFlag from '@/components/CountryFlag';
import { useQuery } from '@tanstack/react-query';
import { AuthGate } from "@/components/AuthGate";
import Header from '@/components/Header';
import SEOHead from '@/components/SEOHead';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { drivers2025 } from '@/data/wecData';
import { useSeasonByYear, useHypercarDriverStandings } from '@/hooks/useWecData';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

interface ComparableDriver {
  id: string;
  name: string;
  team: string;
  carNumber: string;
  countryFlag: string;
  class: string;
  points: number;
  wins: number;
  poles: number;
  podiums: number;
  fastestLaps: number;
}

interface CarRaceResultRow {
  finish_position: number;
  is_pole_position: boolean | null;
  is_fastest_lap: boolean | null;
  pole_position: boolean | null;
  fastest_lap: boolean | null;
  cars: {
    car_number: string;
    team_name: string;
  } | null;
}

const DriverComparison = () => {
  const [season, setSeason] = useState<'2026' | '2025'>('2026');
  const [driver1Id, setDriver1Id] = useState<string>('');
  const [driver2Id, setDriver2Id] = useState<string>('');

  const { seasonId: season2026Id, loading: season2026Loading } = useSeasonByYear(2026);
  const { data: standings2026 = [], loading: standingsLoading } = useHypercarDriverStandings(season2026Id);

  const { data: results2026 = [], isLoading: resultsLoading } = useQuery({
    queryKey: ['compare-results-2026', season2026Id],
    queryFn: async (): Promise<CarRaceResultRow[]> => {
      if (!supabase || !season2026Id) return [];
      const { data: raceRows, error: raceErr } = await supabase
        .from('races')
        .select('id')
        .eq('season_id', season2026Id)
        .eq('status', 'completed');
      if (raceErr) throw raceErr;
      const raceIds = (raceRows ?? []).map((r) => r.id);
      if (raceIds.length === 0) return [];
      const { data, error } = await supabase
        .from('race_results')
        .select(
          'finish_position, is_pole_position, is_fastest_lap, pole_position, fastest_lap, cars!race_results_car_id_fkey!inner(car_number, team_name, category)',
        )
        .in('race_id', raceIds)
        .eq('cars.category', 'Hypercar');
      if (error) throw error;
      return (data ?? []) as unknown as CarRaceResultRow[];
    },
    enabled: season === '2026' && !!season2026Id && !!supabase,
    staleTime: 1000 * 60 * 10,
  });

  const drivers2026List = useMemo<ComparableDriver[]>(() => {
    const carStats = new Map<string, { wins: number; poles: number; podiums: number; fastestLaps: number }>();
    for (const row of results2026) {
      const carNum = row.cars?.car_number;
      if (!carNum) continue;
      const prev = carStats.get(carNum) ?? { wins: 0, poles: 0, podiums: 0, fastestLaps: 0 };
      if (row.finish_position === 1) prev.wins += 1;
      if (row.finish_position >= 1 && row.finish_position <= 3) prev.podiums += 1;
      if (row.is_pole_position || row.pole_position) prev.poles += 1;
      if (row.is_fastest_lap || row.fastest_lap) prev.fastestLaps += 1;
      carStats.set(carNum, prev);
    }

    return standings2026.map((row) => {
      const stats = carStats.get(row.car_number) ?? { wins: 0, poles: 0, podiums: 0, fastestLaps: 0 };
      return {
        id: row.driver_id,
        name: row.driver_name,
        team: row.team_name,
        carNumber: `#${row.car_number.replace(/^#+/, '')}`,
        countryFlag: '🏁',
        class: 'HYPERCAR',
        points: Number(row.total_points ?? 0),
        wins: stats.wins,
        poles: stats.poles,
        podiums: stats.podiums,
        fastestLaps: stats.fastestLaps,
      };
    });
  }, [standings2026, results2026]);

  const drivers2025List = useMemo<ComparableDriver[]>(
    () =>
      drivers2025.map((d) => ({
        id: d.id,
        name: d.name,
        team: d.team,
        carNumber: d.carNumber,
        countryFlag: d.countryFlag,
        class: d.class,
        points: d.points ?? 0,
        wins: d.wins ?? 0,
        poles: d.poles ?? 0,
        podiums: d.podiums ?? 0,
        fastestLaps: d.fastestLaps ?? 0,
      })),
    [],
  );

  const activeDrivers = season === '2026' ? drivers2026List : drivers2025List;
  const isLoading = season === '2026' && (season2026Loading || standingsLoading || resultsLoading);

  const driver1 = useMemo(() => activeDrivers.find(d => d.id === driver1Id), [activeDrivers, driver1Id]);
  const driver2 = useMemo(() => activeDrivers.find(d => d.id === driver2Id), [activeDrivers, driver2Id]);

  const handleSeasonChange = (val: string) => {
    setSeason(val as '2026' | '2025');
    setDriver1Id('');
    setDriver2Id('');
  };

  // Metrics to compare
  const metrics = [
    { label: 'Points', key: 'points' as const },
    { label: 'Wins', key: 'wins' as const },
    { label: 'Poles', key: 'poles' as const },
    { label: 'Podiums', key: 'podiums' as const },
    { label: 'Fastest Laps', key: 'fastestLaps' as const },
  ];

  const getWinner = (key: 'points' | 'wins' | 'poles' | 'podiums' | 'fastestLaps', d1?: ComparableDriver, d2?: ComparableDriver) => {
    if (!d1 || !d2) return null;
    const v1 = d1[key] || 0;
    const v2 = d2[key] || 0;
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
        <div className="mb-8 pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-foreground">
              Driver Comparison
            </h1>
            <p className="text-muted-foreground mt-1 text-sm">
              Head-to-head {season} season stats
            </p>
          </div>
          <Tabs value={season} onValueChange={handleSeasonChange}>
            <TabsList className="grid w-full max-w-[180px] grid-cols-2">
              <TabsTrigger value="2026">2026</TabsTrigger>
              <TabsTrigger value="2025">2025</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Driver selectors */}
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 mb-8">
            <Skeleton className="h-11 rounded-lg" />
            <Skeleton className="h-11 rounded-lg" />
          </div>
        ) : (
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
                {activeDrivers.map(d => (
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
                {activeDrivers.map(d => (
                  <option key={d.id} value={d.id} disabled={d.id === driver1Id}>
                    {d.carNumber} {d.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* Comparison table */}
        {driver1 && driver2 ? (
          <div className="glass-card overflow-hidden animate-fade-in">
            {/* Driver headers */}
            <div className="grid grid-cols-3 border-b border-border">
              <div className="p-4 text-center border-r border-border">
                <p className="font-racing text-lg font-bold text-primary">{driver1.carNumber}</p>
                <p className="font-bold text-foreground text-sm mt-1">{driver1.name}</p>
                <p className="text-xs text-muted-foreground">{driver1.team}</p>
                <p className="mt-1"><CountryFlag flag={driver1.countryFlag} size="md" /></p>
              </div>
              <div className="p-4 text-center flex items-center justify-center">
                <span className="text-2xl font-black text-muted-foreground/30">VS</span>
              </div>
              <div className="p-4 text-center border-l border-border">
                <p className="font-racing text-lg font-bold text-primary">{driver2.carNumber}</p>
                <p className="font-bold text-foreground text-sm mt-1">{driver2.name}</p>
                <p className="text-xs text-muted-foreground">{driver2.team}</p>
                <p className="mt-1"><CountryFlag flag={driver2.countryFlag} size="md" /></p>
              </div>
            </div>

            {/* Metrics rows */}
            {metrics.map(metric => {
              const winner = getWinner(metric.key, driver1, driver2);
              const v1 = driver1[metric.key] || 0;
              const v2 = driver2[metric.key] || 0;
              return (
                <div key={metric.key} className="grid grid-cols-3 border-b border-border last:border-0">
                  <div className={`p-4 text-center ${winner === 'left' ? 'bg-primary/10' : ''}`}>
                    <span className={`font-racing text-2xl font-bold ${winner === 'left' ? 'text-primary' : 'text-foreground'}`}>
                      {v1}
                    </span>
                    {winner === 'left' && (
                      <span className="ml-2 text-xs text-primary font-bold">▲</span>
                    )}
                  </div>
                  <div className="p-4 text-center flex items-center justify-center">
                    <span className="text-xs uppercase tracking-widest text-muted-foreground">
                      {metric.label}
                    </span>
                  </div>
                  <div className={`p-4 text-center ${winner === 'right' ? 'bg-primary/10' : ''}`}>
                    {winner === 'right' && (
                      <span className="mr-2 text-xs text-primary font-bold">▲</span>
                    )}
                    <span className={`font-racing text-2xl font-bold ${winner === 'right' ? 'text-primary' : 'text-foreground'}`}>
                      {v2}
                    </span>
                  </div>
                </div>
              );
            })}

            {/* Class info */}
            <div className="grid grid-cols-3 bg-muted/20">
              <div className="p-4 text-center">
                <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary font-medium">
                  {driver1.class}
                </span>
              </div>
              <div className="p-4 text-center">
                <span className="text-xs uppercase tracking-widest text-muted-foreground">Class</span>
              </div>
              <div className="p-4 text-center">
                <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary font-medium">
                  {driver2.class}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="glass-card p-12 text-center text-muted-foreground text-sm">
            Select two drivers above to compare their {season} season stats
          </div>
        )}
      </AuthGate>
      </main>
    </div>
  );
};

export default DriverComparison;