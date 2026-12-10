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

export function useProfileSummariesQuery<T extends Record<string, unknown>>(
  table: string,
  column: string,
  selectColumns: string,
  names: readonly string[],
) {
  const uniqueNames = Array.from(new Set(names.filter(Boolean))).sort()

  return useQuery<Map<string, T>>({
    queryKey: [`${table}-summaries`, selectColumns, uniqueNames],
    queryFn: async () => {
      const profilesByName = new Map<string, T>()
      if (!supabase || uniqueNames.length === 0) return profilesByName

      const { data, error } = await supabase
        .from(table)
        .select(selectColumns)
        .in(column, uniqueNames)

      if (error) throw error

      for (const row of data ?? []) {
        const key = row?.[column]
        if (typeof key === 'string' && key) {
          profilesByName.set(key, row)
        }
      }

      return profilesByName
    },
    staleTime: 1000 * 60 * 60, // 1 hour
  })
}
