'use server'
// -----------------------------------------------------------------------------
// Server Actions for a day: autosave the check-in, add/remove exercise
// -----------------------------------------------------------------------------
// Every action follows the same 3 steps:
//   1. requireUser()   -> who is calling? (Server Actions are public endpoints)
//   2. Zod safeParse   -> is the input valid? (never trust the client)
//   3. Supabase query  -> RLS double-checks ownership in the database
//
// Arguments are typed `unknown` on purpose: at runtime they're whatever the
// browser sent, and typing them as trusted would be lying to ourselves.
//
// After a successful save, every action calls refresh(). Why, when the check-in
// already shows your tap? Because of the DASHBOARD:
// - Autosave waits 700 ms, so you can open the dashboard before the save is
//   done. refresh() re-renders the page you're on by then, with the new data.
// - Next.js keeps visited pages for the Back button. refresh() throws those
//   old copies away.
// It can't overwrite what you're typing: the form keeps its values in useState,
// and that only reads the server's values the first time.
// -----------------------------------------------------------------------------
import { refresh } from 'next/cache'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { isNotFuture as isAllowedDate } from '@/lib/settings'
import {
  DateSchema,
  DayEntryPatchSchema,
  ExerciseInputSchema,
  type ActionResult,
} from '@/lib/validation/day'
import type { Tables } from '@/lib/supabase/database.types'

const SaveDaySchema = z.object({ date: DateSchema, patch: DayEntryPatchSchema })

const FRIENDLY_ERROR = "Couldn't save that just now. It's kept on your phone; we'll try again."

/**
 * Autosave: insert-or-update ("upsert") the day's row with ONLY the changed fields.
 * On conflict with the existing (user_id, date) row, Postgres updates just the
 * columns we sent and leaves the rest alone.
 *
 * Returns WHEN it was saved. The page compares that with when its data was loaded,
 * to know if the data already includes this change (see lib/message-slots.ts).
 */
export async function saveDayEntry(input: unknown): Promise<ActionResult<{ savedAt: number }>> {
  const { user, supabase } = await requireUser()

  const parsed = SaveDaySchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something in that entry looks off.' }
  const { date, patch } = parsed.data

  if (!(await isAllowedDate(supabase, date))) {
    return { ok: false, error: "That day hasn't happened yet 🙂" }
  }

  const { error } = await supabase
    .from('day_entries')
    .upsert({ user_id: user.id, date, ...patch }, { onConflict: 'user_id,date' })

  if (error) {
    console.error('saveDayEntry failed', error.message) // server log only
    return { ok: false, error: FRIENDLY_ERROR }
  }
  refresh()
  return { ok: true, data: { savedAt: Date.now() } }
}

export type ExerciseRow = Pick<Tables<'exercises'>, 'id' | 'type' | 'minutes' | 'effort'>

export async function addExercise(input: unknown): Promise<ActionResult<ExerciseRow>> {
  const { supabase } = await requireUser()

  const parsed = ExerciseInputSchema.safeParse(input)
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? 'Check the exercise details.' }
  }
  if (!(await isAllowedDate(supabase, parsed.data.date))) {
    return { ok: false, error: "That day hasn't happened yet 🙂" }
  }

  // .select().single() returns the inserted row, so the client can show it
  // immediately with its real id (needed for deleting it later).
  const { data, error } = await supabase
    .from('exercises')
    .insert(parsed.data)
    .select('id, type, minutes, effort')
    .single()

  if (error || !data) {
    console.error('addExercise failed', error?.message)
    return { ok: false, error: "Couldn't add that just now. Try again in a moment?" }
  }
  refresh()
  return { ok: true, data }
}

export async function deleteExercise(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()

  const parsed = z.object({ id: z.uuid() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  // No need to filter by user_id: RLS only lets us delete our own rows.
  const { error } = await supabase.from('exercises').delete().eq('id', parsed.data.id)
  if (error) {
    console.error('deleteExercise failed', error.message)
    return { ok: false, error: "Couldn't remove that just now. Try again?" }
  }
  refresh()
  return { ok: true, data: undefined }
}
