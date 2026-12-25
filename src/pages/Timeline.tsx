import SEOHead from "@/components/SEOHead";
import CountryFlag from '@/components/CountryFlag';
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import Header from '@/components/Header';
import { AuthGate } from '@/components/AuthGate';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { raceResults, races2024, races2025 } from '@/data/wecData';
import { Badge } from '@/components/ui/badge';
import { useSeasonByYear, useRaces } from '@/hooks/useWecData';
import { supabase } from '@/integrations/supabase/client';
import { Skeleton } from '@/components/ui/skeleton';

type SeasonYear = 2026 | 2025 | 2024;

const MANUFACTURER_COLORS: Record<string, string> = {
  'Ferrari': '#DC0000',
  'Toyota': '#E60012',
  'Porsche': '#C4A747',
  'Cadillac': '#1E3A5F',
  'Alpine': '#0090FF',
  'Peugeot': '#0066B1',
  'BMW': '#1E90FF',
  'Aston Martin': '#005140',
  'Genesis': '#FF4500',
};

function getWinningManufacturer(label?: string, fallback?: string) {
  const manufacturer = label?.split(' ')[0];
  return manufacturer && MANUFACTURER_COLORS[manufacturer] ? manufacturer : fallback;
}

const POINTS_SYSTEM = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1];

interface DbRoundResult {
  race_id: string;
  finish_position: number;
  points_drivers: number | null;
  cars: {
    car_number: string;
    team_name: string;
    category: string;
    manufacturers: { name: string } | null;
  } | null;
}

const Timeline = () => {
  const [selectedSeason, setSelectedSeason] = useState<SeasonYear>(2026);
  const { seasonId: season2026Id, loading: season2026Loading } = useSeasonByYear(2026);
  const { data: dbRaces2026, loading: races2026Loading } = useRaces(season2026Id);

  const race2026Ids = useMemo(
    () => (dbRaces2026 ?? []).filter((r) => r.status === 'completed').map((r) => r.id),
    [dbRaces2026],
  );

  const { data: dbResults2026 = [], isLoading: results2026Loading } = useQuery({
    queryKey: ['timeline-results-2026', season2026Id, race2026Ids],
    queryFn: async (): Promise<DbRoundResult[]> => {
      if (!supabase || race2026Ids.length === 0) return [];
      const { data, error } = await supabase
        .from('race_results')
        .select(
          'race_id, finish_position, points_drivers, cars!race_results_car_id_fkey!inner(car_number, team_name, category, manufacturers(name))',
        )
        .in('race_id', race2026Ids)
        .eq('cars.category', 'Hypercar');
      if (error) throw error;
      return (data ?? []) as unknown as DbRoundResult[];
    },
    enabled: selectedSeason === 2026 && race2026Ids.length > 0 && !!supabase,
    staleTime: 1000 * 60 * 10,
  });

  const is2026 = selectedSeason === 2026;
  const isLoading2026 = is2026 && (season2026Loading || races2026Loading || results2026Loading);

  const seasonRaces = useMemo(() => {
    const races = selectedSeason === 2026
      ? (dbRaces2026 ?? [])
      : selectedSeason === 2024
        ? races2024
        : races2025;
    return races.slice().sort((a, b) => {
      if (a.round === null || a.round === undefined) return 1;
      if (b.round === null || b.round === undefined) return -1;
      return a.round - b.round;
    });
  }, [selectedSeason, dbRaces2026]);

  const getRaceResult = (raceId: string) => {
    return raceResults.find(r => r.raceId === raceId);
  };

  const completedRaces = useMemo(() => {
    if (is2026) {
      return seasonRaces.filter((r) => r.status === 'completed');
    }
    return seasonRaces.filter(r => getRaceResult(r.id));
  }, [is2026, seasonRaces]);

  const formatDate = (dateString: string) => {
    const [year, month, day] = dateString.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  const winner2026ByRace = useMemo(() => {
    const map = new Map<string, { manufacturer: string; label: string; team: string }>();
    if (!is2026) return map;
    for (const row of dbResults2026) {
      if (row.finish_position !== 1 || !row.cars) continue;
      const mfr = row.cars.manufacturers?.name ?? '';
      const label = `${mfr} #${row.cars.car_number.replace(/^#+/, '')}`.trim();
      map.set(row.race_id, { manufacturer: mfr, label, team: row.cars.team_name });
    }
    return map;
  }, [is2026, dbResults2026]);

  const manufacturerWins = useMemo(() => {
    const wins: Record<string, { count: number; color: string }> = {};
    seasonRaces.forEach(race => {
      const dbWin = is2026 ? winner2026ByRace.get(race.id) : undefined;
      const result = is2026 ? undefined : getRaceResult(race.id);
      const winner = result?.results[0];
      const manufacturer = dbWin?.manufacturer || getWinningManufacturer(race.winner, winner?.manufacturer);
      if (manufacturer) {
        if (!wins[manufacturer]) {
          wins[manufacturer] = {
            count: 0,
            color: MANUFACTURER_COLORS[manufacturer] || winner?.color || '#333'
          };
        }
        wins[manufacturer].count += 1;
      }
    });
    return Object.entries(wins).sort((a, b) => b[1].count - a[1].count);
  }, [is2026, seasonRaces, winner2026ByRace]);

  const totalWins = manufacturerWins.reduce((sum, [, wins]) => sum + wins.count, 0);

  const pointsProgression = useMemo(() => {
    const progression: Record<string, { name: string; points: number[] }> = {};
    const completedRoundIds = completedRaces.map(r => r.id);

    if (is2026) {
      const byRace = new Map<string, DbRoundResult[]>();
      for (const row of dbResults2026) {
        const list = byRace.get(row.race_id) ?? [];
        list.push(row);
        byRace.set(row.race_id, list);
      }
      completedRoundIds.forEach((raceId, roundIndex) => {
        const rows = byRace.get(raceId) ?? [];
        for (const entry of rows) {
          if (!entry.cars) continue;
          const key = `${entry.cars.team_name} #${entry.cars.car_number}`;
          if (!progression[key]) {
            progression[key] = { name: key, points: new Array(completedRaces.length).fill(0) };
          }
          const pts = Number(entry.points_drivers ?? 0);
          const prevPoints = roundIndex > 0 ? progression[key].points[roundIndex - 1] : 0;
          progression[key].points[roundIndex] = prevPoints + pts;
        }
        Object.keys(progression).forEach(key => {
          if (progression[key].points[roundIndex] === 0 && roundIndex > 0) {
            progression[key].points[roundIndex] = progression[key].points[roundIndex - 1];
          }
        });
      });
    } else {
      completedRoundIds.forEach((raceId, roundIndex) => {
        const result = getRaceResult(raceId);
        if (result) {
          result.results.forEach(entry => {
            const key = entry.team + ' ' + entry.carNumber;
            if (!progression[key]) {
              progression[key] = {
                name: key,
                points: new Array(completedRaces.length).fill(0)
              };
            }

            let points = 0;
            if (entry.position <= 10) {
              points = POINTS_SYSTEM[entry.position - 1];
            }
            if (entry.isFastestLap) {
              points += 1;
            }

            const prevPoints = roundIndex > 0 ? progression[key].points[roundIndex - 1] : 0;
            progression[key].points[roundIndex] = prevPoints + points;
          });

          Object.keys(progression).forEach(key => {
            if (progression[key].points[roundIndex] === 0 && roundIndex > 0) {
              progression[key].points[roundIndex] = progression[key].points[roundIndex - 1];
            }
          });
        }
      });
    }

    return Object.values(progression).sort((a, b) => {
      const aPoints = a.points[a.points.length - 1] || 0;
      const bPoints = b.points[b.points.length - 1] || 0;
      return bPoints - aPoints;
    }).slice(0, 5);
  }, [is2026, completedRaces, dbResults2026]);

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title="Season Timeline"
        description="FIA WEC season timeline — race winners, pole positions and championship milestones."
        url="/timeline"
      />
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 px-4 relative z-10">
        <AuthGate featureName="Historical Data">
        <div className="mb-8 animate-fade-in">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <h1 className="text-3xl md:text-4xl font-bold">
              <span className="text-gradient">Season Timeline</span>
            </h1>

            <Tabs
              value={selectedSeason.toString()}
              onValueChange={(val) => setSelectedSeason(parseInt(val, 10) as SeasonYear)}
            >
              <TabsList className="grid w-full max-w-[260px] grid-cols-3">
                <TabsTrigger value="2026" className="text-sm md:text-base">2026</TabsTrigger>
                <TabsTrigger value="2025" className="text-sm md:text-base">2025</TabsTrigger>
                <TabsTrigger value="2024" className="text-sm md:text-base">2024</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
        </div>

        {/* Timeline Horizontal Scroll */}
        <div className="mb-12 relative">
          {isLoading2026 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6">
              {[...Array(8)].map((_, i) => (
                <Skeleton key={i} className="h-36 rounded-xl" />
              ))}
            </div>
          ) : (
            <div className="overflow-x-auto pb-6 custom-scrollbar">
              <div className="flex gap-4 min-w-max md:grid md:grid-cols-4 md:min-w-0 md:gap-6 items-start">
                {seasonRaces.map((race, index) => {
                  const dbWin = is2026 ? winner2026ByRace.get(race.id) : undefined;
                  const result = is2026 ? undefined : getRaceResult(race.id);
                  const winner = result?.results[0];
                  const winnerLabel = dbWin?.label ?? race.winner ?? (winner ? `${winner.manufacturer} ${winner.carNumber}` : null);
                  const winnerTeam = dbWin?.team ?? race.winningTeam ?? winner?.team;
                  const isUpcoming = !winnerLabel;
                  const winnerColor = MANUFACTURER_COLORS[dbWin?.manufacturer ?? getWinningManufacturer(race.winner, winner?.manufacturer) ?? '']
                    || winner?.color || 'transparent';

                  return (
                    <div
                      key={race.id}
                      className="relative w-[280px] md:w-auto shrink-0 animate-fade-in"
                      style={{ animationDelay: `${index * 0.08}s` }}
                    >
                      {index < seasonRaces.length - 1 && (
                        <div className="hidden md:block absolute top-1/2 -right-3 w-6 h-[2px] z-0 -translate-y-1/2"
                             style={{ backgroundColor: winnerColor !== 'transparent' ? winnerColor : 'hsl(var(--border))' }}
                        />
                      )}

                      <Link to={`/race/${race.id}`} className="block relative z-10">
                        <div
                          className={`glass-card p-4 transition-all duration-300 hover:scale-[1.02] border-2 ${isUpcoming ? 'opacity-50' : ''}`}
                          style={{ borderColor: isUpcoming ? 'transparent' : `${winnerColor}40` }}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <Badge variant="outline" className="font-racing text-xs">
                              Round {race.round}
                            </Badge>
                            <CountryFlag flag={race.flag} />
                          </div>

                          <h3 className="text-lg font-bold truncate mb-1">{race.name}</h3>
                          <p className="text-sm text-muted-foreground mb-4">{formatDate(race.date)}</p>

                          <div className="pt-3 border-t border-border/50">
                            {isUpcoming ? (
                              <div className="flex items-center gap-2 text-muted-foreground">
                                <span className="text-sm">TBD</span>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <div className="w-3 h-3 rounded-full" style={{ backgroundColor: winnerColor }} />
                                <span className="text-sm font-medium truncate" title={winnerTeam ?? undefined}>
                                  Winner: {winnerLabel}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Manufacturer Dominance */}
        {!isLoading2026 && totalWins > 0 && (
          <div
            className="mb-12 glass-card p-6 animate-fade-in"
            style={{ animationDelay: '0.3s' }}
          >
            <h2 className="text-2xl font-bold mb-6">Manufacturer Dominance</h2>
            <div className="space-y-4">
              {manufacturerWins.map(([manufacturer, data]) => (
                <div key={manufacturer} className="flex items-center gap-4">
                  <div className="w-24 text-sm font-medium shrink-0">{manufacturer}</div>
                  <div className="flex-1 h-6 bg-muted rounded-sm overflow-hidden flex">
                    <div
                      className="h-full origin-left animate-grow-x"
                      style={{
                        backgroundColor: data.color,
                        width: `${(data.count / totalWins) * 100}%`,
                        animationDelay: '0.5s',
                      }}
                    />
                  </div>
                  <div className="w-16 text-sm text-muted-foreground text-right shrink-0">
                    {data.count} win{data.count !== 1 ? 's' : ''}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Points Progression Table */}
        {!isLoading2026 && completedRaces.length > 0 && pointsProgression.length > 0 && (
          <div
            className="glass-card p-6 overflow-x-auto animate-fade-in"
            style={{ animationDelay: '0.4s' }}
          >
            <h2 className="text-2xl font-bold mb-6">Championship Progression (Top 5)</h2>
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-muted-foreground uppercase bg-muted/50">
                <tr>
                  <th className="px-4 py-3 font-medium rounded-tl-lg">Team / Car</th>
                  {completedRaces.map((race, index) => (
                    <th key={race.id} className="px-4 py-3 font-racing text-center">
                      R{index + 1}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-center rounded-tr-lg font-bold">Total</th>
                </tr>
              </thead>
              <tbody>
                {pointsProgression.map((entry) => (
                  <tr key={entry.name} className="border-b border-border/50 hover:bg-muted/20">
                    <td className="px-4 py-4 font-medium">{entry.name}</td>
                    {entry.points.map((points, pIndex) => (
                      <td key={pIndex} className="px-4 py-4 text-center font-racing">
                        {points}
                      </td>
                    ))}
                    <td className="px-4 py-4 text-center font-racing font-bold text-primary">
                      {entry.points[entry.points.length - 1]}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

      </AuthGate>
      </main>
    </div>
  );
};

export default Timeline;
