// -----------------------------------------------------------------------------
// Supabase client for jobs WITHOUT a logged-in user
// -----------------------------------------------------------------------------
// CAREFUL: this client uses the secret key, which skips Row Level Security. It
// isn't limited to one user's rows, like the normal client (server.ts) is.
//
// Why do we need it? At 21:00 Vercel calls our server, not you. There are no
// login cookies, so for RLS there's "nobody" there, and nobody sees no rows.
//
// Rules for using it:
// - only in /api/cron routes, after the secret has been checked
// - ALWAYS filter on user_id yourself, because RLS doesn't do it here
// - only select the columns you need
// -----------------------------------------------------------------------------
import 'server-only'

import { createClient } from '@supabase/supabase-js'
import { env } from '@/lib/env'
import { serverEnv } from '@/lib/env-server'
import type { Database } from './database.types'

export function createAdminClient() {
  return createClient<Database>(env.supabaseUrl, serverEnv.supabaseSecretKey, {
    // There's no login here, so nothing to remember or refresh.
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
