import SEOHead from "@/components/SEOHead";
import CountryFlag from '@/components/CountryFlag';
import { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Trophy, Users, MapPin, Search, X, Calendar, ExternalLink } from 'lucide-react';
import Header from '@/components/Header';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useTeamProfile } from '@/hooks/useTeamProfile';
import {
  useSeasonByYear,
  useSeasonCars,
  useHypercarDriversStandings,
  useLmgt3TeamsStandings,
} from '@/hooks/useWecData';
import { useSeason, type SeasonYear } from '@/contexts/SeasonContext';
import { teams2024, teams2025, hypercars2026, lmgt3Teams2026 } from '@/data/wecData';
import {
  get2027CarMove,
  OFFICIAL_2027_ENTRY_LIST_URL,
  SEASON_2027_DEPARTURES,
  type Car2027MoveInfo,
} from '@/data/season2027Moves';

const MANUFACTURER_COLORS: Record<string, string> = {
  Ferrari: '#DC0000',
  Toyota: '#E60012',
  Porsche: '#C4A747',
  Cadillac: '#6B9FD4',
  BMW: '#1C69D4',
  Peugeot: '#E8C840',
  Alpine: '#0039A6',
  'Aston Martin': '#005140',
  Genesis: '#FF4500',
  Mercedes: '#00D2BE',
  'Mercedes-AMG': '#00D2BE',
  Corvette: '#FFD100',
  Chevrolet: '#FFD100',
  Ford: '#003478',
  McLaren: '#FF8000',
  Lexus: '#4A5568',
  Lamborghini: '#A3E635',
};

const getClassBadge = (carClass: string) => {
  switch (carClass) {
    case 'HYPERCAR': return 'bg-wec-red/20 text-wec-red-ink border-wec-red/30';
    case 'LMP2': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'LMGT3': return 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30';
    default: return 'bg-muted text-muted-foreground';
  }
};

const formatCarNumber = (num: string) => {
  const cleaned = num.replace(/^#+/, '');
  return `#${cleaned}`;
};

const toFlagEmoji = (code: string | null) => {
  if (!code || code.length !== 2) return null;
  const codePoints = code
    .toUpperCase()
    .split('')
    .map((char) => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

interface TeamDisplayItem {
  id: string;
  profileSlug: string | null;
  carNumber: string;
  name: string;
  manufacturer: string;
  model: string | null;
  class: string;
  color: string;
  countryFlag: string | null;
  points: number | null;
  position: number | null;
  driverCount: number;
  drivers: string[];
  moveInfo?: Car2027MoveInfo;
}

const findProfileSlug = (season: SeasonYear, carNumber: string, teamName: string): string | null => {
  if (season === 2027) return null;
  const normalizedNum = carNumber.replace(/^#+/, '');
  const pool =
    season === 2026
      ? [...hypercars2026, ...lmgt3Teams2026]
      : season === 2025
        ? teams2025
        : teams2024;
  const byNumberAndName = pool.find(
    (t) =>
      t.carNumber.replace(/^#+/, '') === normalizedNum &&
      t.name.toLowerCase() === teamName.toLowerCase(),
  );
  if (byNumberAndName) return byNumberAndName.id;
  const byNumber = pool.find((t) => t.carNumber.replace(/^#+/, '') === normalizedNum);
  return byNumber?.id ?? null;
};

interface TeamCardProps {
  team: TeamDisplayItem;
  index: number;
  is2027: boolean;
}

const TeamCard = ({ team, index, is2027 }: TeamCardProps) => {
  const { data: profile } = useTeamProfile(team.name);
  const confirmedSeats = team.drivers.slice(0, 3);
  const unconfirmedCount = Math.max(0, 3 - confirmedSeats.length);

  const card = (
    <div className={`glass-card p-6 transition-all duration-300 h-full flex flex-col ${team.profileSlug ? 'hover:border-primary/50 group cursor-pointer' : ''}`}>
      <div className="flex items-start gap-4 flex-1">
        {/* Car Number */}
        <div className="flex flex-col items-center gap-2">
          <div
            className="w-16 h-16 rounded-xl flex items-center justify-center text-xl font-racing font-bold shrink-0 tabular-nums text-foreground"
            style={{ background: `${team.color}30` }}
          >
            {formatCarNumber(team.carNumber)}
          </div>
        </div>

        {/* Team Info */}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-2">
            <Badge variant="outline" className={getClassBadge(team.class)}>
              {team.class}
            </Badge>
            {team.class === 'LMP2' && (
              <Badge variant="outline" className="bg-wec-gold/10 text-wec-gold border-wec-gold/30 text-xs">
                Le Mans 24h
              </Badge>
            )}
            {team.countryFlag && <CountryFlag flag={team.countryFlag} size="md" />}
          </div>

          <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors truncate">
            {team.name}
          </h3>
          <p className="text-sm text-muted-foreground">
            {team.manufacturer}
            {is2027 && team.model ? ` · ${team.model}` : ''}
          </p>

          {!is2027 && profile && (
            <div className="mt-2 text-xs text-muted-foreground space-y-1">
              {profile.founded_year && <p>Est. {profile.founded_year}</p>}
              {profile.headquarters && (
                <p className="flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> {profile.headquarters}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {is2027 && (
        <div className="mt-4 space-y-3 border-t border-border/50 pt-4">
          <div className="space-y-1.5">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
              2027 Seats ({confirmedSeats.length}/3 Confirmed)
            </p>
            <div className="space-y-1">
              {confirmedSeats.map((driverName) => (
                <div
                  key={driverName}
                  className="text-sm font-medium text-foreground bg-muted/40 rounded-md px-2.5 py-1.5"
                >
                  {driverName}
                </div>
              ))}
              {Array.from({ length: unconfirmedCount }).map((_, idx) => (
                <div
                  key={`tbc-${idx}`}
                  className="text-sm italic text-muted-foreground border border-dashed border-border rounded-md px-2.5 py-1.5"
                >
                  Unconfirmed
                </div>
              ))}
            </div>
          </div>

          {team.moveInfo && (
            <div className="space-y-2 text-xs text-muted-foreground">
              <p className="leading-relaxed">{team.moveInfo.summary}</p>
              {team.moveInfo.unassignedDrivers && team.moveInfo.unassignedDrivers.length > 0 && (
                <p className="text-foreground/80 bg-primary/10 border border-primary/20 rounded-md px-2.5 py-1.5">
                  <span className="font-medium text-primary">Car assignment TBC:</span>{' '}
                  {team.moveInfo.unassignedDrivers.join('; ')}
                </p>
              )}
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {team.moveInfo.sources.map((src) => (
                  <a
                    key={src.url}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    {src.label}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50 text-sm">
        {is2027 ? (
          <>
            <span className="text-xs text-muted-foreground font-numeric tabular-nums">
              {confirmedSeats.length}/3 confirmed
            </span>
            <span className="text-xs text-muted-foreground font-numeric tabular-nums">
              {unconfirmedCount} unconfirmed
            </span>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1">
              <Trophy className="w-4 h-4 text-wec-gold" />
              {team.points !== null ? (
                <>
                  <span className="text-foreground font-medium tabular-nums">{team.points}</span>
                  <span className="text-muted-foreground">pts</span>
                </>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </div>
            <div className="flex items-center gap-1">
              <Users className="w-4 h-4 text-primary" />
              <span className="text-muted-foreground tabular-nums">
                {team.driverCount} {team.driverCount === 1 ? 'driver' : 'drivers'}
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );

  return (
    <div
      className="animate-fade-in"
      style={{ animationDelay: `${index * 0.05}s` }}
    >
      {team.profileSlug ? <Link to={`/teams/${team.profileSlug}`}>{card}</Link> : card}
    </div>
  );
};

const Teams = () => {
  const { currentSeason, setCurrentSeason } = useSeason();
  // 2027 is selectable here even though it is not the active season.
  const selectedSeason: SeasonYear = currentSeason;
  const [activeFilter, setActiveFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // 2027 is not the active season yet, so fetch it explicitly by year like /schedule does.
  const is2027 = selectedSeason === 2027;
  const { seasonId: season2027Id, loading: season2027Loading } = useSeasonByYear(2027);
  const { seasonId: selectedSeasonId, loading: selectedSeasonLoading } = useSeasonByYear(
    is2027 ? null : selectedSeason,
  );
  const seasonId = is2027 ? season2027Id : selectedSeasonId;
  const seasonLoading = is2027 ? season2027Loading : selectedSeasonLoading;
  const { data: seasonCars, loading: carsLoading, error: carsError } = useSeasonCars(seasonId);
  const { data: hcStandings, loading: hcLoading } = useHypercarDriversStandings(is2027 ? null : seasonId);
  const { data: lmgt3Standings, loading: lmgt3Loading } = useLmgt3TeamsStandings(is2027 ? null : seasonId);

  const isLoading = seasonLoading || carsLoading || hcLoading || lmgt3Loading;

  const teams = useMemo<TeamDisplayItem[]>(() => {
    const hcByCar = new Map(
      (hcStandings ?? []).map((row) => [row.car_number.replace(/^#+/, ''), row]),
    );
    const gtByCar = new Map(
      (lmgt3Standings ?? []).map((row) => [row.car_number.replace(/^#+/, ''), row]),
    );

    return (seasonCars ?? [])
      .map((car) => {
        const key = car.carNumber.replace(/^#+/, '');
        const standing =
          car.category === 'HYPERCAR'
            ? hcByCar.get(key)
            : car.category === 'LMGT3'
              ? gtByCar.get(key)
              : undefined;

        const manufacturer = car.manufacturer || (car.category === 'HYPERCAR' ? (hcByCar.get(key)?.manufacturer ?? '') : '');
        const color = car.color || MANUFACTURER_COLORS[manufacturer] || '#9ca3af';

        return {
          id: car.id,
          profileSlug: findProfileSlug(selectedSeason, car.carNumber, car.teamName),
          carNumber: car.carNumber,
          name: car.teamName,
          manufacturer,
          model: car.model,
          class: car.category,
          color,
          countryFlag: toFlagEmoji(car.country),
          points: standing ? Number(standing.total_points) : null,
          position: standing ? Number(standing.position) : null,
          driverCount: car.driverCount,
          drivers: car.drivers ?? [],
          moveInfo: selectedSeason === 2027 ? get2027CarMove(car.carNumber) : undefined,
        };
      })
      .sort((a, b) => {
        if (a.position !== null && b.position !== null) return a.position - b.position;
        if (a.position !== null) return -1;
        if (b.position !== null) return 1;
        if (a.points !== null && b.points !== null) return b.points - a.points;
        return a.carNumber.localeCompare(b.carNumber, undefined, { numeric: true });
      });
  }, [seasonCars, hcStandings, lmgt3Standings, selectedSeason]);

  const summary2027 = useMemo(() => {
    if (!is2027 || teams.length === 0) return null;
    const confirmed = teams.reduce((sum, t) => sum + Math.min(3, t.drivers.length), 0);
    const totalSeats = teams.length * 3;
    return {
      totalCars: teams.length,
      hypercars: teams.filter((t) => t.class === 'HYPERCAR').length,
      lmgt3: teams.filter((t) => t.class === 'LMGT3').length,
      confirmed,
      unconfirmed: totalSeats - confirmed,
      totalSeats,
    };
  }, [is2027, teams]);

  const filteredTeams = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return teams;
    return teams.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.manufacturer.toLowerCase().includes(q) ||
        formatCarNumber(t.carNumber).toLowerCase().includes(q) ||
        t.drivers.some((d) => d.toLowerCase().includes(q)),
    );
  }, [teams, searchQuery]);

  const hypercars = filteredTeams.filter((t) => t.class === 'HYPERCAR');
  const lmp2 = filteredTeams.filter((t) => t.class === 'LMP2');
  const lmgt3 = filteredTeams.filter((t) => t.class === 'LMGT3');

  const manufacturers = useMemo(() => {
    const names = Array.from(
      new Set(
        teams
          .filter((t) => t.class === 'HYPERCAR')
          .map((t) => t.manufacturer)
          .filter(Boolean),
      ),
    ).sort();
    return ['All', ...names];
  }, [teams]);

  const manufacturerFilter = activeFilter === 'All' || !manufacturers.includes(activeFilter) ? '' : activeFilter;

  const filteredHypercars = manufacturerFilter
    ? hypercars.filter((t) => t.manufacturer === manufacturerFilter)
    : hypercars;

  const handleSeasonChange = (val: string) => {
    setCurrentSeason(parseInt(val, 10) as SeasonYear);
    setActiveFilter('All');
  };

  const renderGrid = (items: TeamDisplayItem[], emptyLabel: string) => {
    if (isLoading) {
      return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="glass-card p-6 h-44 animate-pulse bg-muted/20" />
          ))}
        </div>
      );
    }

    if (carsError) {
      return (
        <div className="glass-card p-8 text-center text-muted-foreground border-dashed border-2 border-border/50">
          Unable to load {selectedSeason} teams from the database.
        </div>
      );
    }

    if (items.length === 0) {
      return (
        <div className="col-span-full py-12 text-center text-muted-foreground text-sm glass-card border-dashed border-2 border-border/50">
          {emptyLabel}
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((team, index) => (
          <TeamCard key={team.id} team={team} index={index} is2027={is2027} />
        ))}
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`WEC Teams ${selectedSeason} | WEC Pitwall`}
        description={`All ${selectedSeason} FIA WEC Hypercar and LMGT3 teams — ${is2027 ? 'upcoming season entry list and confirmed crews.' : 'entry lists, car specs, championship standings and results.'}`}
        url="/teams"
      />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 relative z-10">
        <div className="mb-8 animate-fade-in flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-4xl font-bold mb-2">
              WEC <span className="text-primary">Teams</span>
            </h1>
            <p className="text-muted-foreground">
              {is2027
                ? '2027 season teams — upcoming season entry list'
                : `${selectedSeason} season teams, final championship positions`}
            </p>
          </div>

          <Select value={selectedSeason.toString()} onValueChange={handleSeasonChange}>
            <SelectTrigger className="w-[140px] bg-card border-border min-h-[44px] md:min-h-0">
              <Calendar className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="2027">2027</SelectItem>
              <SelectItem value="2026">2026</SelectItem>
              <SelectItem value="2025">2025</SelectItem>
              <SelectItem value="2024">2024</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {is2027 && summary2027 && (
          <div className="glass-card p-5 mb-6 border-primary/30 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
                <span className="font-semibold text-foreground">
                  Official 2027 Grid: <span className="font-numeric tabular-nums">{summary2027.totalCars}</span> cars
                </span>
                <span className="text-muted-foreground font-numeric tabular-nums">
                  {summary2027.hypercars} Hypercar · {summary2027.lmgt3} LMGT3
                </span>
                <span className="text-muted-foreground font-numeric tabular-nums">
                  {summary2027.confirmed}/{summary2027.totalSeats} seats confirmed · {summary2027.unconfirmed} unconfirmed
                </span>
              </div>
              <a
                href={OFFICIAL_2027_ENTRY_LIST_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline shrink-0"
              >
                FIA WEC 2027 Entry List PDF
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <ul className="text-xs text-muted-foreground space-y-1 list-disc list-inside">
              {SEASON_2027_DEPARTURES.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search teams, manufacturers, car numbers..."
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
          <TabsList className="grid w-full max-w-lg grid-cols-3 mb-8 h-12">
            <TabsTrigger value="HYPERCAR" className="h-10 px-4">Hypercar</TabsTrigger>
            <TabsTrigger value="LMP2" className="h-10 px-4">LMP2</TabsTrigger>
            <TabsTrigger value="LMGT3" className="h-10 px-4">LMGT3</TabsTrigger>
          </TabsList>

          <TabsContent value="HYPERCAR">
            <div className="flex overflow-x-auto pb-4 mb-4 gap-2 no-scrollbar items-center">
              {manufacturers.map((mfg) => (
                <button
                  key={mfg}
                  onClick={() => setActiveFilter(mfg)}
                  className={`px-4 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
                    (activeFilter === mfg || (mfg === 'All' && !manufacturerFilter))
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground hover:bg-muted/80'
                  }`}
                >
                  {mfg}
                </button>
              ))}
            </div>

            {renderGrid(
              filteredHypercars,
              searchQuery || manufacturerFilter
                ? `No Hypercar teams found${searchQuery ? ` for "${searchQuery}"` : ''}${manufacturerFilter ? ` from ${manufacturerFilter}` : ''}.`
                : `No Hypercar entries have been published for the ${selectedSeason} season.`,
            )}
          </TabsContent>

          <TabsContent value="LMP2">
            {renderGrid(
              lmp2,
              searchQuery
                ? `No LMP2 teams found matching "${searchQuery}".`
                : `No LMP2 entries have been published for the ${selectedSeason} season.`,
            )}
          </TabsContent>

          <TabsContent value="LMGT3">
            {renderGrid(
              lmgt3,
              searchQuery
                ? `No LMGT3 teams found matching "${searchQuery}".`
                : `No LMGT3 entries have been published for the ${selectedSeason} season.`,
            )}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
};

export default Teams;
