// -----------------------------------------------------------------------------
// Server-side queries for habits
// -----------------------------------------------------------------------------
// The lists return null when loading failed. The page can then say so, instead of
// pretending you have no habits. (An empty list = you really have none.)
//
// RLS makes sure every query only returns the logged-in user's own rows.
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { addDays, startOfWeek } from '@/lib/dates'
import {
  HABIT_COLUMNS,
  showsOn,
  toHabit,
  toHabitLogs,
  type Habit,
  type HabitWithLogs,
} from '@/lib/habits'

type Client = SupabaseClient<Database>

/**
 * How many logs to load per habit when we need its recent history. Enough for the
 * last 7 days, and for finding the last "done" behind a long row of moves.
 */
const RECENT_LOGS = 30

/**
 * The habits that belong on the page for one day, with that week's logs.
 * Runs on every load of Today, so it only asks for the few days it needs.
 */
export async function getHabitsForDay(
  supabase: Client,
  date: string,
): Promise<HabitWithLogs[] | null> {
  const monday = startOfWeek(date) // for "1 of 3 this week"
  const dayBefore = addDays(date, -1) // was it moved from there?
  const firstDate = dayBefore < monday ? dayBefore : monday // on a Monday it's the Sunday

  const [habits, logs] = await Promise.all([
    supabase.from('habits').select(HABIT_COLUMNS).order('created_at'),
    supabase
      .from('habit_logs')
      .select('habit_id, date, status')
      .gte('date', firstDate)
      .lte('date', addDays(monday, 6)),
  ])

  if (habits.error || logs.error) {
    console.error('getHabitsForDay failed', habits.error?.message ?? logs.error?.message)
    return null
  }

  return habits.data
    .flatMap((row) => {
      const habit = toHabit(row)
      if (!habit) return []
      return [{ habit, logs: toHabitLogs(logs.data.filter((log) => log.habit_id === habit.id)) }]
    })
    .filter(({ habit, logs }) => showsOn(habit, logs, date))
}

/**
 * All habits with their newest logs, for the Habits page and the Dashboard.
 *
 * `habit_logs(...)` is an "embed": Supabase follows the foreign key and puts each
 * habit's logs inside it. The limit then counts PER HABIT. With one big list of logs,
 * a habit you do every day would push the rare ones out of it.
 */
export async function getHabitsWithRecentLogs(supabase: Client): Promise<HabitWithLogs[] | null> {
  const { data, error } = await supabase
    .from('habits')
    .select(`${HABIT_COLUMNS}, habit_logs(date, status)`)
    .order('created_at')
    .order('date', { referencedTable: 'habit_logs', ascending: false })
    .limit(RECENT_LOGS, { referencedTable: 'habit_logs' })

  if (error) {
    console.error('getHabitsWithRecentLogs failed', error.message)
    return null
  }
  return data.flatMap((row) => {
    const habit = toHabit(row)
    return habit ? [{ habit, logs: toHabitLogs(row.habit_logs) }] : []
  })
}

/** One habit by id, or null (not found, not yours because RLS hides it, or a failed query). */
export async function getHabit(supabase: Client, id: string): Promise<Habit | null> {
  const { data, error } = await supabase
    .from('habits')
    .select(HABIT_COLUMNS)
    .eq('id', id)
    .maybeSingle()
  // Without this line, a failed query would look exactly like "not found".
  if (error) console.error('getHabit failed', error.message)
  return data ? toHabit(data) : null
}
