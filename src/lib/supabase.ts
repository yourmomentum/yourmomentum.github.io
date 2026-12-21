import { createClient } from '@supabase/supabase-js'

// These are public values (safe to ship in the browser). Row Level Security protects the data.
const url = import.meta.env.VITE_SUPABASE_URL || 'https://tysmtplgngldiqknigzr.supabase.co'
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_YmMLFoZR3akL5ISUAAZ4tw_cpgUAC3t'

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' },
})

export const BASE = import.meta.env.BASE_URL // e.g. "/your-momentum/"
export const appUrl = (path = '') => `${window.location.origin}${BASE}${path.replace(/^\//, '')}`
