import { Link, useParams } from 'react-router-dom';
import CountryFlag from '@/components/CountryFlag';
import NotFound from './NotFound';
import { useEffect, useState } from 'react';
import { toDate } from 'date-fns-tz';
import { MapPin, Calendar, Clock, Trophy, Flag, Route, Timer, History } from 'lucide-react';
import Header from '@/components/Header';
import SEOHead, { BASE_URL } from '@/components/SEOHead';
import { JsonLd } from '@/components/seo/JsonLd';
import BackButton from '@/components/BackButton';
import { Badge } from '@/components/ui/badge';
import { RaceBadge } from '@/components/RaceBadge';
import { computeAllRaceStatuses } from '@/utils/raceStatus';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { races2024, races2025, races2026, raceResults, hypercars2026, lmgt3Teams2026, teams2024, teams2025 } from '@/data/wecData';
import { CIRCUIT_TIMEZONES, useTimezone } from '@/hooks/useTimezone';
import { useRaceResults } from '@/hooks/useWecData';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { parseMarginToSeconds } from '@/lib/raceUtils';
import { resolveTeamHrefByCarNumber, resolveTeamHrefByLabel } from '@/lib/teamLookup';

interface CircuitFacts {
  lapLength: string;
  corners: number;
  description: string;
  opened: number;
  designer?: string;
  lapRecords?: {
    hypercar?: { time: string; driver: string; year: number };
    lmp2?: { time: string; driver: string; year: number };
    gt3?: { time: string; driver: string; year: number };
  };
  notableWinners?: string[];
  elevation?: string;
  longestStraight?: string;
}

const allRaces = [...races2026, ...races2025, ...races2024];

// A race id is either a static id ('2026-2') or a Supabase uuid. Anything else is a malformed
// link: say so straight away instead of sending it to Postgres to be rejected.
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isRaceUuid = (value?: string) => UUID_PATTERN.test(value ?? '');

type StaticRaceStatus = 'upcoming' | 'live' | 'completed' | 'postponed';

// The DB status column is free text and already carries values the static type has no case for,
// so map it explicitly. 2027 will arrive as a scheduled season, and a scheduled race is upcoming.
const mapRaceStatus = (status?: string | null): StaticRaceStatus => {
  switch ((status ?? '').trim().toLowerCase()) {
    case 'completed':
    case 'finished':
      return 'completed';
    case 'live':
    case 'in_progress':
    case 'running':
      return 'live';
    case 'postponed':
    case 'cancelled':
    case 'canceled':
      return 'postponed';
    case 'upcoming':
    case 'scheduled':
    default:
      return 'upcoming';
  }
};
const racesForStatus = allRaces.map(race => {
  const session = race.sessions?.find(session => session.type === 'Race');
  const start = session && toDate(`${session.date}T${session.startTime}`, {
    timeZone: CIRCUIT_TIMEZONES[race.circuit] ?? 'UTC',
  });
  // The status helper combines the date and time as UTC.
  const startUtc = start && Number.isFinite(start.getTime()) ? start.toISOString() : undefined;

  return {
    id: race.id,
    scheduled_date: startUtc?.slice(0, 10) ?? race.date,
    start_time_utc: startUtc?.slice(11, 19),
    duration_hours: race.duration_hours || 6,
    status: race.status || 'scheduled',
  };
});

const RaceProfile = () => {
  const { id } = useParams();
  const { convertTime } = useTimezone();
  
  // Race links arrive two ways: the static ids ('2026-2') from Schedule, Timeline and the
  // calendar, and Supabase uuids from the DB-backed widgets (last race, countdown).
  //
  // A uuid is resolved against the race's own season, never the active one. The active season is
  // 2026, so scoping the lookup by it would strand every 2024 and 2025 race the moment those rows
  // exist. The twin also has to be the same circuit, not merely the same season and round number:
  // a round number alone is what once turned Monza into Bahrain.
  const staticRace = allRaces.find(r => r.id === id);
  const {
    data: dbRace,
    isLoading: dbRaceLoading,
    error: dbRaceError,
    refetch: refetchDbRace,
  } = useQuery({
    queryKey: ['race-by-id', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('races')
        .select('*, seasons(year)')
        .eq('id', id as string)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as {
        id: string;
        name: string;
        circuit?: string | null;
        country_code?: string | null;
        scheduled_date?: string | null;
        duration_hours?: number | null;
        status?: string | null;
        round_number?: number | null;
        track_length_km?: number | null;
        flag?: string;
        seasons?: { year?: number } | null;
      } | null;
    },
    enabled: !staticRace && isRaceUuid(id),
    staleTime: 1000 * 60 * 10,
  });
  const dbSeasonYear = (() => {
    const year = dbRace?.seasons?.year;
    if (typeof year === 'number') return year;
    const parsed = Number(String(dbRace?.scheduled_date ?? '').slice(0, 4));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
  })();
  const normalizeCircuit = (value?: string | null) =>
    (value ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const sameCircuit = (a?: string | null, b?: string | null) => {
    const left = normalizeCircuit(a);
    return left.length > 0 && left === normalizeCircuit(b);
  };
  const seasonStatics = allRaces.filter(r => r.season === dbSeasonYear);
  const staticTwin = dbRace
    ? (seasonStatics.find(
        r => r.date === dbRace.scheduled_date && sameCircuit(r.circuit, dbRace.circuit),
      ) ??
       seasonStatics.find(
         r => r.round === dbRace.round_number && sameCircuit(r.circuit, dbRace.circuit),
       ))
    : undefined;
  const dbOnlyRace = dbRace && !staticTwin
    ? ({
        id: dbRace.id,
        name: dbRace.name,
        circuit: dbRace.circuit ?? '',
        country: dbRace.country_code ?? '',
        date: dbRace.scheduled_date ?? '',
        duration: dbRace.duration_hours ? `${dbRace.duration_hours} Hours` : '',
        duration_hours: dbRace.duration_hours ?? undefined,
        status: mapRaceStatus(dbRace.status),
        season: dbSeasonYear ?? undefined,
        round: dbRace.round_number ?? null,
        flag: dbRace.flag ?? '🏁',
        trackLength: dbRace.track_length_km ? `${dbRace.track_length_km} km` : undefined,
      } as unknown as (typeof allRaces)[number])
    : undefined;
  const race = staticRace ?? staticTwin ?? dbOnlyRace;
  const raceResult = raceResults.find(r => r.raceId === race?.id);

  // A DB-only race has no entry in the static raceResults table, so its classified field comes
  // straight from race_results. Without this the page prints a Race Results header with nothing
  // under it, which reads as a race nobody finished.
  const {
    data: dbResults,
    loading: dbResultsLoading,
    error: dbResultsError,
    refetch: refetchResults,
  } = useRaceResults(dbRace?.id ?? null);
  // WEC classifies per class, so a combined list has to say which class a position belongs to.
  const classifiedResults = [...dbResults].sort(
    (a, b) =>
      a.category.localeCompare(b.category) ||
      (a.finish_position ?? 999) - (b.finish_position ?? 999),
  );
  // The winner is the classified Hypercar that finished first, and nobody when there is none: a
  // retirement must never read as a win.
  const dbWinner = classifiedResults.find(
    row => row.category === 'Hypercar' && row.classified && row.finish_position === 1,
  );

  const [raceStatuses, setRaceStatuses] = useState(() => computeAllRaceStatuses(racesForStatus));

  useEffect(() => {
    if (!race) return;

    const timer = window.setInterval(() => {
      setRaceStatuses(computeAllRaceStatuses(racesForStatus));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [race]);

  if (!race) {
    // A malformed link never reaches the database.
    if (!staticRace && !isRaceUuid(id)) {
      return <NotFound />;
    }
    // A uuid link is still resolving, so wait rather than 404.
    if (!staticRace && dbRaceLoading) {
      return (
        <div className="min-h-screen bg-background flex items-center justify-center">
          <div className="h-8 w-40 rounded bg-muted animate-pulse" />
        </div>
      );
    }
    // A failed lookup is not the same as a race that does not exist. Say which one happened.
    if (!staticRace && dbRaceError) {
      return (
        <div className="min-h-screen bg-background">
          <Header />
          <div className="container mx-auto px-4 py-16 max-w-md text-center">
            <h1 className="text-2xl font-bold mb-2">Could not load this race</h1>
            <p className="text-sm text-muted-foreground mb-6">
              The race data did not come back. This is a problem on our side, not a missing page.
            </p>
            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => refetchDbRace()}
                className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
              >
                Try again
              </button>
              <BackButton to="/schedule" label="Back to Schedule" />
            </div>
          </div>
        </div>
      );
    }
    return <NotFound />;
  }

  const raceStatus = raceStatuses.get(race.id);

  const formatDate = (dateString: string, endDate?: string) => {
    const start = new Date(dateString);
    const options: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' };
    
    if (endDate) {
      const end = new Date(endDate);
      return `${start.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })} - ${end.toLocaleDateString('en-US', options)}`;
    }
    return start.toLocaleDateString('en-US', options);
  };


  // Circuit data with comprehensive facts
  const circuitDetails: Record<string, CircuitFacts> = {
    'qatar': { 
      lapLength: '5.380 km', 
      corners: 16, 
      description: 'Lusail International Circuit is a motorsport venue in Lusail, Qatar. Originally built for MotoGP, it was upgraded for Formula 1 and WEC racing with extensive lighting for night races.',
      opened: 2004,
      designer: 'Tilke GmbH',
      elevation: '12m change',
      longestStraight: '1.068 km',
      lapRecords: {
        hypercar: { time: '1:46.783', driver: 'Kamui Kobayashi', year: 2024 },
        lmp2: { time: '1:51.234', driver: 'Louis Delétraz', year: 2024 },
      },
      notableWinners: ['Toyota GR010 (2024)', 'Porsche 963 (2025)']
    },
    'imola': { 
      lapLength: '4.909 km', 
      corners: 19, 
      description: 'Autodromo Enzo e Dino Ferrari is a historic Italian circuit named after Ferrari founder Enzo Ferrari and his son Dino. Known for its challenging, old-school layout with elevation changes.',
      opened: 1953,
      designer: 'Various (modified over decades)',
      elevation: '42m change',
      longestStraight: '0.550 km',
      lapRecords: {
        hypercar: { time: '1:30.140', driver: 'Antonio Fuoco', year: 2024 },
        lmp2: { time: '1:35.876', driver: 'Norman Nato', year: 2024 },
        gt3: { time: '1:42.561', driver: 'Marco Sørensen', year: 2024 },
      },
      notableWinners: ['Ferrari 499P (2024)', 'Toyota GR010 (2025)']
    },
    'spa': { 
      lapLength: '7.004 km', 
      corners: 19, 
      description: 'Circuit de Spa-Francorchamps is one of the most celebrated tracks in motorsport, featuring the iconic Eau Rouge/Raidillon sequence. Located in the Ardennes forest, it often experiences multiple weather conditions during a single race.',
      opened: 1921,
      designer: 'Jules de Thier & Henri Langlois Van Ophem',
      elevation: '104m change',
      longestStraight: '1.933 km (Kemmel)',
      lapRecords: {
        hypercar: { time: '2:01.540', driver: 'Kévin Estre', year: 2024 },
        lmp2: { time: '2:09.234', driver: 'Phil Hanson', year: 2024 },
        gt3: { time: '2:18.123', driver: 'Klaus Bachler', year: 2024 },
      },
      notableWinners: ['Porsche 963 (2024, 2025)', 'Toyota TS050 (2019)', 'Audi R18 (2012)']
    },
    'le-mans': { 
      lapLength: '13.626 km', 
      corners: 38, 
      description: 'Circuit de la Sarthe is the legendary venue of the 24 Hours of Le Mans, the world\'s oldest active sports car endurance race. The circuit combines permanent sections with public roads closed for the event.',
      opened: 1923,
      designer: 'ACO (evolved over 100 years)',
      elevation: '30m change',
      longestStraight: '6.0 km (Mulsanne)',
      lapRecords: {
        hypercar: { time: '3:26.9', driver: 'Ferrari AF Corse #50', year: 2024 }, // Note: Kobayashi holds all-time circuit record (3:14.791) set in LMP1 era
        lmp2: { time: '3:30.567', driver: 'Louis Delétraz', year: 2024 },
        gt3: { time: '3:54.234', driver: 'Davide Rigon', year: 2024 },
      },
      notableWinners: ['Ferrari 499P (2023, 2024)', 'Toyota GR010 (2021, 2022, 2025)', 'Porsche 919 (2015-17)']
    },
    'sao-paulo': { 
      lapLength: '4.309 km', 
      corners: 15, 
      description: 'Autódromo José Carlos Pace (Interlagos) is a challenging circuit with significant elevation changes and passionate local fans. Known for unpredictable weather and dramatic racing.',
      opened: 1940,
      designer: 'Alfredo Guará',
      elevation: '40m change',
      longestStraight: '0.700 km',
      lapRecords: {
        hypercar: { time: '1:25.789', driver: 'Sébastien Buemi', year: 2024 },
        lmp2: { time: '1:31.234', driver: 'Norman Nato', year: 2024 },
        gt3: { time: '1:38.567', driver: 'Marco Sørensen', year: 2024 },
      },
      notableWinners: ['Toyota GR010 (2024)', 'Porsche 963 (2025)']
    },
    'cota': { 
      lapLength: '5.513 km', 
      corners: 20, 
      description: 'Circuit of the Americas features a mix of high-speed straights and technical sections inspired by classic circuits. The iconic Turn 1 hill provides spectacular racing action.',
      opened: 2012,
      designer: 'Tilke GmbH',
      elevation: '41m change',
      longestStraight: '1.0 km',
      lapRecords: {
        hypercar: { time: '1:48.123', driver: 'Antonio Giovinazzi', year: 2024 },
        lmp2: { time: '1:54.567', driver: 'Phil Hanson', year: 2024 },
        gt3: { time: '2:02.345', driver: 'Laurin Heinrich', year: 2024 },
      },
      notableWinners: ['Porsche 963 (2024)', 'Ferrari 499P (2025)']
    },
    'fuji': { 
      lapLength: '4.563 km', 
      corners: 16, 
      description: 'Fuji Speedway sits at the base of Mount Fuji, offering stunning views and challenging racing conditions. The 1.475km start/finish straight is one of the longest in motorsport.',
      opened: 1966,
      designer: 'Various (modernized by Tilke in 2005)',
      elevation: '35m change',
      longestStraight: '1.475 km',
      lapRecords: {
        hypercar: { time: '1:28.234', driver: 'Ryo Hirakawa', year: 2024 },
        lmp2: { time: '1:34.567', driver: 'Louis Delétraz', year: 2024 },
        gt3: { time: '1:41.234', driver: 'Klaus Bachler', year: 2024 },
      },
      notableWinners: ['Toyota GR010 (2024, 2025)', 'Porsche 919 (2017)']
    },
    'bahrain': { 
      lapLength: '5.412 km', 
      corners: 15, 
      description: 'Bahrain International Circuit hosts the season finale under dramatic floodlights in the desert. The abrasive surface and high temperatures create unique challenges for teams.',
      opened: 2004,
      designer: 'Tilke GmbH',
      elevation: '12m change',
      longestStraight: '0.700 km',
      lapRecords: {
        hypercar: { time: '1:46.567', driver: 'Kévin Estre', year: 2024 },
        lmp2: { time: '1:52.234', driver: 'Norman Nato', year: 2024 },
        gt3: { time: '1:59.123', driver: 'Marco Sørensen', year: 2024 },
      },
      notableWinners: ['Toyota GR010 (2024)', 'Porsche 963 (2025)']
    },
    'portimao': { 
      lapLength: '4.653 km', 
      corners: 15, 
      description: 'Algarve International Circuit is known for its dramatic elevation changes and blind corners. The rollercoaster layout provides unique challenges for drivers.',
      opened: 2008,
      designer: 'Ricardo Pina',
      elevation: '61m change',
      longestStraight: '0.969 km',
      lapRecords: {
        hypercar: { time: '1:32.456', driver: 'Brendon Hartley', year: 2024 },
      },
      notableWinners: ['Alpine A480 (2022)', 'Toyota GR010 (2023)']
    },
    'monza': { 
      lapLength: '5.793 km', 
      corners: 11, 
      description: 'Autodromo Nazionale Monza is the Temple of Speed, featuring long straights and historic chicanes. The circuit has hosted racing since 1922.',
      opened: 1922,
      designer: 'Alfredo Rosselli',
      elevation: '11m change',
      longestStraight: '1.1 km',
      lapRecords: {
        hypercar: { time: '1:36.789', driver: 'Antonio Fuoco', year: 2024 },
        gt3: { time: '1:48.567', driver: 'Davide Rigon', year: 2024 },
      },
      notableWinners: ['Ferrari 499P', 'Porsche 963']
    },
  };

  const getCircuitKey = (raceId: string, circuitName?: string | null) => {
    const haystack = `${raceId} ${circuitName ?? ''}`.toLowerCase();
    if (haystack.includes('qatar') || haystack.includes('lusail')) return 'qatar';
    if (haystack.includes('imola') || haystack.includes('enzo e dino')) return 'imola';
    if (haystack.includes('spa') || haystack.includes('francorchamps')) return 'spa';
    if (haystack.includes('le-mans') || haystack.includes('lemans') || haystack.includes('le mans') || haystack.includes('sarthe')) return 'le-mans';
    if (haystack.includes('sao-paulo') || haystack.includes('sao paulo') || haystack.includes('são paulo') || haystack.includes('interlagos')) return 'sao-paulo';
    if (haystack.includes('cota') || haystack.includes('austin') || haystack.includes('americas')) return 'cota';
    if (haystack.includes('fuji')) return 'fuji';
    if (haystack.includes('barcelona') || haystack.includes('catalunya')) return 'barcelona';
    if (haystack.includes('silverstone')) return 'silverstone';
    if (haystack.includes('bahrain') || haystack.includes('sakhir')) return 'bahrain';
    if (haystack.includes('portimao') || haystack.includes('algarve')) return 'portimao';
    if (haystack.includes('monza')) return 'monza';
    return null;
  };

  const getUtcOffset = (circuitKey: string | null) => {
    switch (circuitKey) {
      case 'qatar': return 'UTC+3';
      case 'imola': return 'UTC+2 (CEST)';
      case 'spa': return 'UTC+2 (CEST)';
      case 'le-mans': return 'UTC+2 (CEST)';
      case 'sao-paulo': return 'UTC-3';
      case 'cota': return 'UTC-5 (CDT)';
      case 'fuji': return 'UTC+9';
      case 'barcelona': return 'UTC+2 (CEST)';
      case 'silverstone': return 'UTC+1 (BST)';
      case 'bahrain': return 'UTC+3';
      case 'portimao': return 'UTC+1 (WEST)';
      case 'monza': return 'UTC+2 (CEST)';
      default: return '';
    }
  };

  const circuitKey = getCircuitKey(race.id, race.circuit);
  const circuit = circuitKey ? circuitDetails[circuitKey] : null;
  const utcOffset = getUtcOffset(circuitKey);
  const circuitHref = circuitKey && circuitKey !== 'portimao' ? `/circuit/${circuitKey}` : null;
  const teamPool =
    race.season === 2025
      ? teams2025
      : race.season === 2024
        ? teams2024
        : [...hypercars2026, ...lmgt3Teams2026];
  const winnerTeamHref = race.winningTeam
    ? resolveTeamHrefByLabel(race.winningTeam, teamPool)
    : dbWinner
      ? resolveTeamHrefByCarNumber(dbWinner.car_number, teamPool, dbWinner.team_name)
      : '/standings';

  const effectiveStatus = raceStatus || race.status || 'scheduled';
  const schemaEventStatus =
    effectiveStatus === 'completed' || effectiveStatus === 'done'
      ? 'https://schema.org/EventCompleted'
      : effectiveStatus === 'postponed'
        ? 'https://schema.org/EventPostponed'
        : effectiveStatus === 'cancelled'
          ? 'https://schema.org/EventCancelled'
          : 'https://schema.org/EventScheduled';
  const isLeMans = (race.name ?? '').toLowerCase().includes('le mans');
  const sportsEventJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: race.season && !String(race.name).includes(String(race.season))
      ? `${race.name} ${race.season}`
      : race.name,
    ...(race.date ? { startDate: race.date } : {}),
    ...(race.endDate || race.date ? { endDate: race.endDate || race.date } : {}),
    location: {
      '@type': 'Place',
      name: race.circuit,
      ...(circuitHref ? { url: `${BASE_URL}${circuitHref}` } : {}),
      ...(race.country ? { address: { '@type': 'PostalAddress', addressCountry: race.country } } : {}),
    },
    sport: 'Endurance Racing',
    organizer: isLeMans
      ? {
          '@type': 'Organization',
          name: "Automobile Club de l'Ouest",
          url: 'https://www.24h-lemans.com',
        }
      : {
          '@type': 'Organization',
          name: 'FIA World Endurance Championship',
          url: 'https://www.fiawec.com',
        },
    url: `${BASE_URL}/race/${race.id}`,
    eventStatus: schemaEventStatus,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <SEOHead
        title={`${race.name} (${race.season}) — WEC Pitwall`}
        description={`${race.name} at ${race.circuit}: race results, classification and session times from the ${race.season} FIA WEC season.`}
        url={`/race/${race.id}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Schedule', url: '/schedule' },
          { name: `${race.name} (${race.season})`, url: `/race/${race.id}` },
        ]}
      />
      <JsonLd data={sportsEventJsonLd} />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-6 md:py-8 relative z-10">
        {/* Back Button */}
        <div
          className="mb-6 animate-fade-in-left"
        >
          <BackButton to="/schedule" label="Back to Schedule" />
        </div>

        {/* Race Header */}
        <div
          className="glass-card p-6 md:p-8 mb-6 animate-fade-in"
        >
          <div className="flex flex-col md:flex-row md:items-start gap-6">
            <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl bg-muted/50 flex items-center justify-center text-5xl md:text-6xl shrink-0">
              <CountryFlag flag={race.flag} size="lg" />
            </div>
            
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-3 mb-2">
                {race.round != null && (
                  <Badge variant="outline" className="text-xs">Round {race.round}</Badge>
                )}
                {race.season && (
                  <Badge variant="outline" className="text-xs">{race.season} Season</Badge>
                )}
                {raceStatus && <RaceBadge status={raceStatus} />}
              </div>
              
              <h1 className="text-2xl md:text-4xl font-bold mb-2">
                <span className="text-gradient">{race.name}</span>
              </h1>
              
              <div className="flex flex-wrap gap-4 text-muted-foreground">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4" />
                  {circuitHref ? (
                    <Link to={circuitHref} className="hover:text-primary hover:underline transition-colors">
                      {race.circuit}
                    </Link>
                  ) : (
                    <span>{race.circuit}</span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4" />
                  <span>{formatDate(race.date, race.endDate)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  <span>{race.duration}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Circuit Info */}
          <div
            className="animate-fade-in"
            style={{ animationDelay: '0.1s' }}
          >
            <Card className="glass-card border-glass-border h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Route className="w-5 h-5 text-primary" />
                  Circuit Details
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {(race.trackLength || circuit?.lapLength) && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Lap Length</span>
                    <span className="font-medium">{race.trackLength || circuit?.lapLength}</span>
                  </div>
                )}
                {circuit && (
                  <>
                    <div className="flex justify-between items-center py-2 border-b border-glass-border">
                      <span className="text-muted-foreground">Corners</span>
                      <span className="font-medium">{circuit.corners}</span>
                    </div>
                    <div className="flex justify-between items-center py-2 border-b border-glass-border">
                      <span className="text-muted-foreground">Opened</span>
                      <span className="font-medium">{circuit.opened}</span>
                    </div>
                    {circuit.designer && (
                      <div className="flex justify-between items-center py-2 border-b border-glass-border">
                        <span className="text-muted-foreground">Designer</span>
                        <span className="font-medium text-right">{circuit.designer}</span>
                      </div>
                    )}
                    {circuit.elevation && (
                      <div className="flex justify-between items-center py-2 border-b border-glass-border">
                        <span className="text-muted-foreground">Elevation</span>
                        <span className="font-medium">{circuit.elevation}</span>
                      </div>
                    )}
                    {circuit.longestStraight && (
                      <div className="flex justify-between items-center py-2 border-b border-glass-border">
                        <span className="text-muted-foreground">Longest Straight</span>
                        <span className="font-medium">{circuit.longestStraight}</span>
                      </div>
                    )}
                    <p className="text-sm text-muted-foreground pt-2">
                      {circuit.description}
                    </p>
                  </>
                )}
                {!circuit && !race.trackLength && (
                  <p className="text-sm text-muted-foreground">Circuit details coming soon.</p>
                )}
                {circuitHref && (
                  <div className="pt-2">
                    <Link
                      to={circuitHref}
                      className="inline-flex items-center text-sm font-medium text-primary hover:underline"
                    >
                      View {race.circuit} profile →
                    </Link>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Race Results (if completed) */}
          <div
            className="animate-fade-in"
            style={{ animationDelay: '0.2s' }}
          >
            <Card className="glass-card border-glass-border h-full">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-wec-gold" />
                  {race.status === 'completed' ? 'Race Results' : 'Race Information'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {race.winner && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Winner</span>
                    <span className="font-medium text-wec-gold">{race.winner}</span>
                  </div>
                )}
                {!race.winner && dbWinner && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Winner</span>
                    {winnerTeamHref !== '/standings' ? (
                      <Link to={winnerTeamHref} className="font-medium text-wec-gold hover:underline">
                        #{dbWinner.car_number} {dbWinner.team_name}
                      </Link>
                    ) : (
                      <span className="font-medium text-wec-gold">
                        #{dbWinner.car_number} {dbWinner.team_name}
                      </span>
                    )}
                  </div>
                )}
                {race.winningTeam && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Winning Team</span>
                    {winnerTeamHref !== '/standings' ? (
                      <Link to={winnerTeamHref} className="font-medium text-primary hover:underline">
                        {race.winningTeam}
                      </Link>
                    ) : (
                      <span className="font-medium">{race.winningTeam}</span>
                    )}
                  </div>
                )}
                {raceResult?.polePosition ? (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Pole Position</span>
                    <span className="font-medium">
                      {raceResult.poleTime ? `${raceResult.polePosition} — ${raceResult.poleTime}` : raceResult.polePosition}
                    </span>
                  </div>
                ) : race.polePosition && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Pole Position</span>
                    <span className="font-medium">{race.polePosition}</span>
                  </div>
                )}
                {raceResult?.fastestLap ? (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Fastest Lap</span>
                    <span className="font-medium text-wec-gold">{raceResult.fastestLapTime || raceResult.fastestLap}</span>
                  </div>
                ) : race.fastestLap && (
                  <div className="flex justify-between items-center py-2 border-b border-glass-border">
                    <span className="text-muted-foreground">Fastest Lap</span>
                    <span className="font-medium">{race.fastestLap}</span>
                  </div>
                )}
                {race.status === 'upcoming' && !race.winner && (
                  <p className="text-sm text-muted-foreground">
                    Results will be available after the race.
                  </p>
                )}
              </CardContent>
            </Card>
            {!raceResult && classifiedResults.length > 0 && (
              <Card className="glass-card mt-4">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Flag className="w-5 h-5 text-wec-gold" />
                    Classification
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-1">
                  {classifiedResults.map(row => {
                    const rowTeamHref = resolveTeamHrefByCarNumber(row.car_number, teamPool, row.team_name);
                    return (
                      <div
                        key={row.id}
                        className="flex items-center gap-3 py-2 border-b border-glass-border last:border-0"
                      >
                        <span className="font-racing text-sm w-6 text-center text-muted-foreground">
                          {row.finish_position ?? row.status ?? '\u2014'}
                        </span>
                        <span className="font-racing text-sm w-8 text-foreground">
                          #{row.car_number}
                        </span>
                        <span className="flex-1 text-sm truncate">
                          {rowTeamHref !== '/standings' ? (
                            <Link to={rowTeamHref} className="hover:text-primary hover:underline transition-colors">
                              {row.team_name}
                            </Link>
                          ) : (
                            row.team_name
                          )}
                          <span className="ml-2 text-xs text-muted-foreground">{row.category}</span>
                        </span>
                        <span className="font-racing text-sm">
                          {row.points_drivers}
                          <span className="text-xs text-muted-foreground ml-1">pts</span>
                        </span>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {!raceResult && dbResultsError && (
              <Card className="glass-card mt-4">
                <CardContent className="space-y-3 py-6 text-center">
                  <p className="text-sm text-muted-foreground">
                    Could not load the classification for this race.
                  </p>
                  <button
                    type="button"
                    onClick={() => refetchResults()}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
                  >
                    Try again
                  </button>
                </CardContent>
              </Card>
            )}

            {!raceResult &&
              !dbResultsError &&
              !dbResultsLoading &&
              race.status === 'completed' &&
              classifiedResults.length === 0 && (
                <p className="mt-4 text-sm text-muted-foreground">
                  No classification has been published for this race yet.
                </p>
              )}
          </div>

          {/* Full Results Table */}
          {raceResult && race.status === 'completed' && (
            <div
              className="md:col-span-2 animate-fade-in"
              style={{ animationDelay: '0.4s' }}
            >
              <Card className="glass-card border-glass-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-wec-gold" />
                    Full Race Results — All Classes
                  </CardTitle>
                  {/* Pole + Fastest Lap summary */}
                  <div className="flex flex-wrap gap-4 mt-2">
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-primary" />
                      <span className="text-muted-foreground">Pole:</span>
                      <span className="font-medium">{raceResult.polePosition}</span>
                      <span className="font-racing text-primary">{raceResult.poleTime}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm">
                      <div className="w-2 h-2 rounded-full bg-wec-gold" />
                      <span className="text-muted-foreground">Fastest Lap:</span>
                      <span className="font-medium">{raceResult.fastestLap}</span>
                      <span className="font-racing text-wec-gold">{raceResult.fastestLapTime}</span>
                      <span className="text-muted-foreground text-xs">({raceResult.fastestLapDriver})</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="border-b border-glass-border text-xs text-muted-foreground uppercase tracking-wider">
                          <th className="text-left py-2 px-4 w-10">Pos</th>
                          <th className="text-left py-2 px-2 w-12">Car</th>
                          <th className="text-left py-2 px-2">Team / Drivers</th>
                          <th className="text-right py-2 px-4 hidden sm:table-cell">Laps</th>
                          <th className="text-right py-2 px-4">Gap</th>
                        </tr>
                      </thead>
                      <tbody>
                        {raceResult.results.map((result) => (
                          <tr
                            key={result.carNumber}
                            className={`border-b border-glass-border/50 transition-colors hover:bg-muted/20 ${
                              result.position === 1 ? 'bg-wec-gold/5' : ''
                            }`}
                          >
                            {/* Position */}
                            <td className="py-3 px-4">
                              <span className={`font-racing font-bold text-base ${
                                result.position === 1 ? 'text-wec-gold' :
                                result.position === 2 ? 'text-muted-foreground' :
                                result.position === 3 ? 'text-wec-bronze' :
                                'text-foreground'
                              }`}>
                                {result.status === 'Finished' ? result.position : result.status}
                              </span>
                            </td>

                            {/* Car number */}
                            <td className="py-3 px-2">
                              <span
                                className="text-xs font-bold px-2 py-1 rounded"
                                style={{ backgroundColor: `${result.color}25`, color: result.color }}
                              >
                                {result.carNumber}
                              </span>
                            </td>

                            {/* Team + Drivers */}
                            <td className="py-3 px-2">
                              <div className="flex items-center gap-2">
                                <CountryFlag flag={result.flag} />
                                <div>
                                  <p className="font-medium text-foreground text-sm leading-tight">
                                    {(() => {
                                      const rowHref = resolveTeamHrefByCarNumber(result.carNumber, teamPool, result.manufacturer);
                                      return rowHref !== '/standings' ? (
                                        <Link to={rowHref} className="hover:text-primary hover:underline transition-colors">
                                          {result.manufacturer} · {result.class}
                                        </Link>
                                      ) : (
                                        <span>{result.manufacturer} · {result.class}</span>
                                      );
                                    })()}
                                    {result.isFastestLap && (
                                      <span className="ml-2 text-wec-gold text-xs font-bold">⚡ FL</span>
                                    )}
                                  </p>
                                  <p className="text-xs text-muted-foreground leading-tight">
                                    {result.drivers.join(' · ')}
                                  </p>
                                </div>
                              </div>
                            </td>

                            {/* Laps */}
                            <td className="py-3 px-4 text-right hidden sm:table-cell">
                              <span className="text-muted-foreground">{result.laps}</span>
                            </td>

                            {/* Gap */}
                            <td className="py-3 px-4 text-right">
                              <span className={`font-racing text-sm ${
                                result.status === 'Finished' && result.gap === 'Leader'
                                  ? 'text-wec-gold font-bold'
                                  : 'text-muted-foreground'
                              }`}>
                                {result.status === 'Finished' ? result.gap : '—'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Race Pace Analysis — shown only for completed races */}
          {race.status === 'completed' && raceResult && (
            <div
              className="glass-card p-6 mt-6 md:col-span-2 animate-fade-in"
              style={{ animationDelay: '0.4s' }}
            >
              <h2 className="text-lg font-bold text-foreground mb-4">Race Pace Analysis</h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

                {/* Winning margin insight */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Winning Margin
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {raceResult.results[1]?.gap ?? 'N/A'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">P1 gap to P2</p>
                </div>

                {/* Average lap delta */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Avg Lap Delta (P1 vs P2)
                  </p>
                  {(() => {
                    const totalLaps = raceResult.results[0]?.laps || 1;
                    const marginStr = raceResult.results[1]?.gap || '';

                    const totalSeconds = parseMarginToSeconds(marginStr);
                    if (totalSeconds === null) return <p className="text-2xl font-bold text-foreground">N/A</p>;

                    const avgDelta = totalSeconds / totalLaps;
                    return (
                      <>
                        <p className="text-2xl font-bold text-primary">
                          +{avgDelta.toFixed(3)}s
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">per lap average</p>
                      </>
                    );
                  })()}
                </div>

                {/* Fastest lap */}
                <div className="bg-muted/30 rounded-lg p-4">
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Fastest Lap
                  </p>
                  <p className="text-2xl font-bold text-foreground">
                    {raceResult.fastestLapTime || '—'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {raceResult.fastestLapDriver} — {raceResult.fastestLap}
                  </p>
                </div>
              </div>

              {/* Competitiveness indicator */}
              <div className="mt-4 p-4 bg-muted/20 rounded-lg">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-2">
                  Race Verdict
                </p>
                {(() => {
                  const marginStr = raceResult.results[1]?.gap || '';
                  const seconds = parseFloat(marginStr.replace('+', '').replace('s', ''));
                  let verdict = '';
                  let color = '';
                  if (seconds < 5) { verdict = 'Photo finish — exceptional race battle'; color = 'text-green-500'; }
                  else if (seconds < 30) { verdict = 'Close race — strategy was decisive'; color = 'text-yellow-500'; }
                  else if (seconds < 60) { verdict = 'Controlled win — consistent pace advantage'; color = 'text-orange-500'; }
                  else { verdict = 'Dominant performance — significant gap to second'; color = 'text-red-500'; }
                  return <p className={`text-sm font-medium ${color}`}>{verdict}</p>;
                })()}
              </div>
            </div>
          )}

          {/* Lap Records */}
          {circuit?.lapRecords && (
            <div
              className="animate-fade-in"
              style={{ animationDelay: '0.25s' }}
            >
              <Card className="glass-card border-glass-border h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Timer className="w-5 h-5 text-secondary" />
                    Lap Records
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {circuit.lapRecords.hypercar && (
                    <div className="py-2 border-b border-glass-border">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-muted-foreground text-sm">Hypercar</span>
                        <div className="flex flex-col items-end">
                          <span className="font-racing font-bold text-primary">{circuit.lapRecords.hypercar.time}</span>
                          <span className="text-xs text-muted-foreground">
                            {circuit.lapRecords.hypercar.driver} ({circuit.lapRecords.hypercar.year})
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  {circuit.lapRecords.lmp2 && (
                    <div className="py-2 border-b border-glass-border">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-muted-foreground text-sm">LMP2</span>
                        <div className="flex flex-col items-end">
                          <span className="font-racing font-bold">{circuit.lapRecords.lmp2.time}</span>
                          <span className="text-xs text-muted-foreground">
                            {circuit.lapRecords.lmp2.driver} ({circuit.lapRecords.lmp2.year})
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                  {circuit.lapRecords.gt3 && (
                    <div className="py-2">
                      <div className="flex justify-between items-center mb-1">
                        <span className="text-muted-foreground text-sm">LMGT3</span>
                        <div className="flex flex-col items-end">
                          <span className="font-racing font-bold">{circuit.lapRecords.gt3.time}</span>
                          <span className="text-xs text-muted-foreground">
                            {circuit.lapRecords.gt3.driver} ({circuit.lapRecords.gt3.year})
                          </span>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* Notable Winners */}
          {circuit?.notableWinners && circuit.notableWinners.length > 0 && (
            <div
              className="animate-fade-in"
              style={{ animationDelay: '0.3s' }}
            >
              <Card className="glass-card border-glass-border h-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <History className="w-5 h-5 text-wec-gold" />
                    Notable Winners
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <ul className="space-y-2">
                    {circuit.notableWinners.map((winner, index) => (
                      <li key={index} className="flex items-center gap-2 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-wec-gold" />
                        <span className="text-foreground">{winner}</span>
                      </li>
                    ))}
                  </ul>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Sessions (if available) */}
          {race.sessions && race.sessions.length > 0 && (
            <div
              className="md:col-span-2 animate-fade-in"
              style={{ animationDelay: '0.35s' }}
            >
              <Card className="glass-card border-glass-border">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Flag className="w-5 h-5 text-primary" />
                    Schedule
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {utcOffset && (
                    <p className="text-xs text-muted-foreground mb-4">
                      All times are local circuit time ({utcOffset})
                    </p>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {race.sessions.map((session, index) => (
                      <div 
                        key={index}
                        className="p-4 rounded-lg bg-muted/30 border border-glass-border"
                      >
                        <p className="font-medium mb-1">{session.type}</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(session.date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                        </p>
                        <div className="flex items-center gap-2 text-sm text-muted-foreground flex-wrap">
                          <Clock className="w-4 h-4" />
                          {convertTime(session.date, session.startTime, race.circuit)} - {convertTime(session.date, session.endTime, race.circuit)}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default RaceProfile;
