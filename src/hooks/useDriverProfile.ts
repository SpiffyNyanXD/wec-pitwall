import { useProfileQuery, useProfileSummariesQuery } from '@/hooks/useProfileQuery'

export interface DriverProfileSummary {
  full_name: string
  nationality_code?: string | null
  total_wec_starts?: number | null
  [key: string]: unknown
}

export function useDriverProfile(fullName: string) {
  return useProfileQuery('driver_profiles', 'full_name', fullName)
}

export function useDriverProfileSummaries(fullNames: readonly string[]) {
  return useProfileSummariesQuery<DriverProfileSummary>(
    'driver_profiles',
    'full_name',
    'full_name,nationality_code,total_wec_starts',
    fullNames,
  )
}
