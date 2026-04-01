import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const isDemoMode = !supabaseUrl || !supabaseAnonKey

// In demo mode we never actually call supabase, so a dummy client is fine
export const supabase = isDemoMode
  ? createClient('https://placeholder.supabase.co', 'placeholder')
  : createClient(supabaseUrl, supabaseAnonKey)
