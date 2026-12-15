import SEOHead from "@/components/SEOHead";
import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, MapPin, Clock, Trophy, ChevronRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import Header from '@/components/Header';
import { computeAllRaceStatuses } from '@/utils/raceStatus';
import { RaceBadge } from '@/components/RaceBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { races2024, races2025, races2026 } from '@/data/wecData';
import { JsonLd } from "@/components/seo/JsonLd";
import { AuthGate } from "@/components/AuthGate";
import { useActiveSeasonId, useRaces, useSeasonByYear } from '@/hooks/useWecData';
import { RaceCardSkeleton } from '@/components/PageSkeleton';

/**
 * Displays season schedules with computed race statuses, combining the active
 * season's database races (or static fallback) with historical calendars.
 */
const Schedule = () => {
  const { seasonId, loading: seasonLoading } = useActiveSeasonId();
  const { data: dbRaces2026, loading: racesLoading, error: racesError } = useRaces(seasonId);
  // 2027 is not the active season yet, so it is fetched by year rather than by
  // the active-season id.
  const { seasonId: season2027Id, loading: season2027Loading, error: season2027Error } = useSeasonByYear(2027);
  const { data: dbRaces2027, loading: races2027Loading, error: races2027Error } = useRaces(season2027Id);
  const isRacesLoading = seasonLoading || racesLoading;

  const mappedRaces2026 = useMemo(() => {
    const list = dbRaces2026 && dbRaces2026.length > 0 ? dbRaces2026 : races2026;
    return list.slice().sort((a, b) => {
      if (a.round === null) return 1;
      if (b.round === null) return -1;
      return (a.round ?? 0) - (b.round ?? 0);
    });
  }, [dbRaces2026]);

  // A test event has no round number, so it is pinned above round 1 instead of
  // sorting to the end or rendering as "Postponed".
  const mappedRaces2027 = useMemo(() => {
    return [...(dbRaces2027 ?? [])]
      .sort((a, b) => {
        if (a.round === null && b.round !== null) return -1;
        if (b.round === null && a.round !== null) return 1;
        return (a.round ?? 0) - (b.round ?? 0);
      });
  }, [dbRaces2027]);

  // Rounds only: a test event must never appear in a rounds denominator.
  const rounds2027 = mappedRaces2027.filter(r => r.round != null && r.status !== 'test').length;

  const allRaces = useMemo(() => [...mappedRaces2026, ...races2025, ...races2024], [mappedRaces2026]);
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const raceStatuses = useMemo(() => {
    const statusInput = (r: { id: string; date: string; duration_hours?: number | null; status?: string; start_time_utc?: string | null }) => ({
      id: r.id,
      scheduled_date: r.date,
      duration_hours: r.duration_hours ?? 6,
      status: r.status || 'scheduled',
      start_time_utc: r.start_time_utc ?? undefined,
    });
    const numbered2027 = mappedRaces2027.filter(r => r.round != null && r.status !== 'test');
    // The 2027 import did not seed start times. The database fills 11:00 UTC
    // by default, so that value cannot drive a LIVE badge for these races.
    const status2027 = numbered2027.map(r => ({
      ...statusInput(r),
      start_time_utc: r.start_time_utc === '11:00:00' ? undefined : r.start_time_utc ?? undefined,
      end_date: r.endDate,
    }));
    return new Map([
      ...computeAllRaceStatuses(allRaces.map(statusInput), now),
      ...computeAllRaceStatuses(status2027, now, { requireKnownStartForLive: true }),
    ]);
  }, [allRaces, mappedRaces2027, now]);

  const formatDate = (dateString: string, endDate?: string) => {
    const parseDate = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
    const start = parseDate(dateString);
    const options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' };
    
    if (endDate) {
      const end = parseDate(endDate);
      return `${start.toLocaleDateString('en-US', options)} - ${end.toLocaleDateString('en-US', options)}, ${start.getFullYear()}`;
    }
    return `${start.toLocaleDateString('en-US', { ...options, year: 'numeric' })}`;
  };



  /**
   * A race with no round number is either the pre-season Prologue (a group test
   * that is not part of the championship) or a postponed round. Only a test
   * event reads as the Prologue; anything else without a round is still TBC.
   */
  const roundLabel = (race: Record<string, unknown>) => {
    if (race.round !== null && race.round !== undefined) return `Round ${race.round}`;
    return race.status === 'test' ? 'Prologue: not a round' : 'Postponed — TBC';
  };

  /**
   * Renders a race summary, linking only to IDs RaceProfile can resolve, using its list index to stagger animation and
   * dimming and striking through the name when the race is cancelled.
   */
  const RaceCard = ({ race, index, linked = true }: { race: Record<string, unknown>; index: number; linked?: boolean }) => {
    const isCancelled = race.status === "cancelled" || raceStatuses.get(race.id as string) === "cancelled";
    const card = (
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.05 }}
        className={`glass-card p-4 md:p-5 transition-all duration-300 ${linked ? "hover:border-primary/50 group cursor-pointer tap-highlight" : ""} ${isCancelled ? "opacity-60 grayscale-[30%]" : ""}`}
      >
        <div className="flex flex-col md:flex-row md:items-center gap-3 md:gap-4">
          {/* Round & Flag */}
          <div className="flex items-center gap-3 md:w-32">
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-muted/50 flex items-center justify-center shrink-0">
              <span className="text-2xl">{(race.flag as string) ?? '🏁'}</span>
            </div>
            <div className="md:hidden flex-1 min-w-0">
              <p className="text-xs text-muted-foreground uppercase tracking-wider">
                {roundLabel(race)}
              </p>
              <p className={`text-base font-bold truncate ${isCancelled ? "line-through text-muted-foreground" : ""}`}>{race.name}</p>
            </div>
            <div className="md:hidden">
              {raceStatuses.has(race.id as string) && <RaceBadge status={raceStatuses.get(race.id as string)!} />}
            </div>
          </div>

          {/* Race Info */}
          <div className="flex-1 min-w-0">
            <div className="hidden md:block">
              <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">
                {roundLabel(race)}
              </p>
              <h3 className={`text-xl font-bold transition-colors truncate ${isCancelled ? "line-through text-muted-foreground" : "text-foreground group-hover:text-primary"}`}>
                {race.name}
              </h3>
            </div>
            
            <div className="flex flex-wrap gap-3 md:gap-4 mt-1 md:mt-2 text-sm text-muted-foreground">
              <div className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">{race.circuit}</span>
              </div>
              <div className="flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 shrink-0" />
                <span>{formatDate(race.date, race.endDate)}{race.status === 'test' ? ' (dates unconfirmed)' : ''}</span>
              </div>
              {race.duration && (
                <div className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{race.duration}</span>
                </div>
              )}
            </div>
          </div>

          {/* Status & Winner */}
          <div className="hidden md:flex flex-col items-end gap-2">
            {raceStatuses.has(race.id as string) && <RaceBadge status={raceStatuses.get(race.id as string)!} />}
            
            {race.winner && (
              <div className="flex items-center gap-2 text-sm">
                <Trophy className="w-4 h-4 text-wec-gold" />
                <span className="text-wec-gold font-medium">{race.winner}</span>
              </div>
            )}
          </div>

          {/* Mobile Winner */}
          {race.winner && (
            <div className="md:hidden flex items-center gap-2 text-sm pt-1">
              <Trophy className="w-3.5 h-3.5 text-wec-gold" />
              <span className="text-wec-gold font-medium text-sm">{race.winner}</span>
            </div>
          )}

          {/* Chevron indicator */}
          {linked && <ChevronRight className="hidden md:block w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />}
        </div>
      </motion.div>
    );
    return linked ? <Link to={`/race/${race.id}`}>{card}</Link> : card;
  };

  return (
    <div className="min-h-screen bg-background">



      <JsonLd data={{
        "@context": "https://schema.org",
        "@type": "SportsEvent",
        "name": "24 Hours of Le Mans 2026",
        "startDate": "2026-06-13",
        "endDate": "2026-06-14",
        "location": {
          "@type": "Place",
          "name": "Circuit de la Sarthe",
          "address": {
            "@type": "PostalAddress",
            "addressLocality": "Le Mans",
            "addressCountry": "FR"
          }
        },
        "sport": "Endurance Racing",
        "organizer": {
          "@type": "Organization",
          "name": "Automobile Club de l'Ouest",
          "url": "https://www.24h-lemans.com"
        },
        "url": "https://wec-pitwall.vercel.app/schedule",
        "eventStatus": "https://schema.org/EventScheduled",
        "eventAttendanceMode": "https://schema.org/OfflineEventAttendanceMode"
      }} />

      <SEOHead
        title="2026 WEC Race Schedule | WEC Pitwall"
        description="Full 2026 FIA World Endurance Championship calendar. Dates, circuits and results for all 8 rounds including the 24 Hours of Le Mans."
        url="/schedule"
      />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-6 md:py-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-6 md:mb-8"
        >
          <h1 className="text-xl md:text-2xl lg:text-3xl 3xl:text-4xl font-bold mb-1 md:mb-2">
            <span className="text-gradient">Race Calendar</span>
          </h1>
          <p className="text-sm md:text-base text-muted-foreground">FIA World Endurance Championship</p>
        </motion.div>

        <Tabs defaultValue="2027" className="w-full">
          <TabsList className="grid w-full max-w-xs md:max-w-md grid-cols-4 mb-6 md:mb-8">
            <TabsTrigger value="2027" className="text-sm md:text-base min-h-[44px] md:min-h-0">2027</TabsTrigger>
            <TabsTrigger value="2026" className="text-sm md:text-base min-h-[44px] md:min-h-0">2026</TabsTrigger>
            <TabsTrigger value="2025" className="text-sm md:text-base min-h-[44px] md:min-h-0">2025</TabsTrigger>
            <TabsTrigger value="2024" className="text-sm md:text-base min-h-[44px] md:min-h-0">2024</TabsTrigger>
          </TabsList>

          <TabsContent value="2027">
            {season2027Loading || races2027Loading ? (
              <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
                {[...Array(6)].map((_, i) => (
                  <RaceCardSkeleton key={i} />
                ))}
              </div>
            ) : season2027Error || races2027Error || mappedRaces2027.length === 0 ? (
              <div className="glass-card p-8 text-center text-muted-foreground border-dashed border-2 border-border/50">
                {season2027Error || races2027Error ? 'Could not load 2027 races.' : 'No 2027 races available at this time.'}
              </div>
            ) : (
              <>
                <p className="text-sm text-muted-foreground mb-4">
                  {rounds2027} championship rounds. The Prologue is a group test and does not count.
                </p>
                <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
                  {mappedRaces2027.map((race, index) => (
                    <RaceCard key={race.id} race={race as unknown as Record<string, unknown>} index={index} linked={false} />
                  ))}
                </div>
              </>
            )}
          </TabsContent>

          <TabsContent value="2026">
            {isRacesLoading ? (
              <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
                {[...Array(6)].map((_, i) => (
                  <RaceCardSkeleton key={i} />
                ))}
              </div>
            ) : racesError || mappedRaces2026.length === 0 ? (
              <div className="glass-card p-8 text-center text-muted-foreground border-dashed border-2 border-border/50">
                {racesError ? `Error loading races: ${racesError}` : 'No 2026 races available at this time.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
                {mappedRaces2026.map((race, index) => (
                  <RaceCard key={race.id} race={race as unknown as Record<string, unknown>} index={index} linked={races2026.some(staticRace => staticRace.id === race.id)} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="2025">
            <AuthGate featureName="Historical Data">
            <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
              {races2025.map((race, index) => (
                <RaceCard key={race.id} race={race} index={index} />
              ))}
            </div>
          </AuthGate>
          </TabsContent>

          <TabsContent value="2024">
            <AuthGate featureName="Historical Data">
            <div className="grid grid-cols-1 3xl:grid-cols-2 4xl:grid-cols-3 gap-3 md:gap-4">
              {races2024.map((race, index) => (
                <RaceCard key={race.id} race={race} index={index} />
              ))}
            </div>
          </AuthGate>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Schedule;
