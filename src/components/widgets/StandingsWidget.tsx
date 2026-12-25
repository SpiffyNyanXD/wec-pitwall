import CountryFlag from '@/components/CountryFlag';
import { AUTH_ENABLED } from '@/lib/featureFlags';
import { useState, useMemo } from 'react';
import { Trophy, Users, User, Crown, Medal, Award, Lock } from 'lucide-react';
import { useAuth } from '@/hooks/useAuth';
import { AuthModal } from '@/components/AuthModal';
import { teams2024, drivers2024, teams2025, standings2025, standings2026, hypercars2026 } from '@/data/wecData';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Link, useNavigate } from 'react-router-dom';
import { useActiveSeasonId, useHypercarDriverStandings, useHypercarDriversStandings, useRaces } from '@/hooks/useWecData';
import { Badge } from '@/components/ui/badge';
import { resolveTeamHrefByLabel } from '@/lib/teamLookup';
import { resolveCanonicalDriverHref } from '@/lib/driverLookup';

const StandingsWidget = () => {
  const [selectedSeason, setSelectedSeason] = useState<2025 | 2026>(2026);
  const { user } = useAuth();
  const [showAuthModal, setShowAuthModal] = useState(false);
  const navigate = useNavigate();

  // 2026 reads the database. The static arrays stay for the historical seasons and are
  // never used to fill a hole the database left.
  const is2026 = selectedSeason === 2026;
  const { seasonId: activeSeasonId } = useActiveSeasonId();
  const { data: dbCarStandings, loading: carStandingsLoading } = useHypercarDriversStandings(is2026 ? activeSeasonId : null);
  const { data: dbDriverStandings, loading: driverStandingsLoading } = useHypercarDriverStandings(is2026 ? activeSeasonId : null);
  const { data: dbRaces } = useRaces(is2026 ? activeSeasonId : null);
  const completedRounds = (dbRaces ?? []).filter(r => r.status === 'completed').length;
  const totalRounds = (dbRaces ?? []).length;

  const dbEntries = useMemo(
    () =>
      (dbCarStandings ?? []).map(row => ({
        id: `car-${row.car_number}`,
        name: row.team_name,
        carNumber: row.car_number,
        manufacturer: row.manufacturer,
        points: row.total_points,
        color: '',
        class: 'HYPERCAR' as const,
      })),
    [dbCarStandings]
  );

  const teams = selectedSeason === 2026 ? hypercars2026 : (selectedSeason === 2025 ? teams2025 : teams2024);
  const drivers = selectedSeason === 2026 ? standings2026.hypercars.drivers : (selectedSeason === 2025 ? standings2025.hypercars.drivers : drivers2024);

  const getMedalIcon = (position: number) => {
    switch (position) {
      case 1: return <Crown className="w-4 h-4 text-wec-gold" />;
      case 2: return <Medal className="w-4 h-4 text-wec-silver" />;
      case 3: return <Award className="w-4 h-4 text-wec-bronze" />;
      default: return null;
    }
  };

  const getMedalColor = (position: number) => {
    switch (position) {
      case 1: return 'text-wec-gold font-bold';
      case 2: return 'text-wec-silver';
      case 3: return 'text-wec-bronze';
      default: return 'text-muted-foreground';
    }
  };

  // Get drivers grouped by crew (shared points)
  const getDriversStandings = useMemo(() => {
    return () => {
      const hasClassDrivers = drivers.some((d): d is typeof drivers2024[number] => 'class' in d);
      if (!hasClassDrivers) {
        return (drivers as typeof standings2026.hypercars.drivers).map((d) => ({
          id: `${d.position}-${d.team}`,
          href: resolveTeamHrefByLabel(d.team, teams),
          displayName: d.drivers,
          countryFlag: '🏁',
          points: d.points,
        }));
      }

      const hypercarDrivers = drivers.filter((d): d is typeof drivers2024[number] => 'class' in d && d.class === 'HYPERCAR');
      const driverGroups: Record<string, typeof hypercarDrivers> = {};

      hypercarDrivers.forEach(driver => {
        const key = `${driver.teamId}-${driver.points}`;
        if (!driverGroups[key]) {
          driverGroups[key] = [];
        }
        driverGroups[key].push(driver);
      });

      return Object.values(driverGroups)
        .map(crew => ({
          ...crew[0],
          displayName: crew.map(d => d.lastName || d.name.split(' ').pop()).join(' / ')
        }))
        .sort((a, b) => b.points - a.points);
    };
  }, [drivers, teams]);

  const staticHypercarTeams = teams.filter(t => t.class === 'HYPERCAR').sort((a, b) => b.points - a.points);
  const hypercarTeams = is2026 ? dbEntries : staticHypercarTeams;
  const driversStandings = useMemo(() => getDriversStandings(), [getDriversStandings]);

  const EntryRow = ({ team, index }: { team: typeof teams[0]; index: number }) => (
    // A database entry has no team slug of its own, so it links to the full standings.
    <Link to={team.id.startsWith('car-') ? '/standings' : `/teams/${team.id.replace('-2025', '')}`}>
      <div
        className="flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors group tap-highlight animate-fade-in-left"
        style={{ animationDelay: `${index * 0.1}s` }}
      >
        <div className="flex items-center w-6">
          {getMedalIcon(index + 1) || (
            <span className={`font-racing text-sm ${getMedalColor(index + 1)}`}>
              {index + 1}
            </span>
          )}
        </div>

        <div
          className={`w-1 h-6 rounded-full ${team.color ? '' : 'bg-primary/40'}`}
          style={team.color ? { backgroundColor: team.color } : undefined}
        />

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-racing text-xs font-bold text-primary">{team.carNumber}</span>
            <p className="font-medium text-foreground text-sm truncate group-hover:text-primary transition-colors">
              {team.name}
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            {team.manufacturer}
          </p>
        </div>

        <div className="text-right">
          <span className="font-racing text-sm font-bold text-foreground">
            {team.points}
          </span>
          <span className="text-xs text-muted-foreground ml-0.5">pts</span>
        </div>
        {AUTH_ENABLED && showAuthModal && <AuthModal featureName="Driver Profiles" onClose={() => setShowAuthModal(false)} />}
      </div>
    </Link>
  );

  const DriverRow = ({ driver, index }: { driver: ReturnType<typeof getDriversStandings>[0] & { href?: string }; index: number }) => {
    const handleClick = (e: React.MouseEvent) => {
      e.preventDefault();
      if (!AUTH_ENABLED || user) {
        navigate(driver.href ?? resolveCanonicalDriverHref(driver.id) ?? '/drivers');
      } else {
        setShowAuthModal(true);
      }
    };

    return (
      <div onClick={handleClick} className="cursor-pointer relative">
        <div
          className={`flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted/50 transition-colors tap-highlight animate-fade-in-left ${AUTH_ENABLED && !user ? 'opacity-80' : ''}`}
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div className="flex items-center w-6">
            {getMedalIcon(index + 1) || (
              <span className={`font-racing text-sm ${getMedalColor(index + 1)}`}>
                {index + 1}
              </span>
            )}
          </div>
          <CountryFlag flag={driver.countryFlag} size="sm" />
          <span className="flex-1 text-foreground text-sm truncate">{driver.displayName}</span>
          <span className="font-racing text-sm font-bold">{driver.points} <span className="text-xs text-muted-foreground">pts</span></span>
        </div>
        {AUTH_ENABLED && !user && (
          <div className="absolute top-2 right-2">
            <Lock className="w-3 h-3 text-muted-foreground" />
          </div>
        )}
      </div>
    );
  };

  return (
    <div
      className="glass-card p-5 col-span-full md:col-span-1 animate-fade-in"
      style={{ animationDelay: '0.1s' }}
    >
      <Tabs defaultValue="entries" className="w-full">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-wec-gold" />
            <h3 className="text-lg font-bold">Hypercar</h3>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1">
              <button
                onClick={() => setSelectedSeason(2025)}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  selectedSeason === 2025
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
              >
                2025
              </button>
              <button
                onClick={() => setSelectedSeason(2026)}
                className={`px-2 py-1 text-xs rounded transition-colors ${
                  selectedSeason === 2026
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted/50 text-muted-foreground hover:bg-muted'
                }`}
              >
                2026
              </button>
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between mb-3">
          <Badge variant="outline" className={`text-xs ${is2026 ? 'bg-primary/20 text-primary border-primary/30' : 'bg-green-500/10 text-green-400 border-green-500/30'}`}>
            {is2026
              ? totalRounds > 0
                ? `${completedRounds}/${totalRounds} Rounds`
                : 'Rounds unavailable'
              : `${selectedSeason} Season Complete`}
          </Badge>
          <Link to="/standings" className="text-xs text-primary hover:underline">All Championships</Link>
        </div>

        <TabsList className="bg-muted/50 mb-4">
          <TabsTrigger value="entries" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <Users className="w-3 h-3 mr-1" />
            Car Entries
          </TabsTrigger>
          <TabsTrigger value="drivers" className="text-xs data-[state=active]:bg-primary data-[state=active]:text-primary-foreground">
            <User className="w-3 h-3 mr-1" />
            Drivers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="entries" className="mt-0 space-y-1">
          {hypercarTeams.slice(0, 6).map((team, index) => (
            <EntryRow key={team.id} team={team} index={index} />
          ))}
          {is2026 && carStandingsLoading && (
            <div className="space-y-2 pt-2">
              {[0, 1, 2].map(i => (
                <div key={i} className="h-10 rounded bg-muted animate-pulse" />
              ))}
            </div>
          )}
          {is2026 && !carStandingsLoading && hypercarTeams.length === 0 && (
            <p className="text-sm text-muted-foreground py-4 text-center">
              No car entries could be loaded for this season.
            </p>
          )}
        </TabsContent>

        <TabsContent value="drivers" className="mt-0 space-y-1">
          {is2026 ? (
            <>
              {(dbDriverStandings ?? []).slice(0, 6).map((row, index) => (
                <div key={row.driver_id ?? row.driver_name} className="flex items-center gap-3 p-2.5 rounded-lg">
                  <div className="flex items-center gap-1 w-10">
                    {getMedalIcon(Number(row.position) || index + 1)}
                    <span className={`font-racing text-sm ${getMedalColor(Number(row.position) || index + 1)}`}>
                      {Number(row.position) || index + 1}
                    </span>
                  </div>
                  <span className="flex-1 text-foreground text-sm truncate">{row.driver_name}</span>
                  <span className="text-xs text-muted-foreground">#{row.car_number}</span>
                  <span className="font-racing text-sm font-bold">
                    {row.total_points} <span className="text-xs text-muted-foreground">pts</span>
                  </span>
                </div>
              ))}
              {!driverStandingsLoading && (dbDriverStandings ?? []).length === 0 && (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  Driver-level standings are not available for this season yet.
                </p>
              )}
            </>
          ) : (
            driversStandings.slice(0, 6).map((driver, index) => (
              <DriverRow key={driver.id} driver={driver} index={index} />
            ))
          )}
        </TabsContent>
      </Tabs>


    </div>
  );
};

export default StandingsWidget;
