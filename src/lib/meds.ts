// -----------------------------------------------------------------------------
// Medications & supplements: shared constants and small helpers
// -----------------------------------------------------------------------------
// Values match the CHECK constraints in the migrations; labels are UI-only.
//
// Reminder (hard rule from the brief): the app only TRACKS. It never suggests
// starting, stopping or changing anything. No copy in here should either.
// -----------------------------------------------------------------------------
import type { Tables } from '@/lib/supabase/database.types'

export const MED_KINDS = ['medication', 'supplement'] as const
export type MedKind = (typeof MED_KINDS)[number]

/** Scheduled times, in the order they happen during a day. */
export const SCHEDULED_SLOTS = ['morning', 'midday', 'evening', 'night'] as const
export type ScheduledSlot = (typeof SCHEDULED_SLOTS)[number]

/** All slot values, including the special 'as_needed'. */
export const SLOTS = [...SCHEDULED_SLOTS, 'as_needed'] as const
export type Slot = (typeof SLOTS)[number]

export const SLOT_LABEL: Record<Slot, string> = {
  morning: 'Morning',
  midday: 'Midday',
  evening: 'Evening',
  night: 'Night',
  as_needed: 'As needed',
}

export const SLOT_EMOJI: Record<Slot, string> = {
  morning: '🌅',
  midday: '☀️',
  evening: '🌇',
  night: '🌙',
  as_needed: '🫙',
}

export const KIND_LABEL: Record<MedKind, string> = {
  medication: 'Medication',
  supplement: 'Supplement',
}

export const SEVERITY_LABEL: Record<1 | 2 | 3, string> = {
  1: 'Mild',
  2: 'Moderate',
  3: 'Strong',
}

/** Dose text per time of day, e.g. { morning: '40 mg', midday: '20 mg' }. */
export type DoseBySlot = Partial<Record<Slot, string>>

type MedicationRow = Pick<
  Tables<'medications'>,
  'id' | 'name' | 'dose_by_slot' | 'kind' | 'times_of_day' | 'start_date' | 'end_date' | 'active'
>

/** A medication as the app uses it: same as the row, but with a typed dose map. */
export type Medication = Omit<MedicationRow, 'dose_by_slot'> & { dose_by_slot: DoseBySlot }

/** The columns we select whenever we load medications. Keep in sync with `Medication`. */
export const MEDICATION_COLUMNS =
  'id, name, dose_by_slot, kind, times_of_day, start_date, end_date, active'

/**
 * Database row -> Medication.
 * The generated type for a jsonb column is the loose `Json` (could be anything),
 * so we check the shape and keep only string values for known slots.
 */
export function toMedication(row: MedicationRow): Medication {
  const raw = row.dose_by_slot
  const dose_by_slot: DoseBySlot = {}
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const slot of SLOTS) {
      const value = raw[slot]
      if (typeof value === 'string' && value) dose_by_slot[slot] = value
    }
  }
  return { ...row, dose_by_slot }
}

/** The dose for one time of day, or null if none was entered. */
export function doseFor(med: Medication, slot: string): string | null {
  return med.dose_by_slot[slot as Slot] ?? null
}

/**
 * One-line schedule for lists:
 *   same dose every time  -> "40 mg · Morning · Midday"
 *   different doses       -> "Morning 40 mg · Midday 20 mg"
 *   no doses entered      -> "Morning · Midday"
 */
export function formatSchedule(med: Medication): string {
  const doses = med.times_of_day.map((slot) => doseFor(med, slot))
  const allSame = doses.every((d) => d === doses[0])

  if (allSame) {
    return [doses[0], formatTimes(med.times_of_day)].filter(Boolean).join(' · ')
  }
  return med.times_of_day
    .map((slot, i) => [SLOT_LABEL[slot as Slot] ?? slot, doses[i]].filter(Boolean).join(' '))
    .join(' · ')
}

/**
 * Should this med show up for `date`?
 * Active, and the date falls inside its (optional) start/end range.
 * 'YYYY-MM-DD' strings compare correctly with < and >.
 */
export function isScheduledOn(med: Medication, date: string): boolean {
  if (!med.active) return false
  if (med.start_date && date < med.start_date) return false
  if (med.end_date && date > med.end_date) return false
  return true
}

/** e.g. "Morning · Evening" or "As needed". */
export function formatTimes(times: string[]): string {
  return times.map((t) => SLOT_LABEL[t as Slot] ?? t).join(' · ')
}
