'use server'
// -----------------------------------------------------------------------------
// Server Actions: medications, dose logs ("taken"), side effects
// -----------------------------------------------------------------------------
// Same 3 steps as the day actions: requireUser() -> Zod -> query (+ RLS).
//
// `refresh()` (from next/cache) re-renders the CURRENT page on the server
// after a change, so server-loaded lists (e.g. the Meds tab) show the new
// state without a manual reload. It's not needed where the client already
// tracks the change itself (the "taken" toggles).
// -----------------------------------------------------------------------------
import { refresh } from 'next/cache'
import { requireUser } from '@/lib/auth'
import { isNotFuture } from '@/lib/settings'
import { getMedication } from '@/lib/meds-data'
import { doseFor } from '@/lib/meds'
import type { Database } from '@/lib/supabase/database.types'
import type { ActionResult } from '@/lib/validation/day'
import {
  DoseToggleSchema,
  IdSchema,
  MedicationInputSchema,
  SideEffectInputSchema,
} from '@/lib/validation/meds'
import { z } from 'zod'

const TRY_AGAIN = "Couldn't save that just now. Try again in a moment?"

/** First validation message, or a generic one. */
function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Something in there looks off.'
}

// --- Medications ------------------------------------------------------------

export async function createMedication(input: unknown): Promise<ActionResult<{ id: string }>> {
  const { supabase } = await requireUser()
  const parsed = MedicationInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }

  const { data, error } = await supabase
    .from('medications')
    .insert(parsed.data)
    .select('id')
    .single()

  if (error || !data) {
    console.error('createMedication failed', error?.message)
    return { ok: false, error: TRY_AGAIN }
  }
  return { ok: true, data }
}

export async function updateMedication(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.extend({ med: MedicationInputSchema }).safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }

  const { error } = await supabase
    .from('medications')
    .update(parsed.data.med)
    .eq('id', parsed.data.id)

  if (error) {
    console.error('updateMedication failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  return { ok: true, data: undefined }
}

/** Deactivate / reactivate. Preferred over deleting: history is kept. */
export async function setMedicationActive(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.extend({ active: z.boolean() }).safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  const { error } = await supabase
    .from('medications')
    .update({ active: parsed.data.active })
    .eq('id', parsed.data.id)

  if (error) {
    console.error('setMedicationActive failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  refresh()
  return { ok: true, data: undefined }
}

/**
 * Permanently delete a med. Its dose logs go with it (ON DELETE CASCADE);
 * linked side-effect notes are kept but unlinked (ON DELETE SET NULL).
 * The UI asks for confirmation first and suggests deactivating instead.
 */
export async function deleteMedication(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  const { error } = await supabase.from('medications').delete().eq('id', parsed.data.id)
  if (error) {
    console.error('deleteMedication failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  return { ok: true, data: undefined }
}

// --- Dose logs ("taken" toggles) ---------------------------------------------

/**
 * Tick or untick one dose. Upsert on (medication_id, date, slot), so tapping
 * twice updates the same row instead of creating duplicates. Unticking keeps
 * the row with taken = false, an explicit "not taken" rather than "unknown".
 *
 * Dose snapshot: when ticking, we copy the med's CURRENT dose for that time
 * into the log, looked up here on the server (never sent by the browser).
 * When unticking we don't send `dose` at all, and upsert only updates the
 * columns it's given, so an earlier snapshot is left as it was.
 */
export async function setDoseTaken(input: unknown): Promise<ActionResult> {
  const { user, supabase } = await requireUser()
  const parsed = DoseToggleSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }
  const { medication_id, date, slot, taken } = parsed.data

  const [allowed, med] = await Promise.all([
    isNotFuture(supabase, date),
    getMedication(supabase, medication_id),
  ])
  if (!allowed) return { ok: false, error: "That day hasn't happened yet 🙂" }
  if (!med) return { ok: false, error: 'That medication no longer exists.' }

  const row: Database['public']['Tables']['dose_logs']['Insert'] = {
    user_id: user.id,
    medication_id,
    date,
    slot,
    taken,
  }
  if (taken) row.dose = doseFor(med, slot) // snapshot only when ticking

  const { error } = await supabase
    .from('dose_logs')
    .upsert(row, { onConflict: 'medication_id,date,slot' })

  if (error) {
    console.error('setDoseTaken failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  return { ok: true, data: undefined }
}

// --- Side effects --------------------------------------------------------------

export async function addSideEffect(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = SideEffectInputSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) }
  if (!(await isNotFuture(supabase, parsed.data.date))) {
    return { ok: false, error: "That day hasn't happened yet 🙂" }
  }

  const { error } = await supabase.from('side_effects').insert(parsed.data)
  if (error) {
    console.error('addSideEffect failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  refresh()
  return { ok: true, data: undefined }
}

export async function deleteSideEffect(input: unknown): Promise<ActionResult> {
  const { supabase } = await requireUser()
  const parsed = IdSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: 'Something went wrong.' }

  const { error } = await supabase.from('side_effects').delete().eq('id', parsed.data.id)
  if (error) {
    console.error('deleteSideEffect failed', error.message)
    return { ok: false, error: TRY_AGAIN }
  }
  refresh()
  return { ok: true, data: undefined }
}
