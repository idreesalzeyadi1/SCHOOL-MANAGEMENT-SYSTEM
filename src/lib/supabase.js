import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY
export const supabaseReady = Boolean(url && key)
export const supabase = supabaseReady ? createClient(url, key) : null

// Separate client that never stores a session — used by the Super Admin to create other users without being logged out.
export const makeTempClient = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false, storageKey: 'tmp-signup' } })
