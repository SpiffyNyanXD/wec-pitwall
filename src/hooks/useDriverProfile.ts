import { useProfileQuery, useBatchProfileQuery } from '@/hooks/useProfileQuery'

export interface DriverProfileSummary {
  full_name: string
  nationality_code: string | null
  total_wec_starts: number | null
}

export function useDriverProfile(fullName: string) {
  return useProfileQuery('driver_profiles', 'full_name', fullName)
}

export function useDriverProfilesSummary(fullNames: readonly string[]) {
  return useBatchProfileQuery<DriverProfileSummary>(
    'driver_profiles',
    'full_name',
    'full_name, nationality_code, total_wec_starts',
    fullNames
  )
}
