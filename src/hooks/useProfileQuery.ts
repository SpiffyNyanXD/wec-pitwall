import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/integrations/supabase/client'

const EMPTY_PROFILE_MAP: Record<string, never> = {}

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

export function useBatchProfileQuery<T extends object>(
  table: string,
  keyColumn: keyof T & string,
  selectColumns: string,
  values: readonly string[]
) {
  const uniqueValues = useMemo(
    () => Array.from(new Set(values.filter(Boolean))).sort(),
    [values]
  )

  const query = useQuery<Record<string, T>>({
    queryKey: [`${table}-profiles-summary`, selectColumns, uniqueValues],
    queryFn: async () => {
      if (!supabase || uniqueValues.length === 0) return {}
      const { data, error } = await supabase
        .from(table)
        .select(selectColumns)
        .in(keyColumn, uniqueValues)
      if (error) throw error

      const lookup: Record<string, T> = {}
      const rows = (data ?? []) as unknown as T[]
      for (const row of rows) {
        const key = row[keyColumn]
        if (typeof key === 'string' && key) {
          lookup[key] = row
        }
      }
      return lookup
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    enabled: uniqueValues.length > 0 && !!supabase,
  })

  return {
    ...query,
    data: query.data ?? (EMPTY_PROFILE_MAP as Record<string, T>),
  }
}
