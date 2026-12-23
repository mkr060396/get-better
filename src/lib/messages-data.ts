// -----------------------------------------------------------------------------
// Server-side queries for the gentle messages
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { buildDays } from '@/lib/dashboard'
import { queryDayRows } from '@/lib/dashboard-data'
import { addDays } from '@/lib/dates'
import {
  MESSAGE_DAYS,
  RULES,
  toShownMessages,
  type RuleData,
  type ShownMessage,
} from '@/lib/messages'

/** Older history can't matter: every cooldown is over by then. */
const LONGEST_COOLDOWN = Math.max(...Object.values(RULES).map((rule) => rule.cooldownDays))

export type MessageData = {
  /** When we STARTED loading: a change saved before this moment is included. */
  loadedAt: number
  /**
   * Everything pickMessage() needs, except the meds: Today has loaded those already.
   * null = the check-ins couldn't be loaded, so there's no message.
   */
  input: (Omit<RuleData, 'meds'> & { history: ShownMessage[] | null }) | null
}

/**
 * If something fails to load, we go on with what we have. The support card only
 * needs the check-ins, so nothing else may stand in its way:
 *
 *   no exercises or ticks  ->  empty lists. The rules that use them stay quiet.
 *   no history             ->  null. pickMessage() then only allows the support card.
 *   no check-ins           ->  no message at all.
 */
export async function getMessageData(
  supabase: SupabaseClient<Database>,
  today: string,
  timeZone: string,
): Promise<MessageData> {
  const loadedAt = Date.now() // before the queries, see MessageData
  const firstDate = addDays(today, -(MESSAGE_DAYS - 1))
  // One extra day, because this compares with midnight in UTC and our days start
  // at 04:00 in the user's time zone. Loading slightly too much is harmless.
  const historyStart = `${addDays(today, -(LONGEST_COOLDOWN + 1))}T00:00:00Z`

  // RLS makes sure these only return the logged-in user's own rows.
  const [[entries, exercises], doses, messages] = await Promise.all([
    queryDayRows(supabase, firstDate, today),
    supabase
      .from('dose_logs')
      .select('medication_id, date, taken')
      .gte('date', firstDate)
      .lte('date', today),
    supabase
      .from('messages')
      .select('rule_key, shown_at, dismissed_at')
      .gte('shown_at', historyStart),
  ])

  for (const { error } of [entries, exercises, doses, messages]) {
    // Only the database's own error text. Never which message it was about.
    if (error) console.error('getMessageData failed', error.message)
  }
  if (entries.error) return { loadedAt, input: null }

  return {
    loadedAt,
    input: {
      days: buildDays(entries.data, exercises.data ?? [], firstDate, MESSAGE_DAYS),
      doses: doses.data ?? [],
      history: messages.data && toShownMessages(messages.data, timeZone),
    },
  }
}
