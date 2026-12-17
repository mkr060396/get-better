// -----------------------------------------------------------------------------
// Supabase client for the BROWSER (Client Components, 'use client')
// -----------------------------------------------------------------------------
// In the browser, @supabase/ssr reads/writes the same session cookies the
// server uses, so both sides agree on who is logged in.
//
// We'll mostly talk to the database from the server (Server Actions), but this
// is here for the few cases where a client component needs it.
// -----------------------------------------------------------------------------
import { createBrowserClient } from '@supabase/ssr'
import type { Database } from './database.types'

export function createClient() {
  // NEXT_PUBLIC_* env vars are inlined into the browser bundle at build time.
  // That's OK for these two: the URL and publishable key are designed to be
  // public. Security comes from RLS, not from hiding these.
  return createBrowserClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
  )
}
