// -----------------------------------------------------------------------------
// Server-side queries for meds (used by several pages)
// -----------------------------------------------------------------------------
import 'server-only'

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { MEDICATION_COLUMNS, toMedication, type Medication } from '@/lib/meds'
import type { SideEffectItem } from '@/components/meds/side-effects-section'

type Client = SupabaseClient<Database>

/** All meds, active first, then alphabetical. */
export async function getMedications(supabase: Client): Promise<Medication[]> {
  const { data } = await supabase
    .from('medications')
    .select(MEDICATION_COLUMNS)
    .order('active', { ascending: false })
    .order('name')
  return (data ?? []).map(toMedication)
}

/** One med by id, or null (not found, or not yours: RLS hides it). */
export async function getMedication(supabase: Client, id: string): Promise<Medication | null> {
  const { data } = await supabase
    .from('medications')
    .select(MEDICATION_COLUMNS)
    .eq('id', id)
    .maybeSingle()
  return data ? toMedication(data) : null
}

/**
 * Side-effect notes, newest first, with the linked med's name.
 * `medications(name)` is an "embed": PostgREST follows the foreign key and
 * includes the related row, like a SQL join, in one request.
 */
export async function getSideEffects(
  supabase: Client,
  options: { medicationId?: string; limit?: number } = {},
): Promise<SideEffectItem[]> {
  let query = supabase
    .from('side_effects')
    .select('id, date, severity, text, medications(name)')
    .order('date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(options.limit ?? 50)

  if (options.medicationId) query = query.eq('medication_id', options.medicationId)

  const { data } = await query
  return (data ?? []).map((row) => ({
    id: row.id,
    date: row.date,
    severity: row.severity,
    text: row.text,
    medName: row.medications?.name ?? null,
  }))
}
