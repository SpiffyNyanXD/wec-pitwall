import SEOHead, { BASE_URL } from "@/components/SEOHead";
import CountryFlag from '@/components/CountryFlag';
import { JsonLd } from "@/components/seo/JsonLd";
import { Link, Navigate, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Trophy, Medal, Calendar, MapPin, Users, Star } from 'lucide-react';
import Header from '@/components/Header';
import { AuthGate } from '@/components/AuthGate';
import BackButton from '@/components/BackButton';
import { Badge } from '@/components/ui/badge';
import { SkeletonBox } from '@/components/PageSkeleton';
import { getTeamById, getDriverSeason, type Driver, type Team } from '@/data/wecData';
import type { Database } from '@/integrations/supabase/types';
import { supabase } from '@/integrations/supabase/client';
import { useDriverProfile } from '@/hooks/useDriverProfile';
import NotFound from './NotFound';
import { flagToCode } from '@/lib/countryFlags';
import {
  CANONICAL_DRIVER_REDIRECTS,
  isDriverUuid,
  resolveCanonicalDriverSlug,
  resolveDriverByCanonicalId,
  resolveDriverFromDbRow,
  type DbDriverWithCar,
} from '@/lib/driverLookup';

type DriverProfileRow = Database['public']['Tables']['driver_profiles']['Row'];

const formatCarNumber = (num?: string) => {
  if (!num) return '';
  return `#${num.replace(/^#+/, '')}`;
};

const DriverHero = ({ driver, profile, age, team }: { driver: Driver; profile: DriverProfileRow | null | undefined; age: number | null; team: Team | undefined }) => {
  const nationality = profile?.nationality || driver.nationality;
  const carNumber = formatCarNumber(driver.carNumber);

  return (
    <div
      className="glass-card p-8 mb-8 relative overflow-hidden animate-fade-in"
    >
      <div
        className="absolute top-0 right-0 w-1/2 h-full opacity-10"
        style={{ background: `linear-gradient(135deg, ${team?.color || 'hsl(var(--primary))'} 0%, transparent 100%)` }}
      />
      <div className="relative flex flex-col md:flex-row gap-8 items-start">
        <div className="w-32 h-32 md:w-40 md:h-40 rounded-2xl bg-gradient-to-br from-primary/30 to-secondary/30 flex items-center justify-center text-6xl md:text-7xl shrink-0">
          <CountryFlag code={profile?.nationality_code} flag={driver.countryFlag} size="xl" />
        </div>
        <div className="flex-1">
          <div className="flex flex-wrap items-center gap-3 mb-3">
            <Badge variant="outline" className={`${team ? 'bg-primary/20 text-primary border-primary/30' : 'bg-muted text-muted-foreground'}`}>
              {driver.class}
            </Badge>
            {carNumber && (
              <span className="font-racing text-xl text-primary tabular-nums">{carNumber}</span>
            )}
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-2">
            {driver.firstName && (
              <>
                <span className="text-muted-foreground">{driver.firstName}</span>{' '}
              </>
            )}
            <span className="text-foreground">{driver.lastName}</span>
          </h1>
          {driver.team && <p className="text-lg text-muted-foreground mb-4">{driver.team}</p>}
          <div className="flex flex-wrap gap-4 text-sm">
            {nationality && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {nationality}
              </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              Born: {profile?.date_of_birth ? new Date(profile.date_of_birth).getFullYear() : 'Unknown'} {age ? `(Age ${age})` : ''}
            </div>
            {driver.placeOfBirth && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <MapPin className="w-4 h-4" />
                {driver.placeOfBirth}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const DriverStats = ({ profile }: { profile: DriverProfileRow | null | undefined }) => (
  <div className="glass-card p-6">
    <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
      <Trophy className="w-5 h-5 text-wec-gold" />
      WEC Career
    </h2>
    <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
      <div className="text-center p-4 rounded-lg bg-muted/30">
        <p className="font-racing text-3xl font-bold text-foreground tabular-nums">{profile?.total_wec_starts}</p>
        <p className="text-xs text-muted-foreground uppercase mt-1">Starts</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-muted/30">
        <p className="font-racing text-3xl font-bold text-primary tabular-nums">{profile?.total_wec_wins}</p>
        <p className="text-xs text-muted-foreground uppercase mt-1">Wins</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-muted/30">
        <p className="font-racing text-3xl font-bold text-secondary tabular-nums">{profile?.total_wec_podiums}</p>
        <p className="text-xs text-muted-foreground uppercase mt-1">Podiums</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-muted/30">
        <p className="font-racing text-3xl font-bold text-foreground tabular-nums">{profile?.total_le_mans_starts}</p>
        <p className="text-xs text-muted-foreground uppercase mt-1">Le Mans Starts</p>
      </div>
      <div className="text-center p-4 rounded-lg bg-muted/30">
        <p className="font-racing text-3xl font-bold text-wec-gold tabular-nums">{profile?.total_le_mans_wins}</p>
        <p className="text-xs text-muted-foreground uppercase mt-1">Le Mans Wins</p>
      </div>
    </div>
  </div>
);

const DriverDetails = ({ profile, isProfileLoading, driver }: { profile: DriverProfileRow | null | undefined; isProfileLoading: boolean; driver: Driver }) => {
  if (!profile && !isProfileLoading) {
    return (
      <div className="glass-card p-12 text-center">
        <h2 className="text-2xl font-bold mb-2">Extended profile coming soon.</h2>
        <p className="text-muted-foreground">Check back later for detailed career statistics, biography, and more.</p>
      </div>
    );
  }

  return (
    <>
      <DriverStats profile={profile} />

      {/* Biography */}
      {profile?.bio && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold mb-4">Biography</h2>
          <p className="text-muted-foreground leading-relaxed font-sans">{profile.bio}</p>
        </div>
      )}

      {/* Career Highlights */}
      {profile?.career_highlights && profile.career_highlights.length > 0 && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Medal className="w-5 h-5 text-wec-gold" />
            Highlights
          </h2>
          <ul className="space-y-3 list-disc list-inside text-muted-foreground">
            {profile.career_highlights.map((highlight: string, index: number) => (
              <li
                key={index}
                className="animate-fade-in-left"
                style={{ animationDelay: `${0.3 + index * 0.1}s` }}
              >
                <span className="text-foreground">{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Fallback to static highlights if no profile highlights */}
      {(!profile?.career_highlights || profile.career_highlights.length === 0) && driver.careerHighlights && driver.careerHighlights.length > 0 && (
        <div className="glass-card p-6">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <Medal className="w-5 h-5 text-wec-gold" />
            Career Highlights
          </h2>
          <ul className="space-y-3">
            {driver.careerHighlights.map((highlight: string, index: number) => (
              <li
                key={index}
                className="flex items-start gap-3 p-3 rounded-lg bg-muted/30 animate-fade-in-left"
                style={{ animationDelay: `${0.3 + index * 0.1}s` }}
              >
                <Star className="w-4 h-4 text-wec-gold mt-0.5 shrink-0" />
                <span className="text-foreground">{highlight}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
};

const DriverProfileSkeleton = () => (
  <div className="min-h-screen bg-background">
    <Header />
    <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8">
      <SkeletonBox className="h-9 w-36 mb-6" />
      <div className="glass-card p-8 mb-8 flex flex-col md:flex-row gap-8 items-start">
        <SkeletonBox className="w-32 h-32 md:w-40 md:h-40 rounded-2xl shrink-0" />
        <div className="flex-1 space-y-4 w-full">
          <SkeletonBox className="h-6 w-32" />
          <SkeletonBox className="h-12 w-2/3" />
          <SkeletonBox className="h-6 w-1/3" />
        </div>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <SkeletonBox className="h-44 w-full rounded-xl" />
        <SkeletonBox className="lg:col-span-2 h-64 w-full rounded-xl" />
      </div>
    </main>
  </div>
);

const DriverProfile = () => {
  const { id } = useParams<{ id: string }>();
  const legacyRedirect = id ? CANONICAL_DRIVER_REDIRECTS[id] : undefined;
  const staticDriver = resolveDriverByCanonicalId(id || '');
  const lookupUuid = !legacyRedirect && !staticDriver && isDriverUuid(id) ? id : undefined;

  const {
    data: dbDriverRow,
    isLoading: dbDriverLoading,
    error: dbDriverError,
    refetch: refetchDbDriver,
  } = useQuery({
    queryKey: ['driver-by-id', lookupUuid],
    queryFn: async (): Promise<DbDriverWithCar | null> => {
      const { data, error } = await supabase
        .from('drivers')
        .select('id, full_name, car_id, cars(car_number, team_name, category, country, manufacturers(name), seasons(year))')
        .eq('id', lookupUuid!)
        .maybeSingle();
      if (error) throw error;
      return data as unknown as DbDriverWithCar | null;
    },
    enabled: Boolean(lookupUuid),
    staleTime: 5 * 60 * 1000,
  });

  const driver =
    staticDriver ?? (dbDriverRow ? resolveDriverFromDbRow(dbDriverRow, (code: string) => flagToCode(code) ?? code) : undefined);
  const canonicalId = driver ? resolveCanonicalDriverSlug(driver.id) : undefined;
  const driverSeason = driver ? (getDriverSeason(driver.id) ?? (driver.id === 'deletraz-2024' ? 2024 : null)) : null;
  const team = driver?.teamId ? getTeamById(driver.teamId) : undefined;

  const { data: profile, isLoading: isProfileLoading } = useDriverProfile(driver?.name ?? '');

  // Calculate age from date_of_birth
  const age = profile?.date_of_birth
    ? new Date().getFullYear() - new Date(profile.date_of_birth as string).getFullYear()
    : null;

  if (legacyRedirect) {
    return <Navigate to={`/drivers/${legacyRedirect}`} replace />;
  }

  if (lookupUuid && dbDriverLoading) {
    return <DriverProfileSkeleton />;
  }

  if (lookupUuid && dbDriverError) {
    return (
      <div className="min-h-screen bg-background">
        <Header />
        <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8">
          <div className="mb-6">
            <BackButton to="/drivers" label="Back to Drivers" />
          </div>
          <div className="glass-card p-8 text-center max-w-lg mx-auto">
            <h1 className="text-2xl font-bold mb-2 text-foreground">Unable to load driver profile</h1>
            <p className="text-sm text-muted-foreground mb-6">
              The driver record could not be fetched from the database right now.
            </p>
            <button
              type="button"
              onClick={() => refetchDbDriver()}
              className="px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:bg-primary/90 transition-colors"
            >
              Try again
            </button>
          </div>
        </main>
      </div>
    );
  }

  if (!driver) {
    return <NotFound />;
  }

  if (lookupUuid && canonicalId && canonicalId !== id) {
    return <Navigate to={`/drivers/${canonicalId}`} replace />;
  }

  const carNumber = formatCarNumber(driver.carNumber);
  const pageSlug = canonicalId ?? driver.id;
  const driverDescription = `WEC career profile for ${driver.name}. ${profile?.bio?.slice(0, 120) ?? ''}`.trim();
  const personJsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: driver.name,
    url: `${BASE_URL}/drivers/${pageSlug}`,
    jobTitle: 'Racing Driver',
    ...(profile?.nationality || driver.nationality
      ? { nationality: profile?.nationality || driver.nationality }
      : {}),
    ...(profile?.date_of_birth ? { birthDate: String(profile.date_of_birth).slice(0, 10) } : {}),
    ...(driverDescription ? { description: driverDescription } : {}),
    ...(team
      ? {
          memberOf: {
            '@type': 'SportsTeam',
            name: team.name,
            url: `${BASE_URL}/teams/${team.id}`,
          },
        }
      : driver.team
        ? {
            memberOf: {
              '@type': 'SportsTeam',
              name: driver.team,
            },
          }
        : {}),
  };

  return (
    <div className="min-h-screen bg-background">
      <SEOHead
        title={`${driver.name}${driverSeason ? ` (${driverSeason})` : ''} — WEC Pitwall`}
        description={driverDescription}
        url={`/drivers/${pageSlug}`}
        breadcrumbs={[
          { name: 'Home', url: '/' },
          { name: 'Drivers', url: '/drivers' },
          { name: driver.name, url: `/drivers/${pageSlug}` },
        ]}
      />
      <JsonLd data={personJsonLd} />
      {/* Background effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-0 left-1/4 w-[500px] h-[500px] bg-primary/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-0 right-1/4 w-[400px] h-[400px] bg-secondary/5 rounded-full blur-[100px]" />
      </div>

      <Header />

      <main className="w-full max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 3xl:px-12 py-8 relative z-10">
        <AuthGate featureName="Driver Profiles">
          {/* Back Button */}
          <div
            className="mb-6 animate-fade-in-left"
          >
            <BackButton to="/drivers" label="Back to Drivers" />
          </div>

          <DriverHero driver={driver} profile={profile} age={age} team={team} />

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Stats Cards */}
            <div
              className="lg:col-span-1 space-y-6 animate-fade-in"
              style={{ animationDelay: '0.1s' }}
            >
              {/* Current Team */}
              <div className="glass-card p-6">
                <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  CAR / TEAM
                </h2>
                {team ? (
                  <Link
                    to={`/teams/${team.id}`}
                    className="block p-4 rounded-lg border-l-4 hover:bg-muted/30 transition-colors"
                    style={{ borderColor: team.color || 'hsl(var(--primary))', background: `${team.color || 'hsl(var(--primary))'}10` }}
                  >
                    <p className="font-bold text-foreground hover:text-primary transition-colors">
                      {[carNumber, driver.team, driver.class].filter(Boolean).join(' · ')}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><CountryFlag flag={team.countryFlag} size="sm" /> {team.country} &middot; {team.manufacturer}</p>
                  </Link>
                ) : (
                  <div
                    className="p-4 rounded-lg border-l-4"
                    style={{ borderColor: 'hsl(var(--primary))', background: 'hsl(var(--primary) / 0.1)' }}
                  >
                    <p className="font-bold text-foreground">
                      {[carNumber, driver.team, driver.class].filter(Boolean).join(' · ')}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Biography & Details */}
            <div
              className="lg:col-span-2 space-y-6 animate-fade-in"
              style={{ animationDelay: '0.2s' }}
            >
              <DriverDetails profile={profile} isProfileLoading={isProfileLoading} driver={driver} />
            </div>
          </div>
        </AuthGate>
      </main>
    </div>
  );
};

export default DriverProfile;
