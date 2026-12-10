import SEOHead from "@/components/SEOHead";
import { SEO_METADATA } from "@/lib/seoMetadata";
import { useState, useMemo, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Users, User, Factory, Info, Crown, Medal, Award, Calendar } from 'lucide-react';
import Header from '@/components/Header';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { drivers2024, drivers2025, teams2024, races2024, teams2025, races2025, races2026, hypercars2026, lmgt3Teams2026, standings2025, standings2024 } from '@/data/wecData';
import { Link } from 'react-router-dom';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { AuthGate } from '@/components/AuthGate';
import { useHypercarDriversStandings, useHypercarManufacturersStandings, useLmgt3DriversStandings, useLmgt3TeamsStandings } from '@/hooks/useWecData';
import { CHAMPIONSHIPS, SEASON_STATUS, CLASS_BADGES, POINTS_INFO, EMPTY_STATES } from '@/lib/constants';
import { SeasonYear } from '@/contexts/SeasonContext';

type SeasonStatus = 'completed' | 'in-progress' | 'upcoming';

const SEASON_DATA: Record<SeasonYear, { drivers: typeof drivers2024; teams: typeof teams2024; races: typeof races2024; status: SeasonStatus }> = {
  2024: { drivers: drivers2024, teams: teams2024, races: races2024, status: 'completed' },
  2025: { drivers: drivers2025, teams: teams2025, races: races2025, status: 'completed' },
  2026: { drivers: [], teams: [...hypercars2026, ...lmgt3Teams2026], races: races2026, status: 'in-progress' },
};


// Empty state component
const StandingsEmptyState = ({ message }: { message: string }) => (
  <div className="glass-card p-8 text-center border-dashed border-2 border-border/50">
    <Info className="w-8 h-8 text-muted-foreground mx-auto mb-3 opacity-50" />
    <p className="text-muted-foreground">{message}</p>
  </div>
);

const SEASON_2026_ID = 'a1b2c3d4-0001-0001-0001-000000000001';
const IN_PROGRESS_EMPTY_MESSAGE = 'Season in progress — standings will update after each round.';

interface DriverStandingItem {
  id: string;
  displayName: string;
  team: string;
  carNumber: string;
  countryFlag: string;
  points: number;
}

interface EntryStandingItem {
  id: string;
  name: string;
  carNumber: string;
  manufacturer: string;
  chassis?: string;
  color: string;
  points: number;
}

interface ManufacturerStandingItem {
  name: string;
  color: string;
  countryFlag: string;
  entries: number;
  points: number;
}

type HistoricStandingRecord = Record<string, unknown>;

const SeasonStatusBadge = ({ status }: { status: SeasonStatus }) => {
  switch (status) {
    case 'completed':
      return (
        <Badge variant="outline" className="bg-green-500/10 text-green-400 border-green-500/30">
          {SEASON_STATUS.COMPLETED}
        </Badge>
      );
    case 'in-progress':
      return (
        <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30 animate-pulse">
          {SEASON_STATUS.IN_PROGRESS}
        </Badge>
      );
    default:
      return (
        <Badge variant="outline" className="bg-muted text-muted-foreground">
          {SEASON_STATUS.UPCOMING}
        </Badge>
      );
  }
};

const getMedalIcon = (position: number) => {
  switch (position) {
    case 1: return <Crown className="w-5 h-5 text-wec-gold" />;
    case 2: return <Medal className="w-5 h-5 text-wec-silver" />;
    case 3: return <Award className="w-5 h-5 text-wec-bronze" />;
    default: return null;
  }
};

const getMedalColor = (position: number) => {
  switch (position) {
    case 1: return 'text-wec-gold font-bold';
    case 2: return 'text-wec-silver font-semibold';
    case 3: return 'text-wec-bronze font-semibold';
    default: return 'text-muted-foreground';
  }
};

const computeManufacturersStandings = (teams: typeof teams2024) => {
  const hypercarTeams = teams.filter(t => t.class === 'HYPERCAR');
  const manufacturerPoints: Record<string, { points: number; color: string; country: string; countryFlag: string; wins: number; entries: number }> = {};

  hypercarTeams.forEach(team => {
    if (!manufacturerPoints[team.manufacturer]) {
      manufacturerPoints[team.manufacturer] = {
        points: 0,
        color: team.color,
        country: team.country,
        countryFlag: team.countryFlag,
        wins: team.wecWins || 0,
        entries: 0
      };
    }
    manufacturerPoints[team.manufacturer].points += team.points;
    manufacturerPoints[team.manufacturer].entries += 1;
  });

  return Object.entries(manufacturerPoints)
    .map(([name, data]) => ({ name, ...data }))
    .sort((a, b) => b.points - a.points);
};

const computeDriversStandings = (drivers: typeof drivers2024, carClass: 'HYPERCAR' | 'LMP2' | 'LMGT3') => {
  const driverGroups: Record<string, typeof drivers> = {};

  drivers.filter(d => d.class === carClass).forEach(driver => {
    const key = `${driver.teamId}-${driver.points}`;
    if (!driverGroups[key]) {
      driverGroups[key] = [];
    }
    driverGroups[key].push(driver);
  });

  return Object.values(driverGroups)
    .map(crew => ({
      ...crew[0],
      crewNames: crew.map(d => d.name),
      displayName: crew.map(d => d.lastName || d.name.split(' ').pop()).join(' / ')
    }))
    .sort((a, b) => b.points - a.points);
};

const DriverRow = ({ driver, position }: { driver: DriverStandingItem; position: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: position * 0.03 }}
  >
    <Link
      to={`/drivers/${driver.id}`}
      className="flex items-center gap-3 p-3 3xl:p-5 3xl:text-lg rounded-lg bg-card/50 hover:bg-card/80 border border-border/50 transition-all group tap-highlight"
    >
      <div className="flex items-center gap-2 w-12">
        {getMedalIcon(position) || (
          <span className={`font-racing text-lg 3xl:text-2xl w-6 text-center ${getMedalColor(position)}`}>
            {position}
          </span>
        )}
      </div>

      <div className="w-8 h-8 rounded-full bg-muted/50 flex items-center justify-center text-sm">
        {driver.countryFlag}
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-medium text-foreground text-sm truncate group-hover:text-primary transition-colors">
          {driver.displayName}
        </p>
        <p className="text-xs text-muted-foreground truncate">{driver.team} {driver.carNumber}</p>
      </div>

      <div className="text-right">
        <span className="font-racing text-lg 3xl:text-2xl font-bold text-foreground">{driver.points}</span>
        <span className="text-xs text-muted-foreground ml-1">pts</span>
      </div>
    </Link>
  </motion.div>
);

const EntryRow = ({ team, position }: { team: EntryStandingItem; position: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: position * 0.03 }}
  >
    <Link
      to={`/teams/${team.id}`}
      className="flex items-center gap-3 p-3 3xl:p-5 3xl:text-lg rounded-lg bg-card/50 hover:bg-card/80 border border-border/50 transition-all group tap-highlight"
    >
      <div className="flex items-center gap-2 w-12">
        {getMedalIcon(position) || (
          <span className={`font-racing text-lg 3xl:text-2xl w-6 text-center ${getMedalColor(position)}`}>
            {position}
          </span>
        )}
      </div>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <div
              className="w-8 h-8 rounded-md flex items-center justify-center border-2"
              style={{
                backgroundColor: `${team.color}20`,
                borderColor: team.color
              }}
            >
              <div
                className="w-3 h-3 rounded-full"
                style={{ backgroundColor: team.color }}
              />
            </div>
          </TooltipTrigger>
          <TooltipContent>
            <p>{team.manufacturer}</p>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-racing text-sm font-bold text-primary">{team.carNumber}</span>
          <p className="font-medium text-foreground text-sm truncate group-hover:text-primary transition-colors">
            {team.name}
          </p>
        </div>
        <p className="text-xs text-muted-foreground truncate">{team.manufacturer} • {team.chassis || team.manufacturer}</p>
      </div>

      <div className="text-right">
        <span className="font-racing text-lg 3xl:text-2xl font-bold text-foreground">{team.points}</span>
        <span className="text-xs text-muted-foreground ml-1">pts</span>
      </div>
    </Link>
  </motion.div>
);

const ManufacturerRow = ({ manufacturer, position }: { manufacturer: ManufacturerStandingItem; position: number }) => (
  <motion.div
    initial={{ opacity: 0, x: -10 }}
    animate={{ opacity: 1, x: 0 }}
    transition={{ delay: position * 0.03 }}
    className="flex items-center gap-3 p-3 3xl:p-5 3xl:text-lg rounded-lg bg-card/50 hover:bg-card/80 border border-border/50 transition-all tap-highlight"
  >
    <div className="flex items-center gap-2 w-12">
      {getMedalIcon(position) || (
        <span className={`font-racing text-lg 3xl:text-2xl w-6 text-center ${getMedalColor(position)}`}>
          {position}
        </span>
      )}
    </div>

    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center border-2"
      style={{
        backgroundColor: `${manufacturer.color}20`,
        borderColor: manufacturer.color
      }}
    >
      <span className="text-lg">{manufacturer.countryFlag}</span>
    </div>

    <div className="flex-1 min-w-0">
      <p className="font-medium text-foreground text-sm">{manufacturer.name}</p>
      <p className="text-xs text-muted-foreground">{manufacturer.entries} entries</p>
    </div>

    <div className="text-right">
      <span className="font-racing text-lg 3xl:text-2xl font-bold text-foreground">{manufacturer.points}</span>
      <span className="text-xs text-muted-foreground ml-1">pts</span>
    </div>
  </motion.div>
);

const HistoricStandingRow = ({ item, labelKey }: { item: HistoricStandingRecord; labelKey: string }) => (
  <div className="flex justify-between items-center p-3 rounded-lg bg-muted/20 border border-border/50">
    <div className="flex items-center gap-3">
      <span className="font-bold text-muted-foreground w-4">{String(item.position)}</span>
      <span className="font-medium text-sm">{String(item[labelKey])}</span>
    </div>
    <span className="font-racing text-lg">{String(item.points)} pts</span>
  </div>
);

const StandingsGrid = ({
  isHistoric,
  historicItems,
  historicLabelKey,
  liveNodes,
  emptyMessage,
}: {
  isHistoric: boolean;
  historicItems?: HistoricStandingRecord[];
  historicLabelKey: string;
  liveNodes: React.ReactNode[];
  emptyMessage: string;
}) => {
  const hasData = isHistoric ? Boolean(historicItems?.length) : liveNodes.length > 0;
  if (!hasData) {
    return <StandingsEmptyState message={emptyMessage} />;
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-2">
      {isHistoric
        ? historicItems!.map((item, index) => (
            <HistoricStandingRow key={`${index}`} item={item} labelKey={historicLabelKey} />
          ))
        : liveNodes}
    </div>
  );
};

const HypercarStandingsSection = ({
  isHistoric,
  historicHypercars,
  hypercarDrivers,
  hypercarEntries,
  manufacturersStandings,
}: {
  isHistoric: boolean;
  historicHypercars?: typeof standings2025.hypercars;
  hypercarDrivers: DriverStandingItem[];
  hypercarEntries: EntryStandingItem[];
  manufacturersStandings: ManufacturerStandingItem[];
}) => {
  const emptyMessage = isHistoric ? EMPTY_STATES.NO_STANDINGS : IN_PROGRESS_EMPTY_MESSAGE;

  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-wec-gold" />
        <h2 className="text-2xl font-bold">Hypercar</h2>
        <Badge className="bg-primary/20 text-primary border-primary/30">
          {CLASS_BADGES.HYPERCAR}
        </Badge>
      </div>

      <Tabs defaultValue="drivers" className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-3 mb-6">
          <TabsTrigger value="drivers" className="gap-2 text-xs font-bold min-h-[44px] md:min-h-0">
            <User className="w-3 h-3" />
            Drivers
          </TabsTrigger>
          <TabsTrigger value="entries" className="gap-2 text-xs font-bold">
            <Users className="w-3 h-3" />
            Entries
          </TabsTrigger>
          <TabsTrigger value="manufacturers" className="gap-2 text-xs font-bold">
            <Factory className="w-3 h-3" />
            Manufacturers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drivers">
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {CHAMPIONSHIPS.HYPERCAR_DRIVERS} • {POINTS_INFO.DRIVERS_SHARED}
              </span>
            </div>
            <StandingsGrid
              isHistoric={isHistoric}
              historicItems={historicHypercars?.drivers as HistoricStandingRecord[] | undefined}
              historicLabelKey="drivers"
              emptyMessage={emptyMessage}
              liveNodes={hypercarDrivers.map((driver, index) => (
                <DriverRow key={`${driver.id}-${index}`} driver={driver} position={index + 1} />
              ))}
            />
          </div>
        </TabsContent>

        <TabsContent value="entries">
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {CHAMPIONSHIPS.HYPERCAR_TEAMS} • {POINTS_INFO.ENTRIES_INDEPENDENT}
              </span>
            </div>
            <StandingsGrid
              isHistoric={isHistoric}
              historicItems={historicHypercars?.teams as HistoricStandingRecord[] | undefined}
              historicLabelKey="team"
              emptyMessage={emptyMessage}
              liveNodes={hypercarEntries.map((team, index) => (
                <EntryRow key={`${team.id}-${index}`} team={team} position={index + 1} />
              ))}
            />
          </div>
        </TabsContent>

        <TabsContent value="manufacturers">
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {CHAMPIONSHIPS.HYPERCAR_MANUFACTURERS} • {POINTS_INFO.MANUFACTURERS_COMBINED}
              </span>
            </div>
            <StandingsGrid
              isHistoric={isHistoric}
              historicItems={historicHypercars?.manufacturers as HistoricStandingRecord[] | undefined}
              historicLabelKey="manufacturer"
              emptyMessage={emptyMessage}
              liveNodes={manufacturersStandings.map((manufacturer, index) => (
                <ManufacturerRow key={`${manufacturer.name}-${index}`} manufacturer={manufacturer} position={index + 1} />
              ))}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const Lmgt3StandingsSection = ({
  isHistoric,
  historicLmgt3,
  lmgt3Drivers,
  lmgt3Teams,
}: {
  isHistoric: boolean;
  historicLmgt3?: typeof standings2025.lmgt3;
  lmgt3Drivers: DriverStandingItem[];
  lmgt3Teams: EntryStandingItem[];
}) => {
  const emptyMessage = isHistoric ? EMPTY_STATES.NO_STANDINGS : IN_PROGRESS_EMPTY_MESSAGE;

  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-green-400" />
        <h2 className="text-2xl font-bold">LMGT3</h2>
        <Badge className="bg-green-500/20 text-green-400 border-green-500/30">
          {CLASS_BADGES.LMGT3}
        </Badge>
      </div>

      <Tabs defaultValue="drivers" className="w-full">
        <TabsList className="grid w-full max-w-xs grid-cols-2 mb-6">
          <TabsTrigger value="drivers" className="gap-2 text-xs font-bold min-h-[44px] md:min-h-0">
            <User className="w-3 h-3" />
            Drivers
          </TabsTrigger>
          <TabsTrigger value="teams" className="gap-2 text-xs font-bold min-h-[44px] md:min-h-0">
            <Users className="w-3 h-3" />
            Teams
          </TabsTrigger>
        </TabsList>

        <TabsContent value="drivers">
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {CHAMPIONSHIPS.LMGT3_DRIVERS}
              </span>
            </div>
            <StandingsGrid
              isHistoric={isHistoric}
              historicItems={historicLmgt3?.drivers as HistoricStandingRecord[] | undefined}
              historicLabelKey="drivers"
              emptyMessage={emptyMessage}
              liveNodes={lmgt3Drivers.map((driver, index) => (
                <DriverRow key={`${driver.id}-${index}`} driver={driver} position={index + 1} />
              ))}
            />
          </div>
        </TabsContent>

        <TabsContent value="teams">
          <div className="glass-card p-4 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <Info className="w-4 h-4 text-muted-foreground" />
              <span className="text-xs text-muted-foreground">
                {CHAMPIONSHIPS.LMGT3_TEAMS}
              </span>
            </div>
            <StandingsGrid
              isHistoric={isHistoric}
              historicItems={historicLmgt3?.teams as HistoricStandingRecord[] | undefined}
              historicLabelKey="team"
              emptyMessage={emptyMessage}
              liveNodes={lmgt3Teams.map((team, index) => (
                <EntryRow key={`${team.id}-${index}`} team={team} position={index + 1} />
              ))}
            />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

const Lmp2StandingsSection = ({
  isHistoric,
  historicLmp2,
  lmp2Drivers,
  lmp2Teams,
}: {
  isHistoric: boolean;
  historicLmp2?: typeof standings2025.lmp2;
  lmp2Drivers: DriverStandingItem[];
  lmp2Teams: EntryStandingItem[];
}) => {
  const hasLmp2Drivers = isHistoric ? Boolean(historicLmp2?.drivers?.length) : lmp2Drivers.length > 0;
  const hasLmp2Teams = isHistoric ? Boolean(historicLmp2?.teams?.length) : lmp2Teams.length > 0;

  return (
    <div className="mb-10">
      <div className="flex items-center gap-3 mb-6">
        <Trophy className="w-6 h-6 text-blue-400" />
        <h2 className="text-2xl font-bold">LMP2</h2>
        <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30">
          {CLASS_BADGES.LMP2}
        </Badge>
      </div>

      <div className="glass-card p-4 md:p-6">
        <div className="flex items-center gap-2 mb-4">
          <Info className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs text-muted-foreground">
            {POINTS_INFO.LMP2_NOTE}
          </span>
        </div>

        {hasLmp2Teams || hasLmp2Drivers ? (
          <Tabs defaultValue="teams" className="w-full">
            <TabsList className="grid w-full max-w-xs grid-cols-2 mb-4">
              <TabsTrigger value="teams" className="gap-2 text-xs font-bold min-h-[44px] md:min-h-0">
                <Users className="w-3 h-3" />
                Teams
              </TabsTrigger>
              <TabsTrigger value="drivers" className="gap-2 text-xs font-bold min-h-[44px] md:min-h-0">
                <User className="w-3 h-3" />
                Drivers
              </TabsTrigger>
            </TabsList>

            <TabsContent value="teams">
              <StandingsGrid
                isHistoric={isHistoric}
                historicItems={historicLmp2?.teams as HistoricStandingRecord[] | undefined}
                historicLabelKey="team"
                emptyMessage={EMPTY_STATES.NO_STANDINGS}
                liveNodes={lmp2Teams.map((team, index) => (
                  <EntryRow key={`${team.id}-${index}`} team={team} position={index + 1} />
                ))}
              />
            </TabsContent>

            <TabsContent value="drivers">
              <StandingsGrid
                isHistoric={isHistoric}
                historicItems={historicLmp2?.drivers as HistoricStandingRecord[] | undefined}
                historicLabelKey="drivers"
                emptyMessage={EMPTY_STATES.NO_STANDINGS}
                liveNodes={lmp2Drivers.map((driver, index) => (
                  <DriverRow key={`${driver.id}-${index}`} driver={driver} position={index + 1} />
                ))}
              />
            </TabsContent>
          </Tabs>
        ) : (
          <StandingsEmptyState message={EMPTY_STATES.NO_STANDINGS} />
        )}
      </div>
    </div>
  );
};

const HISTORIC_STANDINGS: Partial<Record<SeasonYear, typeof standings2025>> = {
  2025: standings2025,
  2024: standings2024,
};

const Standings = () => {
  const [selectedSeason, setSelectedSeason] = useState<SeasonYear>(2026);

  const { drivers, teams, races, status } = SEASON_DATA[selectedSeason];

  // Use DB hooks for 2026
  const is2026 = selectedSeason === 2026;
  const seasonQueryId = is2026 ? SEASON_2026_ID : null;
  const { data: dbHypercarDrivers } = useHypercarDriversStandings(seasonQueryId);
  const { data: dbHypercarMfg } = useHypercarManufacturersStandings(seasonQueryId);
  const { data: dbLmgt3Drivers } = useLmgt3DriversStandings(seasonQueryId);
  const { data: dbLmgt3Teams } = useLmgt3TeamsStandings(seasonQueryId);

  const completedRounds = races.filter(r => r.status === 'completed').length;
  const totalRounds = races.length;

  const getManufacturersStandings = useCallback(
    () => computeManufacturersStandings(teams),
    [teams]
  );

  const getHypercarEntries = useCallback(
    () => teams.filter(t => t.class === 'HYPERCAR').sort((a, b) => b.points - a.points),
    [teams]
  );

  const getDriversStandings = useCallback(
    (carClass: 'HYPERCAR' | 'LMP2' | 'LMGT3') => computeDriversStandings(drivers, carClass),
    [drivers]
  );

  const hypercarDrivers = useMemo(() => {
    if (is2026) {
      return (dbHypercarDrivers || []).map(d => ({
        id: d.car_number,
        name: d.team_name,
        displayName: d.team_name,
        points: d.total_points,
        position: d.position,
        teamId: d.car_number,
        team: d.team_name,
        carNumber: d.car_number,
        countryFlag: '🏁'
      }));
    }
    return getDriversStandings('HYPERCAR');
  }, [is2026, dbHypercarDrivers, getDriversStandings]);

  const manufacturersStandings = useMemo(() => {
    if (is2026) {
      return (dbHypercarMfg || []).map(m => ({
        name: m.manufacturer,
        points: m.total_points,
        position: m.position,
        color: '#E8002D',
        country: '',
        countryFlag: '🏁',
        wins: 0,
        entries: 0
      }));
    }
    return getManufacturersStandings();
  }, [is2026, dbHypercarMfg, getManufacturersStandings]);

  const hypercarEntries = useMemo(() => {
    if (is2026) {
      return (dbHypercarDrivers || [])
        .map(d => ({
          id: d.car_number,
          name: d.team_name,
          carNumber: d.car_number,
          manufacturer: d.manufacturer,
          points: d.total_points,
          position: d.position,
          color: '#E8002D',
          class: 'HYPERCAR' as const,
        }))
        .sort((a, b) => b.points - a.points);
    }
    return getHypercarEntries();
  }, [is2026, dbHypercarDrivers, getHypercarEntries]);

  const lmgt3Drivers = useMemo(() => {
    if (is2026) {
      return (dbLmgt3Drivers || []).map(d => ({
        id: d.car_number,
        name: d.team_name,
        displayName: d.team_name,
        points: d.total_points,
        position: d.position,
        teamId: d.car_number,
        team: d.team_name,
        carNumber: d.car_number,
        countryFlag: '🏁'
      }));
    }
    return getDriversStandings('LMGT3');
  }, [is2026, dbLmgt3Drivers, getDriversStandings]);

  const lmgt3Teams = useMemo(() => {
    if (is2026) {
      return (dbLmgt3Teams || []).map(t => ({
        id: t.car_number,
        name: t.team_name,
        carNumber: t.car_number,
        manufacturer: '',
        points: t.total_points,
        position: t.position,
        color: '#E8002D',
        class: 'LMGT3' as const
      }));
    }
    return teams.filter(t => t.class === 'LMGT3').sort((a, b) => b.points - a.points);
  }, [teams, is2026, dbLmgt3Teams]);

  const lmp2Drivers = useMemo(() => getDriversStandings('LMP2'), [getDriversStandings]);
  const lmp2Teams = useMemo(
    () => teams.filter(t => t.class === 'LMP2').sort((a, b) => b.points - a.points),
    [teams]
  );

  const isHistoric = selectedSeason < 2026;
  const historicData = HISTORIC_STANDINGS[selectedSeason] ?? null;

  const content = (
    <div className="space-y-10">
      <HypercarStandingsSection
        isHistoric={isHistoric}
        historicHypercars={historicData?.hypercars}
        hypercarDrivers={hypercarDrivers}
        hypercarEntries={hypercarEntries}
        manufacturersStandings={manufacturersStandings}
      />
      <Lmgt3StandingsSection
        isHistoric={isHistoric}
        historicLmgt3={historicData?.lmgt3}
        lmgt3Drivers={lmgt3Drivers}
        lmgt3Teams={lmgt3Teams}
      />
      {!is2026 && (
        <Lmp2StandingsSection
          isHistoric={isHistoric}
          historicLmp2={historicData?.lmp2}
          lmp2Drivers={lmp2Drivers}
          lmp2Teams={lmp2Teams}
        />
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">


      <SEOHead routeKey="/standings" />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 px-4 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-4">
            <h1 className="text-xl md:text-2xl lg:text-3xl 3xl:text-4xl font-bold">
              <span className="text-gradient">{SEO_METADATA['/standings'].h1}</span>
            </h1>
            
            {/* Season Selector */}
            <Select 
              value={selectedSeason.toString()} 
              onValueChange={(val) => setSelectedSeason(parseInt(val) as SeasonYear)}
            >
              <SelectTrigger className="w-[140px] bg-card border-border min-h-[44px] md:min-h-0">
                <Calendar className="w-4 h-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="2026">2026</SelectItem>
                <SelectItem value="2025">2025</SelectItem>
                <SelectItem value="2024">2024</SelectItem>
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex flex-wrap items-center gap-3 text-muted-foreground">
            <span>{selectedSeason} FIA World Endurance Championship</span>
            <Badge variant="outline" className="bg-primary/10 text-primary border-primary/30">
              {completedRounds}/{totalRounds} Rounds
            </Badge>
            <SeasonStatusBadge status={status} />
          </div>
        </motion.div>

        {isHistoric ? (
          <AuthGate featureName="Historical Data">
            {content}
          </AuthGate>
        ) : content}
        {/* Legend */}
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
          className="glass-card p-4"
        >
          <div className="flex items-center gap-2 mb-3">
            <Info className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-medium text-foreground">Legend</span>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
            <div className="flex items-center gap-2">
              <Crown className="w-4 h-4 text-wec-gold" />
              <span>1st Place</span>
            </div>
            <div className="flex items-center gap-2">
              <Medal className="w-4 h-4 text-wec-silver" />
              <span>2nd Place</span>
            </div>
            <div className="flex items-center gap-2">
              <Award className="w-4 h-4 text-wec-bronze" />
              <span>3rd Place</span>
            </div>
          </div>
        </motion.div>
      </main>
    </div>
  );
};

// FONT-AUDIT: this page uses default sans font — verified to match home page
export default Standings;
