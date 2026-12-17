// -----------------------------------------------------------------------------
// Data Access Layer: "who is logged in?"
// -----------------------------------------------------------------------------
// Every page and Server Action that touches data calls requireUser() first.
// Why, if the proxy already redirects? Because the proxy is only a fast first
// check. Server Actions are public HTTP endpoints, and anyone can call them
// directly, so each one has to verify the user itself. Keeping that in one
// function means it's done the same way everywhere.
// -----------------------------------------------------------------------------
import 'server-only'

import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export type CurrentUser = {
  id: string
  email: string | undefined
}

/**
 * Returns the logged-in user, or redirects to /login.
 * Also returns the Supabase client so callers don't need to create a second one.
 */
export async function requireUser() {
  const supabase = await createClient()
  const { data, error } = await supabase.auth.getClaims()

  if (error || !data?.claims?.sub) {
    redirect('/login') // throws: nothing after this line runs
  }

  const user: CurrentUser = {
    id: data.claims.sub,
    email: typeof data.claims.email === 'string' ? data.claims.email : undefined,
  }

  return { user, supabase }
}
