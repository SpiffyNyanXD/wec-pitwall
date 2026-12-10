import { useProfileQuery } from '@/hooks/useProfileQuery'

const DRIVER_PROFILE_COLUMNS =
  'nationality, nationality_code, date_of_birth, bio, total_wec_starts, total_wec_wins, total_wec_podiums, total_le_mans_starts, total_le_mans_wins, career_highlights'

export function useDriverProfile(fullName: string, columns = DRIVER_PROFILE_COLUMNS) {
  return useProfileQuery('driver_profiles', 'full_name', fullName, columns)
}
