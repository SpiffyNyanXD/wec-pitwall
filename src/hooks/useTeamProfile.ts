import { useProfileQuery, useBatchProfileQuery } from '@/hooks/useProfileQuery'

export interface TeamProfileSummary {
  team_name: string
  founded_year: number | null
  headquarters: string | null
}

export function useTeamProfile(teamName: string) {
  return useProfileQuery('team_profiles', 'team_name', teamName)
}

export function useTeamProfilesSummary(teamNames: readonly string[]) {
  return useBatchProfileQuery<TeamProfileSummary>(
    'team_profiles',
    'team_name',
    'team_name, founded_year, headquarters',
    teamNames
  )
}
