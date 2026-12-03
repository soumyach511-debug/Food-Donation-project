import { createClient, SupabaseClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey)

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(supabaseUrl!, supabaseAnonKey!)
  : null

export function subscribeToSupabaseRescueChanges(onChange: (table: string) => void): () => void {
  if (!supabase) return () => {}

  const tables = [
    'donations',
    'donation_requests',
    'volunteer_assignments',
    'central_inventory',
    'distributions',
    'notifications',
  ]

  const channel = supabase.channel('central-food-rescue-realtime')

  tables.forEach(table => {
    channel.on(
      'postgres_changes',
      { event: '*', schema: 'public', table },
      () => onChange(table),
    )
  })

  channel.subscribe()

  return () => {
    supabase.removeChannel(channel)
  }
}
