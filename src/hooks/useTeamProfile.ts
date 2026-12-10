import { useProfileQuery, useProfileSummariesQuery } from '@/hooks/useProfileQuery'

export interface TeamProfileSummary {
  team_name: string
  founded_year?: number | null
  headquarters?: string | null
  [key: string]: unknown
}

export function useTeamProfile(teamName: string) {
  return useProfileQuery('team_profiles', 'team_name', teamName)
}

export function useTeamProfileSummaries(teamNames: readonly string[]) {
  return useProfileSummariesQuery<TeamProfileSummary>(
    'team_profiles',
    'team_name',
    'team_name,founded_year,headquarters',
    teamNames,
  )
}
