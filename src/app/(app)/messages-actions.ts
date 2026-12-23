'use server'
// -----------------------------------------------------------------------------
// Server Actions for the gentle messages: "it was shown" and "hide it"
// -----------------------------------------------------------------------------
// Same 3 steps as the other actions: requireUser() -> Zod -> query (+ RLS).
//
// Why is "shown" an action, and not simply saved while the page is made? Next.js
// can make a page in advance that you never open. That would start the cooldown
// for a message you never saw. So the card itself reports it, once it's on screen.
// -----------------------------------------------------------------------------
import { refresh } from 'next/cache'
import type { SupabaseClient } from '@supabase/supabase-js'
import { requireUser } from '@/lib/auth'
import { addDays, getLogicalToday } from '@/lib/dates'
import { idsShownToday, RULES, type MessageKey } from '@/lib/messages'
import { getTimezone } from '@/lib/settings'
import type { Database } from '@/lib/supabase/database.types'
import type { ActionResult } from '@/lib/validation/day'
import { MessageKeySchema } from '@/lib/validation/messages'

const FAILED: ActionResult = { ok: false, error: "Couldn't save that just now." }

/**
 * The ids of today's rows for one message. Normally none or one, but two devices can
 * have saved one each. Returns null if loading failed.
 *
 * Why load ALL recent messages, and not just ask for this one? Supabase puts filters
 * in the web address, and addresses end up in logs. "rule_key=low_mood" would say
 * something about your health there. So we only filter on time, and pick the right
 * rows here. (Saving is fine: that data isn't part of the address.)
 */
async function findShownToday(
  supabase: SupabaseClient<Database>,
  key: MessageKey,
): Promise<string[] | null> {
  const timeZone = await getTimezone(supabase)
  const today = getLogicalToday(timeZone) // with the 04:00 rule, like the rest of the app

  // From yesterday on: a bit too much, so no time zone can make us miss a row.
  const { data, error } = await supabase
    .from('messages')
    .select('id, rule_key, shown_at')
    .gte('shown_at', `${addDays(today, -1)}T00:00:00Z`)

  if (error) {
    console.error('findShownToday failed', error.message)
    return null
  }
  return idsShownToday(data, key, timeZone, today)
}

/** Remember that a message was shown today. This starts its cooldown. */
export async function markMessageShown(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = MessageKeySchema.safeParse(input)
  if (!parsed.success) return FAILED
  const { key } = parsed.data

  // Saved today already (e.g. Today was opened twice)? Then one row is enough.
  const shownToday = await findShownToday(supabase, key)
  if (shownToday === null) return FAILED
  if (shownToday.length > 0) return { ok: true, data: undefined }

  // user_id and shown_at are filled in by the database (see the first migration).
  const { error } = await supabase
    .from('messages')
    .insert({ rule_key: key, text: RULES[key].text })

  if (error) {
    console.error('markMessageShown failed', error.message)
    return FAILED
  }
  // No refresh() here: nothing on screen changes because of this.
  return { ok: true, data: undefined }
}

/** Hide a message for the rest of its cooldown. */
export async function hideMessage(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = MessageKeySchema.safeParse(input)
  if (!parsed.success) return FAILED
  const { key } = parsed.data

  const shownToday = await findShownToday(supabase, key)
  if (shownToday === null) return FAILED

  // No row yet? Then you hid the card before it was saved as shown (that takes a
  // second), or that save failed. Add a row that's hidden from the start. Without it,
  // "Hide" would do nothing, and the card would be back the next time.
  const dismissed_at = new Date().toISOString()
  const { error } =
    shownToday.length > 0
      ? await supabase.from('messages').update({ dismissed_at }).in('id', shownToday)
      : await supabase
          .from('messages')
          .insert({ rule_key: key, text: RULES[key].text, dismissed_at })

  if (error) {
    console.error('hideMessage failed', error.message)
    return FAILED
  }
  // Loads Today's data again, so the page also knows that the message is gone.
  refresh()
  return { ok: true, data: undefined }
}
