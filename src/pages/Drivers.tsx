import SEOHead from "@/components/SEOHead";
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Trophy, Flag, Medal, ChevronRight, Search, X } from 'lucide-react';
import Header from '@/components/Header';
import { Badge } from '@/components/ui/badge';
import { drivers2024, drivers2026, getDriversByClass } from '@/data/wecData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useDriverProfile } from '@/hooks/useDriverProfile';
import { getFlagEmoji } from '@/lib/flagUtils';
import { resolveCanonicalDriverHref, resolveCanonicalDriverSlug } from '@/lib/driverLookup';


const Drivers = () => {
  const [searchParams] = useSearchParams();
  const [searchQuery, setSearchQuery] = useState(searchParams.get('q') ?? '');
  const getClassBadge = (carClass: string) => {
    switch (carClass) {
      case 'HYPERCAR': return 'bg-primary/20 text-primary border-primary/30';
      case 'LMP2': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'LMGT3': return 'bg-green-500/20 text-green-400 border-green-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };



  const DriverCard = ({ driver, index }: { driver: typeof drivers2024[0]; index: number }) => {
    const { data: profile } = useDriverProfile(driver.name);
    const canonicalHref = resolveCanonicalDriverHref(driver.id);

    const cardBody = (
      <div className={`group glass-card p-5 flex flex-col gap-4 transition-all duration-300 h-full ${canonicalHref ? 'hover:border-primary/50' : ''}`}>
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center text-2xl font-racing">
                {profile?.nationality_code ? getFlagEmoji(profile.nationality_code) : driver.countryFlag}
              </div>
              <div>
                <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors line-clamp-1">
                  {driver.name}
                </h3>
                <p className="text-sm text-muted-foreground line-clamp-1">{driver.team}</p>
                {profile && (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {profile.total_wec_starts} WEC starts
                  </p>
                )}
              </div>
            </div>
            <Badge variant="outline" className={`${getClassBadge(driver.class)} text-xs shrink-0 ml-2`}>
              {driver.class}
            </Badge>
          </div>

          <div className="grid grid-cols-3 gap-3 text-center mt-auto">
            <div className="glass-card p-2 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-wec-gold mb-1">
                <Trophy className="w-3 h-3" />
              </div>
              <p className="text-lg font-racing font-bold">{driver.championships ?? '—'}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Titles</p>
            </div>
            <div className="glass-card p-2 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-secondary mb-1">
                <Flag className="w-3 h-3" />
              </div>
              <p className="text-lg font-racing font-bold">{driver.leMansWins ?? '—'}</p>
              <p className="text-[10px] text-muted-foreground uppercase">Le Mans</p>
            </div>
            <div className="glass-card p-2 rounded-lg">
              <div className="flex items-center justify-center gap-1 text-primary mb-1">
                <Medal className="w-3 h-3" />
              </div>
              <p className="text-lg font-racing font-bold">{driver.wecWins ?? '—'}</p>
              <p className="text-[10px] text-muted-foreground uppercase">WEC Wins</p>
            </div>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <div className="flex items-center gap-2">
              <span className="text-sm font-racing text-primary">{driver.carNumber}</span>
              <span className="text-xs text-muted-foreground">|</span>
              <span className="text-sm text-muted-foreground">{driver.nationality}</span>
            </div>
            {canonicalHref && (
              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all" />
            )}
          </div>
      </div>
    );

    return (
      <div
        className="animate-fade-in"
        style={{ animationDelay: `${index * 0.05}s` }}
      >
        {canonicalHref ? <Link to={canonicalHref}>{cardBody}</Link> : cardBody}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">

            <SEOHead
        title="WEC Drivers 2026 | WEC Pitwall"
        description="All 2026 FIA WEC Hypercar and LMGT3 drivers — career stats, team info, championship points and race history."
        url="/drivers"
      />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 relative z-10">
        <div
          className="mb-8 flex flex-col md:flex-row md:items-end justify-between gap-4 animate-fade-in"
        >
          <div>
            <h1 className="text-3xl md:text-4xl font-bold mb-2">
              <span className="text-gradient">Drivers</span>
            </h1>
            <p className="text-muted-foreground">FIA World Endurance Championship drivers</p>
          </div>
        </div>

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search drivers, teams, car numbers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 bg-muted/30 border border-border rounded-lg text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <Tabs defaultValue="HYPERCAR" className="w-full">
          <TabsList className="grid w-full max-w-md grid-cols-3 mb-8">
            <TabsTrigger value="HYPERCAR" className="">Hypercar</TabsTrigger>
            <TabsTrigger value="LMP2" className="">LMP2</TabsTrigger>
            <TabsTrigger value="LMGT3" className="">LMGT3</TabsTrigger>
          </TabsList>

          {(['HYPERCAR', 'LMP2', 'LMGT3'] as const).map((carClass) => {
            const normalize = (str: string) => str
              .normalize('NFD')
              .replace(/[̀-ͯ]/g, '')
              .toLowerCase();

            // drivers2026 carries current-season entries for both classes; deduplicate by
            // normalized name so returning drivers appear once with their 2026 team.
            const mergedDrivers = carClass === 'HYPERCAR'
              ? [...drivers2026.filter(d => d.class === 'HYPERCAR'), ...getDriversByClass('HYPERCAR')]
              : carClass === 'LMGT3'
                ? [...drivers2026.filter(d => d.class === 'LMGT3'), ...getDriversByClass('LMGT3')]
                : getDriversByClass(carClass);
            const seenDrivers = new Set<string>();
            const seenSlugs = new Set<string>();
            const allClassDrivers = mergedDrivers.filter((d) => {
              const nameKey = normalize(d.name.trim());
              const slugKey = resolveCanonicalDriverSlug(d.id) ?? d.id;
              if (seenDrivers.has(nameKey) || seenSlugs.has(slugKey)) return false;
              seenDrivers.add(nameKey);
              seenSlugs.add(slugKey);
              return true;
            });

            const q = normalize(searchQuery.trim());

            const filteredDrivers = allClassDrivers.filter(d => {
              if (!q) return true;
              return normalize(d.name).includes(q) ||
                     normalize(d.team).includes(q) ||
                     normalize(d.carNumber).includes(q) ||
                     normalize(d.nationality ?? '').includes(q);
            });

            return (
              <TabsContent key={carClass} value={carClass}>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDrivers.map((driver, index) => (
                    <DriverCard key={driver.id} driver={driver} index={index} />
                  ))}
                  {filteredDrivers.length === 0 && (
                    <div className="col-span-full py-12 text-center text-muted-foreground text-sm">
                      No drivers found for "{searchQuery}"
                    </div>
                  )}
                </div>
              </TabsContent>
            );
          })}
        </Tabs>
      </main>
    </div>
  );
};

export default Drivers;
