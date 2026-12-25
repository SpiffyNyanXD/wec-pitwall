import { AUTH_ENABLED } from '@/lib/featureFlags';
import CountryFlag from '@/components/CountryFlag';
import SEOHead, { BASE_URL } from "@/components/SEOHead";
import { JsonLd } from "@/components/seo/JsonLd";
import { useParams, Link } from 'react-router-dom';

import { useTeamProfile } from '@/hooks/useTeamProfile';
import { useSeasonByYear } from '@/hooks/useWecData';
import { useQuery } from '@tanstack/react-query';

import { useState, useEffect, useMemo } from 'react';
import { Trophy, Users, MapPin, Calendar, Wrench, User, Quote, Star, Target, Heart } from 'lucide-react';
import Header from '@/components/Header';
import NotFound from './NotFound';
import BackButton from '@/components/BackButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { getTeamById, getDriverById, getTeamSeason, type Driver, type Team, getDriverByName } from '@/data/wecData';
import { resolveCanonicalDriverHref, resolveCanonicalDriverHrefByName, resolveCanonicalDriverSlug } from '@/lib/driverLookup';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';


type TeamData = Pick<Team, 'chassis' | 'engine' | 'teamPrincipal' | 'base' | 'wecDebut'
  | 'championships' | 'leMansWins' | 'wecWins' | 'poles' | 'fastestLaps'>;

interface TeamProfileRow {
  principal: string | null;
  headquarters: string | null;
  total_le_mans_wins: number | null;
  total_wec_wins: number | null;
  bio: string | null;
}

interface TeamDriverRow {
  full_name: string;
  // The drivers table stores only the name; nationality comes from the static record.
  nationality?: string | null;
  nationality_code?: string | null;
}

const TeamDetails = ({ teamDrivers, dbDrivers, dbDriversError, isDriversLoading, teamData, profile }: { teamDrivers: Driver[]; dbDrivers: TeamDriverRow[] | undefined; dbDriversError: Error | null; isDriversLoading: boolean; teamData: TeamData; profile: TeamProfileRow | null | undefined }) => (
  <div className="glass-card p-6">
    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
      <Wrench className="w-5 h-5 text-primary" />
      Team Details
    </h2>
    <div className="space-y-4">
      {dbDriversError && !isDriversLoading ? (
        <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/30">
          <p className="text-xs text-red-400 mb-1">2026 Driver Lookup Failed</p>
          <p className="text-xs text-muted-foreground">{dbDriversError.message}</p>
        </div>
      ) : dbDrivers && dbDrivers.length > 0 ? (
        <div className="p-3 rounded-lg bg-muted/30">
          <p className="text-xs text-muted-foreground mb-2">2026 Drivers</p>
          <div className="space-y-1">
            {dbDrivers.map((d, i) => {
              const href = resolveCanonicalDriverHrefByName(d.full_name);
              return href ? (
                <Link key={i} to={href} className="block font-medium text-foreground text-sm hover:text-primary transition-colors">
                  {d.full_name}
                </Link>
              ) : (
                <p key={i} className="font-medium text-foreground text-sm">{d.full_name}</p>
              );
            })}
          </div>
        </div>
      ) : teamDrivers.map((driver) => {
        const href = driver?.id ? resolveCanonicalDriverHref(driver.id) : undefined;
        return href ? (
          <Link
            key={driver.id}
            to={href}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors"
          >
            <CountryFlag flag={driver?.countryFlag} size="md" />
            <div>
              <p className="font-medium text-foreground">{driver?.name}</p>
              <p className="text-xs text-muted-foreground">Driver</p>
            </div>
          </Link>
        ) : (
          <div
            key={driver?.id}
            className="flex items-center gap-3 p-3 rounded-lg bg-muted/30"
          >
            <CountryFlag flag={driver?.countryFlag} size="md" />
            <div>
              <p className="font-medium text-foreground">{driver?.name}</p>
              <p className="text-xs text-muted-foreground">Driver</p>
            </div>
          </div>
        );
      })}

      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
        <Wrench className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">{teamData.chassis}</p>
          <p className="text-xs text-muted-foreground">Chassis</p>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
        <Target className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">{teamData.engine}</p>
          <p className="text-xs text-muted-foreground">Power Unit</p>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
        <User className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">{profile?.principal || teamData.teamPrincipal}</p>
          <p className="text-xs text-muted-foreground">Team Principal</p>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
        <Calendar className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">{teamData.wecDebut}</p>
          <p className="text-xs text-muted-foreground">WEC Debut</p>
        </div>
      </div>

      <div className="flex items-center gap-3 p-3 rounded-lg bg-muted/30">
        <MapPin className="w-5 h-5 text-muted-foreground" />
        <div>
          <p className="font-medium text-foreground">{profile?.headquarters || teamData.base}</p>
          <p className="text-xs text-muted-foreground">Base</p>
        </div>
      </div>
    </div>
  </div>
);

const TeamAchievements = ({ teamData, profile, teamClass, teamPosition }: { teamData: TeamData; profile: TeamProfileRow | null | undefined; teamClass: string; teamPosition: number | string }) => (
  <div className="glass-card p-6">
    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
      <Trophy className="w-5 h-5 text-wec-gold" />
      Achievements
    </h2>
    <div className="space-y-4">
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
        <span className="text-muted-foreground">Championships</span>
        <span className="font-racing text-2xl text-wec-gold">{teamData.championships}</span>
      </div>
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
        <span className="text-muted-foreground">Le Mans Wins</span>
        <span className="font-racing text-2xl text-secondary">{profile?.total_le_mans_wins ?? teamData.leMansWins}</span>
      </div>
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
        <span className="text-muted-foreground">WEC Wins</span>
        <span className="font-racing text-2xl text-primary">{profile?.total_wec_wins ?? teamData.wecWins}</span>
      </div>
      <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
        <span className="text-muted-foreground">
          {teamClass === 'LMP2' ? 'Le Mans 2024' : '2024 Season'} Position
        </span>
        <span className="font-racing text-2xl text-foreground">P{teamPosition}</span>
      </div>
    </div>
  </div>
);


const TeamHero = ({ team, teamData, profile, isFavorite, toggleFavorite, getClassBadge }: { team: Team; teamData: TeamData; profile: TeamProfileRow | null | undefined; isFavorite: boolean; toggleFavorite: () => void; getClassBadge: (c: string) => string }) => (
  <div
    className="glass-card p-8 mb-8 relative overflow-hidden animate-fade-in"
  >
    {/* Team Color Gradient */}
    <div
      className="absolute top-0 right-0 w-1/2 h-full"
      style={{ background: `linear-gradient(135deg, ${team.color}26 0%, transparent 70%)` }}
    />

    <div className="relative">
      <div className="flex flex-col md:flex-row gap-8 items-start">
        {/* Team Logo/Number */}
        <div
          className="w-32 h-32 md:w-40 md:h-40 rounded-2xl flex items-center justify-center shrink-0"
          style={{ background: `${team.color}30`, border: `2px solid ${team.color}` }}
        >
          <span
            className="font-bold"
            style={{
              color: team.color,
              fontSize: team.carNumber.length > 3 ? '2.5rem' : '3.75rem'
            }}
          >
            {team.carNumber}
          </span>
        </div>

        <div className="flex-1">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
            <div className="flex flex-wrap items-center gap-3">
              <Badge variant="outline" className={getClassBadge(team.class)}>
                {team.class}
              </Badge>
              {team.class === 'LMP2' && (
                <Badge variant="outline" className="bg-blue-500/10 text-blue-400 border-blue-500/30 text-xs">
                  Le Mans 24h Only
                </Badge>
              )}
              <CountryFlag flag={team.countryFlag} size="md" />
            </div>

            <Button
              variant={isFavorite ? "default" : "outline"}
              size="sm"
              onClick={toggleFavorite}
              className={isFavorite ? "bg-transparent hover:bg-transparent border-wec-gold text-wec-gold" : ""}
            >
              <Heart className={`w-4 h-4 mr-2 transition-colors ${isFavorite ? "fill-wec-gold text-wec-gold" : ""}`} />
              {isFavorite ? 'Favorited' : 'Add to Favorites'}
            </Button>
          </div>

          <h1 className="text-4xl md:text-5xl font-bold text-foreground mb-2">
            {team.name}
          </h1>
          <p className="text-lg text-muted-foreground mb-1">{teamData.chassis}</p>
          <p className="text-sm text-muted-foreground">Since {teamData.wecDebut}</p>

          {/* Quick Stats Row */}
          <div className="flex flex-wrap gap-6 mt-6">
            <div className="text-center">
              <p className="font-racing text-3xl font-bold text-foreground">{team.points}</p>
              <p className="text-xs text-muted-foreground uppercase">Points</p>
            </div>
            <div className="text-center">
              <p className="font-racing text-3xl font-bold text-wec-gold">{profile?.total_wec_wins ?? teamData.wecWins}</p>
              <p className="text-xs text-muted-foreground uppercase">Wins</p>
            </div>
            <div className="text-center">
              <p className="font-racing text-3xl font-bold text-secondary">{profile?.total_le_mans_wins ?? teamData.leMansWins}</p>
              <p className="text-xs text-muted-foreground uppercase">Le Mans</p>
            </div>
            <div className="text-center">
              <p className="font-racing text-3xl font-bold text-primary">{teamData.poles}</p>
              <p className="text-xs text-muted-foreground uppercase">Poles</p>
            </div>
            <div className="text-center">
              <p className="font-racing text-3xl font-bold text-foreground">{teamData.fastestLaps}</p>
              <p className="text-xs text-muted-foreground uppercase">Fastest Laps</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
);

const TeamProfile = () => {
  const { id } = useParams<{ id: string }>();
  const team = getTeamById(id || '');
  const teamSeason = team ? getTeamSeason(team.id) : null;
  const teamDrivers = useMemo(
    () => team?.drivers.map(dId => getDriverById(dId)).filter(Boolean) || [],
    [team]
  );
  const { user } = useAuth();

  // The generated Supabase types omit the team profile and driver tables.
  const { data: profileData } = useTeamProfile(team?.name || '');
  const profile = profileData as unknown as TeamProfileRow | null | undefined;

  // Use DB drivers instead of static data for current drivers list
  const { seasonId: teamSeasonId } = useSeasonByYear(teamSeason);
  const normalizedCarNumber = team?.carNumber.replace(/^#+/, '') ?? '';
  const { data: dbDrivers, error: dbDriversError, isLoading: isDriversLoading } = useQuery({
    queryKey: ['team-drivers', team?.name, teamSeasonId, normalizedCarNumber],
    queryFn: async () => {
      if (!supabase || !team?.name || !teamSeasonId) return [];
      const { data, error } = await supabase
        .from('drivers' as never)
        .select(`
          full_name,
          cars!inner(team_name, car_number, season_id)
        `)
        .eq('cars.season_id', teamSeasonId)
        .eq('cars.car_number', normalizedCarNumber)
        .ilike('cars.team_name', team.name)
        .overrideTypes<TeamDriverRow[], { merge: false }>();

      if (error) {
        if (error.code === 'PGRST116') {
          console.log('No drivers found for team (PGRST116)');
          return [];
        }
        throw error;
      }
      return data || [];
    },
    enabled: !!team?.name && !!teamSeasonId && !!supabase,
    staleTime: 5 * 60 * 1000
  });

  // Map dbDrivers to match the grid's expected format
  const mappedDbDrivers = useMemo(() => {
    if (!dbDrivers || dbDrivers.length === 0) return [];

    return dbDrivers.map((d, index) => {
      // drivers only stores full_name, so fill the rest of the card from the
      // matching static record when there is one.
      const known = getDriverByName(d.full_name);
      return {
        id: known?.id || `db-driver-${index}`,
        name: d.full_name,
        nationality: known?.nationality || 'Unknown',
        countryFlag: known?.countryFlag || '🏁',
        championships: null, // Not available in DB yet - render as em dash
        leMansWins: null, // Not available in DB yet - render as em dash
      };
    });
  }, [dbDrivers]);

  const [isFavorite, setIsFavorite] = useState(false);
  const [favoriteId, setFavoriteId] = useState<string | null>(null);

  useEffect(() => {
    if (user && team) {
      checkFavorite();
    }
  }, [user, team]);

  const checkFavorite = async () => {
    if (!user || !supabase) return;

    const { data } = await supabase
      .from('favorite_teams')
      .select('id')
      .eq('user_id', user.id)
      .eq('team_id', team.id)
      .single();

    if (data) {
      setIsFavorite(true);
      setFavoriteId(data.id);
    }
  };

  const toggleFavorite = async () => {
    if (AUTH_ENABLED && !user) {
      toast.error('Please sign in to add favorites');
      return;
    }

    if (!team) return;

    if (!supabase) {
      toast.error('Supabase is not configured');
      return;
    }

    if (isFavorite && favoriteId) {
      const { error } = await supabase
        .from('favorite_teams')
        .delete()
        .eq('id', favoriteId)
        .eq('user_id', user.id);

      if (error) {
        toast.error('Failed to remove favorite');
      } else {
        toast.success('Removed from favorites');
        setIsFavorite(false);
        setFavoriteId(null);
      }
    } else {
      const { data, error } = await supabase
        .from('favorite_teams')
        .insert({
          user_id: user.id,
          team_id: team.id,
          team_name: team.name,
          car_class: team.class,
        })
        .select()
        .single();

      if (error) {
        toast.error('Failed to add favorite');
      } else {
        toast.success(`Added ${team.name} to favorites`);
        setIsFavorite(true);
        if (data) setFavoriteId(data.id);
      }
    }
  };

  if (!team) {
    return <NotFound />;
  }

  const getClassBadge = (carClass: string) => {
    switch (carClass) {
      case 'HYPERCAR': return 'bg-primary/20 text-primary border-primary/30';
      case 'LMP2': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      case 'LMGT3': return 'bg-green-500/20 text-green-400 border-green-500/30';
      default: return 'bg-muted text-muted-foreground';
    }
  };

  // Get class-appropriate default values
  const getDefaultChassis = () => {
    if (team.class === 'LMP2') return 'Oreca 07';
    if (team.class === 'LMGT3') return `${team.manufacturer} GT3`;
    return `${team.manufacturer} Hypercar`;
  };

  const getDefaultEngine = () => {
    if (team.class === 'LMP2') return 'Gibson GK428 4.2L V8';
    if (team.class === 'LMGT3') {
      const gt3Engines: Record<string, string> = {
        'Aston Martin': 'Aston Martin 4.0L Twin-Turbo V8',
        'Porsche': 'Porsche 4.0L Flat-Six',
        'Lamborghini': 'Lamborghini 5.2L V10',
        'Ford': 'Ford 5.0L Coyote V8',
        'Ferrari': 'Ferrari 3.0L Twin-Turbo V6',
        'BMW': 'BMW 4.4L Twin-Turbo V8',
        'Mercedes': 'Mercedes-AMG 4.0L Twin-Turbo V8',
      };
      return gt3Engines[team.manufacturer] || `${team.manufacturer} Engine`;
    }
    return `${team.manufacturer} Hybrid Power Unit`;
  };



  // Default values for extended data
  const teamData = {
    fullName: team.fullName || team.name,
    chassis: team.chassis || getDefaultChassis(),
    engine: team.engine || getDefaultEngine(),
    teamPrincipal: team.teamPrincipal || 'TBC',
    base: team.base || team.country,
    founded: team.founded || '-',
    wecDebut: team.wecDebut || '-',
    championships: team.championships || 0,
    leMansWins: team.leMansWins || 0,
    wecWins: team.wecWins || 0,
    poles: team.poles || 0,
    fastestLaps: team.fastestLaps || 0,
    about: team.about || `${team.name} is a professional endurance racing team competing in the FIA World Endurance Championship ${team.class} category with ${team.manufacturer} machinery.`,
    facts: team.facts || [
      `Based in ${team.country}`,
      `Competes with ${team.manufacturer} machinery`,
      `Running car number ${team.carNumber}`,
    ],
  };

  const teamTitle = `${team.name}${team.carNumber ? ` ${team.carNumber}` : ''}${teamSeason ? ` (${teamSeason})` : ''} — WEC Pitwall`;
  const teamDescription = `${team.name}${team.carNumber ? ` ${team.carNumber}` : ''} — FIA WEC team profile, car entries and driver lineup.`;
  const rosterForSchema = (mappedDbDrivers.length > 0 ? mappedDbDrivers : teamDrivers)
    .filter((d): d is NonNullable<typeof d> => Boolean(d?.name))
    .map((d) => {
      const slug = d.id && !String(d.id).startsWith('db-driver-') ? resolveCanonicalDriverSlug(d.id) : undefined;
      return {
        '@type': 'Person',
        name: d.name,
        ...(slug ? { url: `${BASE_URL}/drivers/${slug}` } : {}),
      };
    });
  const sportsTeamJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'SportsTeam',
    name: team.name,
    url: `${BASE_URL}/teams/${team.id}`,
    sport: 'Endurance Racing',
    description: profile?.bio || teamData.about || teamDescription,
    ...(profile?.headquarters || teamData.base
      ? {
          location: {
            '@type': 'Place',
            name: profile?.headquarters || teamData.base,
          },
        }
      : {}),
    ...(rosterForSchema.length > 0 ? { athlete: rosterForSchema } : {}),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={teamTitle}
        description={teamDescription}
        url={`/teams/${team.id}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Teams', url: '/teams' },
          { name: team.name, url: `/teams/${team.id}` },
        ]}
      />
      <JsonLd data={sportsTeamJsonLd} />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute top-0 right-0 w-[600px] h-[600px] rounded-full blur-[120px] opacity-20"
          style={{ background: team.color }}
        />
        <div className="absolute bottom-0 left-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 relative z-10">
        {/* Back Button */}
        <div
          className="mb-6 animate-fade-in-left"
        >
          <BackButton to="/teams" label="Back to Teams" />
        </div>

        <TeamHero team={team} teamData={teamData} profile={profile} isFavorite={isFavorite} toggleFavorite={toggleFavorite} getClassBadge={getClassBadge} />

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column - Team Info */}
          <div
            className="lg:col-span-1 space-y-6 animate-fade-in"
            style={{ animationDelay: '0.1s' }}
          >
            <TeamDetails teamDrivers={teamDrivers} dbDrivers={dbDrivers} dbDriversError={dbDriversError} isDriversLoading={isDriversLoading} teamData={teamData} profile={profile} />
            <TeamAchievements teamData={teamData} profile={profile} teamClass={team.class} teamPosition={team.position} />
          </div>

          {/* Right Column - About & Facts */}
          <div
            className="lg:col-span-2 space-y-6 animate-fade-in"
            style={{ animationDelay: '0.2s' }}
          >
            {/* About */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold mb-4">About</h2>
              <p className="text-muted-foreground leading-relaxed font-sans">{profile?.bio || teamData.about}</p>
            </div>

            {/* Team Facts */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Quote className="w-5 h-5 text-primary" />
                Team Facts
              </h2>
              <div className="space-y-3">
                {teamData.facts.map((fact, index) => (
                  <div
                    key={index}
                    className="flex items-start gap-3 p-4 rounded-lg bg-gradient-to-br from-primary/5 to-secondary/5 border border-border/50 animate-fade-in-left"
                    style={{ animationDelay: `${0.3 + index * 0.1}s` }}
                  >
                    <Star className="w-4 h-4 text-wec-gold mt-0.5 shrink-0" />
                    <p className="text-muted-foreground">{fact}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Drivers Grid */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                Current Drivers
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {(mappedDbDrivers.length > 0 ? mappedDbDrivers : teamDrivers).map((driver, index) => {
                  const canonicalHref = driver?.id && !String(driver.id).startsWith('db-driver-')
                    ? resolveCanonicalDriverHref(driver.id)
                    : resolveCanonicalDriverHrefByName(driver?.name);
                  const cardInner = (
                    <>
                      <div className="flex items-center gap-3 mb-3">
                        <CountryFlag flag={driver?.countryFlag} size="lg" />
                        <div>
                          <p className="font-bold text-foreground">{driver?.name}</p>
                          <p className="text-xs text-muted-foreground">{driver?.nationality}</p>
                        </div>
                      </div>
                      <div className="flex gap-4 text-sm">
                        <div>
                          <span className="text-wec-gold font-bold">{driver?.championships ?? '—'}</span>
                          <span className="text-muted-foreground ml-1">titles</span>
                        </div>
                        <div>
                          <span className="text-secondary font-bold">{driver?.leMansWins ?? '—'}</span>
                          <span className="text-muted-foreground ml-1">Le Mans</span>
                        </div>
                      </div>
                    </>
                  );
                  return (
                    <div
                      key={driver?.id}
                      className="animate-fade-in"
                      style={{ animationDelay: `${0.4 + index * 0.1}s` }}
                    >
                      {canonicalHref ? (
                        <Link
                          to={canonicalHref}
                          className="block p-4 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors border border-border/50 hover:border-primary/50"
                        >
                          {cardInner}
                        </Link>
                      ) : (
                        <div className="block p-4 rounded-lg bg-muted/30 border border-border/50">
                          {cardInner}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default TeamProfile;
