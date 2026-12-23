import { useQuery } from '@tanstack/react-query'
import { supabase } from '../integrations/supabase/client'
import type { Database } from '../integrations/supabase/types'

type PublicTableName = keyof Database['public']['Tables']

export function useProfileQuery<T extends PublicTableName>(
  table: T,
  column: keyof Database['public']['Tables'][T]['Row'] & string,
  value: string,
) {
  return useQuery({
    queryKey: [`${String(table)}-profile`, value],
    queryFn: async () => {
      if (!supabase) return null;
      const { data, error } = await supabase
        .from(table as 'driver_profiles')
        .select('*')
        .eq(column as 'full_name', value)
        .maybeSingle()
      if (error) throw error
      return data as unknown as Database['public']['Tables'][T]['Row'] | null // null if no profile found — handle gracefully in UI
    },
    staleTime: 1000 * 60 * 60, // 1 hour
    enabled: !!value && !!supabase,
  })
}
