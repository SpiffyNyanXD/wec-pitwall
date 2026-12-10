import { useProfileQuery } from '@/hooks/useProfileQuery'

const TEAM_PROFILE_COLUMNS =
  'founded_year, headquarters, bio, principal, total_wec_wins, total_le_mans_wins'

export function useTeamProfile(teamName: string, columns = TEAM_PROFILE_COLUMNS) {
  return useProfileQuery('team_profiles', 'team_name', teamName, columns)
}
