import { supabase } from '@/integrations/supabase/client';

export type TeamDriverCar = {
  team_name: string;
  car_number: string;
};

type RawDriverRow = {
  full_name: string;
  cars?: TeamDriverCar | TeamDriverCar[] | null;
};

type DriverProfileRow = {
  full_name: string;
  nationality: string | null;
  nationality_code: string | null;
};

export type TeamDriverRow = RawDriverRow & {
  nationality: string | null;
  nationality_code: string | null;
};

export async function fetchTeamDrivers(teamName: string): Promise<TeamDriverRow[]> {
  if (!supabase || !teamName.trim()) {
    return [];
  }

  const { data, error } = await supabase
    .from('drivers')
    .select('full_name, cars!inner(team_name, car_number)')
    .eq('cars.team_name', teamName);

  if (error) {
    if (error.code === 'PGRST116') {
      console.log('No drivers found for team (PGRST116)');
      return [];
    }
    throw error;
  }

  const drivers = (data ?? []) as RawDriverRow[];
  if (drivers.length === 0) {
    return [];
  }

  const fullNames = Array.from(
    new Set(
      drivers
        .map((driver) => driver.full_name)
        .filter((name): name is string => typeof name === 'string' && name.length > 0),
    ),
  );

  const profilesByName = new Map<string, { nationality: string | null; nationality_code: string | null }>();

  if (fullNames.length > 0) {
    try {
      const { data: profiles, error: profilesError } = await supabase
        .from('driver_profiles')
        .select('full_name, nationality, nationality_code')
        .in('full_name', fullNames);

      if (!profilesError && Array.isArray(profiles)) {
        for (const profile of profiles as DriverProfileRow[]) {
          if (profile?.full_name) {
            profilesByName.set(profile.full_name, {
              nationality: profile.nationality ?? null,
              nationality_code: profile.nationality_code ?? null,
            });
          }
        }
      }
    } catch {
      // Non-fatal: driver_profiles enrichment is best-effort
    }
  }

  return drivers.map((driver) => {
    const profile = profilesByName.get(driver.full_name);
    return {
      ...driver,
      nationality: profile?.nationality ?? null,
      nationality_code: profile?.nationality_code ?? null,
    };
  });
}
