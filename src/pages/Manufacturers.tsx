import SEOHead from "@/components/SEOHead";
import CountryFlag from '@/components/CountryFlag';
import { useState } from 'react';
import { Trophy, Calendar, Car, Shield, Milestone, Flag } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import Header from '@/components/Header';
import { AuthGate } from '@/components/AuthGate';
import BackButton from '@/components/BackButton';
import { hypercars2026 } from '@/data/wecData';
import { useSeasonByYear, useHypercarManufacturersStandings } from '@/hooks/useWecData';

const manufacturerColors: Record<string, string> = {
  'Ferrari': '#DC0000',
  'Toyota': '#E60012',
  'Porsche': '#C4A747',
  'Cadillac': '#6B9FD4',
  'BMW': '#1C69D4',
  'Peugeot': '#E8C840',
  'Alpine': '#0039A6',
  'Aston Martin': '#005140',
  'Genesis': '#FF4500',
};

const getPositionColor = (position: number) => {
  if (position === 1) return 'text-wec-gold';
  if (position === 2) return 'text-wec-silver';
  if (position === 3) return 'text-wec-bronze';
  return 'text-muted-foreground';
};

const Manufacturers = () => {
  const [activeSeason, setActiveSeason] = useState<'2026' | '2025' | '2024'>('2026');
  const seasonYear = Number(activeSeason);
  const { seasonId, loading: seasonLoading } = useSeasonByYear(seasonYear);
  const {
    data: dbStandings,
    loading: standingsLoading,
    error: standingsError,
  } = useHypercarManufacturersStandings(seasonId);

  const isLoading = seasonLoading || standingsLoading;

  const standingsData = (dbStandings ?? []).map((row) => ({
    manufacturer: row.manufacturer,
    position: Number(row.position),
    points: Number(row.total_points),
  }));

  const maxPoints = standingsData.length > 0
    ? Math.max(...standingsData.map((m) => m.points), 1)
    : 1;

  // Group 2026 cars by manufacturer
  const carsByManufacturer = hypercars2026.reduce((acc, car) => {
    if (!acc[car.manufacturer]) {
      acc[car.manufacturer] = [];
    }
    acc[car.manufacturer].push(car);
    return acc;
  }, {} as Record<string, typeof hypercars2026>);

  return (
    <div className="min-h-screen pb-20 bg-background">
      <SEOHead
        title="WEC Manufacturers Championship 2026 | WEC Pitwall"
        description="2026 FIA WEC Manufacturers Championship — Toyota, Ferrari, BMW, Alpine, Aston Martin, Cadillac, Peugeot, Genesis."
        url="/manufacturers"
      />
      <Header />
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      {/* Hero Section */}
      <div className="relative pt-8 pb-8 overflow-hidden z-10">
        <div className="container relative z-10 px-4">
          <BackButton to="/standings" label="Back to Standings" />
          <div className="mt-6 animate-fade-in">
            <Badge variant="outline" className="mb-4 border-primary/50 text-primary uppercase tracking-widest bg-primary/10">
              <Car className="w-3 h-3 mr-2" />
              World Endurance Championship
            </Badge>
            <h1 className="text-2xl sm:text-4xl md:text-5xl font-bold mb-4 tracking-wide text-gradient break-words">
              MANUFACTURERS
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl">
              Explore the pinnacle of endurance racing engineering, from current standings to future contenders.
            </p>
          </div>
        </div>
      </div>

      <div className="container px-4 space-y-12">
        {/* Championship History Stats */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="animate-fade-in" style={{ animationDelay: '0.1s' }}>
              <Card className="glass-card h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                    <Trophy className="w-4 h-4 mr-2 text-wec-gold" />
                    Most Wins (Le Mans)
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">Porsche</div>
                  <p className="text-sm text-muted-foreground mt-1">19 victories</p>
                </CardContent>
              </Card>
            </div>

            <div className="animate-fade-in" style={{ animationDelay: '0.2s' }}>
              <Card className="glass-card h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                    <Shield className="w-4 h-4 mr-2 text-primary" />
                    Current Champion
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">Toyota</div>
                  <p className="text-sm text-muted-foreground mt-1">2026</p>
                </CardContent>
              </Card>
            </div>

            <div className="animate-fade-in" style={{ animationDelay: '0.3s' }}>
              <Card className="glass-card h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                    <Flag className="w-4 h-4 mr-2 text-blue-500" />
                    Defending Le Mans
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">Toyota</div>
                  <p className="text-sm text-muted-foreground mt-1">Toyota TR010 Hybrid</p>
                </CardContent>
              </Card>
            </div>

            <div className="animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <Card className="glass-card h-full">
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-muted-foreground flex items-center">
                    <Milestone className="w-4 h-4 mr-2 text-purple-500" />
                    Most WEC Titles
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">Audi</div>
                  <p className="text-sm text-muted-foreground mt-1">7 titles (LMP1 era)</p>
                </CardContent>
              </Card>
            </div>
          </div>
        </section>

        {/* Season Standings Section */}
        <AuthGate featureName="Historical Data">
          <section>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
              <h2 className="text-2xl font-bold tracking-wide">
                Championship Standings
              </h2>
              <Tabs
                value={activeSeason}
                onValueChange={(val) => setActiveSeason(val as '2026' | '2025' | '2024')}
                className="w-[260px]"
              >
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="2026">2026</TabsTrigger>
                  <TabsTrigger value="2025">2025</TabsTrigger>
                  <TabsTrigger value="2024">2024</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <Card className="glass-card">
              <CardContent className="p-0">
                {isLoading ? (
                  <div className="divide-y divide-border/50">
                    {[...Array(8)].map((_, i) => (
                      <div key={i} className="p-4 sm:p-6 flex items-center gap-4">
                        <div className="h-7 w-10 rounded bg-muted animate-pulse" />
                        <div className="h-6 w-32 rounded bg-muted animate-pulse" />
                        <div className="flex-1 h-3 rounded-full bg-muted animate-pulse" />
                        <div className="h-7 w-14 rounded bg-muted animate-pulse" />
                      </div>
                    ))}
                  </div>
                ) : standingsError || standingsData.length === 0 ? (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    {standingsError
                      ? `Unable to load ${activeSeason} manufacturer standings from the database.`
                      : `No manufacturer standings have been published for the ${activeSeason} season.`}
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {standingsData.map((manufacturer, index) => {
                      const color = manufacturerColors[manufacturer.manufacturer] || '#666';
                      const width = `${(manufacturer.points / maxPoints) * 100}%`;

                      return (
                        <div
                          key={`${activeSeason}-${manufacturer.manufacturer}`}
                          className="p-4 sm:p-6 flex flex-col sm:flex-row gap-4 items-start sm:items-center relative overflow-hidden group animate-fade-in-left"
                          style={{ animationDelay: `${index * 0.05}s` }}
                        >
                          {/* Left accent border */}
                          <div
                            className="absolute left-0 top-0 bottom-0 w-1 opacity-50 group-hover:opacity-100 transition-opacity"
                            style={{ backgroundColor: color }}
                          />

                          <div className="flex items-center gap-4 w-full sm:w-52 shrink-0">
                            <div className={`text-2xl font-racing font-bold w-8 text-center tabular-nums ${getPositionColor(manufacturer.position)}`}>
                              P{manufacturer.position}
                            </div>
                            <div className="text-xl font-bold tracking-wide flex items-center gap-2">
                              {manufacturer.manufacturer}
                              {manufacturer.position === 1 && (
                                <span title="Champion" className="text-xl">🏆</span>
                              )}
                            </div>
                          </div>

                          <div className="flex-1 w-full flex items-center gap-4">
                            <div className="flex-1 h-3 rounded-full overflow-hidden relative" style={{ backgroundColor: `${color}33` }}>
                              <div
                                className="absolute left-0 top-0 bottom-0 rounded-full origin-left animate-grow-x"
                                style={{ backgroundColor: color, width, animationDelay: `${0.2 + index * 0.05}s` }}
                              />
                            </div>
                            <div className="text-2xl font-bold w-16 text-right tabular-nums">
                              {manufacturer.points}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>
          </section>
        </AuthGate>

        {/* 2026 Entry List Section */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <Calendar className="w-6 h-6 text-primary" />
            <h2 className="text-2xl font-bold tracking-wide">
              2026 Hypercar Grid
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {Object.entries(carsByManufacturer).map(([manufacturer, cars], mIndex) => (
              <div
                key={`${manufacturer}-${mIndex}`}
                className="space-y-4 animate-fade-in"
                style={{ animationDelay: `${mIndex * 0.05}s` }}
              >
                <div className="flex items-center gap-2 pb-2 border-b border-border/50">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: manufacturerColors[manufacturer] || '#666' }}
                  />
                  <h3 className="text-xl font-bold">{manufacturer}</h3>
                </div>

                <div className="space-y-3">
                  {cars.map((car, cIndex) => (
                    <Card key={`${car.id}-${cIndex}`} className="glass-card hover:border-primary/50 transition-colors">
                      <CardContent className="p-4 flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0 shadow-lg relative overflow-hidden"
                          style={{ backgroundColor: `${car.color}22`, border: `1px solid ${car.color}55` }}
                        >
                          <div
                            className="absolute inset-0 opacity-20"
                            style={{ backgroundColor: car.color }}
                          />
                          <span className="font-racing text-lg font-bold relative z-10 text-foreground">
                            {car.carNumber}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm leading-tight line-clamp-2">{car.name}</p>
                          <p className="text-xs text-muted-foreground mt-0.5">{car.manufacturer}</p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-muted-foreground">{car.class}</span>
                            <CountryFlag flag={car.countryFlag} size="sm" />
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};

export default Manufacturers;
