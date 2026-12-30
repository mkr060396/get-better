'use server'
// -----------------------------------------------------------------------------
// Server Actions: create, change, pause and delete habits, and tick them
// -----------------------------------------------------------------------------
// Same 3 steps as everywhere: requireUser() -> Zod -> query (+ RLS).
//
// refresh() renders the page you're on again with the new data, and throws away the
// copies Next.js keeps for the Back button. The Today card depends on it: see the
// note about useOptimistic in habits-today-card.tsx.
// -----------------------------------------------------------------------------
import { refresh } from 'next/cache'
import { redirect, RedirectType } from 'next/navigation'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { canMove, HABIT_GONE, SAVE_FAILED, toScheduleColumns } from '@/lib/habits'
import { getHabit } from '@/lib/habits-data'
import { getUserToday } from '@/lib/settings'
import type { ActionResult } from '@/lib/validation/day'
import { HabitInputSchema, HabitStatusSchema } from '@/lib/validation/habits'
import { IdSchema } from '@/lib/validation/meds'

const WENT_WRONG = 'Something went wrong.'

/** Postgres' code for "this points to a row that doesn't exist" (a foreign key). */
const FOREIGN_KEY_VIOLATION = '23503'

/** First validation message, or a generic one. */
function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Something in there looks off.'
}

// --- The habits themselves ----------------------------------------------------

export async function createHabit(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = HabitInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }
  const { name, emoji, schedule } = parsed.data

  const { error } = await supabase
    .from('habits')
    .insert({ name, emoji, ...toScheduleColumns(schedule) })

  if (error) {
    console.error('createHabit failed', error.message)
    return { ok: false, error: SAVE_FAILED }
  }
  refresh()
  return { ok: true, data: undefined }
}

export async function updateHabit(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.extend({ habit: HabitInputSchema }).safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }
  const { name, emoji, schedule } = parsed.data.habit

  // Changing 0 rows is not an error to the database. select() returns the changed rows,
  // so we can see if the habit was still there (it may be deleted on another device).
  const { data, error } = await supabase
    .from('habits')
    .update({ name, emoji, ...toScheduleColumns(schedule) })
    .eq('id', parsed.data.id)
    .select('id')

  if (error) {
    console.error('updateHabit failed', error.message)
    return { ok: false, error: SAVE_FAILED }
  }
  if (data.length === 0) return { ok: false, error: HABIT_GONE }
  refresh()
  return { ok: true, data: undefined }
}

/** Pause / resume. Preferred over deleting: the history is kept. */
export async function setHabitActive(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.extend({ active: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: WENT_WRONG }

  const { data, error } = await supabase
    .from('habits')
    .update({ active: parsed.data.active })
    .eq('id', parsed.data.id)
    .select('id')

  if (error) {
    console.error('setHabitActive failed', error.message)
    return { ok: false, error: SAVE_FAILED }
  }
  if (data.length === 0) return { ok: false, error: HABIT_GONE }
  refresh()
  return { ok: true, data: undefined }
}

/**
 * Delete a habit for good. Its logs go with it (ON DELETE CASCADE).
 * Only returns when something went wrong. On success it sends you to the list.
 */
export async function deleteHabit(input: unknown): Promise<{ ok: false; error: string }> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: WENT_WRONG }

  const { error } = await supabase.from('habits').delete().eq('id', parsed.data.id)
  if (error) {
    console.error('deleteHabit failed', error.message)
    return { ok: false, error: SAVE_FAILED }
  }
  // refresh() throws away the pages kept for the Back button, or you could go back to a
  // habit that's gone. The redirect belongs in the same answer: with refresh() alone, the
  // page you're on would load again and say "not found". `replace` = the deleted
  // habit's page is taken out of the history too.
  refresh()
  redirect('/habits', RedirectType.replace)
}

// --- One habit on one day -------------------------------------------------------

/**
 * Tick ('done'), move to the next day ('moved'), or take either back (null).
 *
 * There's at most one row per habit per day, so ticking a moved habit replaces the
 * move. That's also what makes it disappear from the next day again.
 */
export async function setHabitStatus(input: unknown): Promise<ActionResult> {
  const { user, supabase } = await requireUser()
  const parsed = HabitStatusSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: WENT_WRONG }
  const { habit_id, date, status } = parsed.data

  const today = await getUserToday(supabase)
  if (date > today) return { ok: false, error: "That day hasn't happened yet 🙂" }

  if (status === 'moved') {
    // The button is only there when moving makes sense, but the server can't trust
    // that: anything can be sent to it. So the same rule is checked again here.
    const habit = await getHabit(supabase, habit_id)
    if (!habit || !canMove(habit, date, today)) {
      refresh() // the page showed something outdated, so give it the current habits
      return { ok: false, error: "That one can't be moved from this day." }
    }
  }

  const { error } =
    status === null
      ? await supabase.from('habit_logs').delete().eq('habit_id', habit_id).eq('date', date)
      : // Upsert = insert, or update the row if this habit already has one that day.
        await supabase
          .from('habit_logs')
          .upsert({ user_id: user.id, habit_id, date, status }, { onConflict: 'habit_id,date' })

  if (error) {
    if (error.code === FOREIGN_KEY_VIOLATION) {
      refresh() // deleted on another device: this takes it off the page here too
      return { ok: false, error: HABIT_GONE }
    }
    console.error('setHabitStatus failed', error.message)
    return { ok: false, error: SAVE_FAILED }
  }
  refresh()
  return { ok: true, data: undefined }
}
