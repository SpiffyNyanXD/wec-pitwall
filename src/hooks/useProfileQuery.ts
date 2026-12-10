import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'

export function useProfileQuery(table: string, column: string, value: string) {
  return useQuery({
    queryKey: [`${table}-profile`, value],
    queryFn: async () => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from(table)
        .select('*')
        .eq(column, value)
        .maybeSingle()
      if (error) throw error
      return data // null if no profile found — handle gracefully in UI
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    enabled: !!value && !!supabase,
  })
}

export function useBatchProfileQuery<T extends Record<string, unknown>>(
  table: string,
  column: string,
  columns: string,
  values: string[],
) {
  const uniqueValues = Array.from(new Set(values.filter(Boolean))).sort()

  return useQuery<Record<string, T>>({
    queryKey: [`${table}-profiles-batch`, columns, uniqueValues],
    queryFn: async () => {
      if (!supabase || uniqueValues.length === 0) return {}
      const { data, error } = await supabase
        .from(table)
        .select(columns)
        .in(column, uniqueValues)
      if (error) throw error

      const profileMap: Record<string, T> = {}
      if (Array.isArray(data)) {
        for (const row of data) {
          const key = row?.[column]
          if (typeof key === 'string') {
            profileMap[key] = row
          }
        }
      }
      return profileMap
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    enabled: uniqueValues.length > 0 && !!supabase,
  })
}
