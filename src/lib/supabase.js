import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL?.trim()
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim()
const validUrl = (() => {
  if (!url) return false
  try {
    const parsed = new URL(url)
    return (parsed.protocol === 'https:' || parsed.protocol === 'http:') && Boolean(parsed.host)
  } catch {
    return false
  }
})()

export const supabaseConfigError = !url || !anonKey
  ? 'Accounts and groups are unavailable because Supabase environment variables are not configured.'
  : validUrl
    ? ''
    : 'Accounts and groups are unavailable because VITE_SUPABASE_URL must be a valid HTTP or HTTPS URL.'

export const supabase = validUrl && anonKey
  ? createClient(url, anonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
  })
  : null
