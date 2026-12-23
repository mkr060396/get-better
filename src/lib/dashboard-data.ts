// -----------------------------------------------------------------------------
// Server-side query for the dashboard
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { buildDays, LOAD_DAYS, type DashboardDay } from '@/lib/dashboard'
import { addDays } from '@/lib/dates'

/**
 * The database rows behind a range of days (both dates included). Shared with the
 * gentle messages, which handle errors differently (see messages-data.ts).
 */
export function queryDayRows(
  supabase: SupabaseClient<Database>,
  firstDate: string,
  lastDate: string,
) {
  // RLS makes sure both queries only return the logged-in user's own rows.
  return Promise.all([
    supabase
      .from('day_entries')
      .select(
        'date, mood, energy, sleep_hours, sleep_quality, food_groups, caffeine_count, alcohol_units, water_glasses, energizer_note, drainer_note, note',
      )
      .gte('date', firstDate)
      .lte('date', lastDate),
    supabase.from('exercises').select('date, minutes').gte('date', firstDate).lte('date', lastDate),
  ])
}

/**
 * The last 36 days up to and including today: 30 to show, plus 6 so the first
 * 7-day average is right. Returns null if loading failed, so the page can say
 * that instead of pretending nothing has been logged.
 */
export async function getDashboardDays(
  supabase: SupabaseClient<Database>,
  today: string,
): Promise<DashboardDay[] | null> {
  const firstDate = addDays(today, -(LOAD_DAYS - 1))
  const [entries, exercises] = await queryDayRows(supabase, firstDate, today)

  if (entries.error || exercises.error) {
    console.error('getDashboardDays failed', entries.error?.message ?? exercises.error?.message)
    return null
  }
  return buildDays(entries.data, exercises.data, firstDate, LOAD_DAYS)
}
