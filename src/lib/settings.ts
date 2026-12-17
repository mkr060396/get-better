// -----------------------------------------------------------------------------
// Reading the user's settings row
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { DEFAULT_TIMEZONE, getLogicalToday } from '@/lib/dates'

/** The user's time zone (falls back to Europe/Copenhagen). */
export async function getTimezone(supabase: SupabaseClient<Database>): Promise<string> {
  // RLS means this can only ever return the logged-in user's own row.
  const { data } = await supabase.from('settings').select('timezone').maybeSingle()
  return data?.timezone ?? DEFAULT_TIMEZONE
}

/** "Today" for this user, with the 04:00 rule applied. */
export async function getUserToday(supabase: SupabaseClient<Database>): Promise<string> {
  return getLogicalToday(await getTimezone(supabase))
}

/** Backfill is allowed, future days aren't. 'YYYY-MM-DD' strings sort like dates. */
export async function isNotFuture(supabase: SupabaseClient<Database>, date: string): Promise<boolean> {
  return date <= (await getUserToday(supabase))
}
