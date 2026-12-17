// -----------------------------------------------------------------------------
// Zod schemas for medications, dose logs and side effects
// -----------------------------------------------------------------------------
import { z } from 'zod'
import { DateSchema } from './day'
import { MED_KINDS, SCHEDULED_SLOTS, SLOTS } from '@/lib/meds'

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((v) => (v ? v : null))

export const MedicationInputSchema = z
  .object({
    name: z.string().trim().min(1, 'Give it a name').max(80),
    // One optional dose text per time of day, e.g. { morning: '40 mg' }.
    // z.partialRecord: keys must be valid slots, but none are required.
    dose_by_slot: z.partialRecord(z.enum(SLOTS), optionalText(40)),
    kind: z.enum(MED_KINDS),
    // Either one or more scheduled times, or exactly ['as_needed'].
    times_of_day: z.union([
      z.array(z.enum(SCHEDULED_SLOTS)).min(1, 'Pick at least one time'),
      z.tuple([z.literal('as_needed')]),
    ]),
    start_date: DateSchema.nullable(),
    end_date: DateSchema.nullable(),
  })
  // .refine checks rules that involve more than one field.
  .refine((m) => !m.start_date || !m.end_date || m.end_date >= m.start_date, {
    message: 'The end date is before the start date',
    path: ['end_date'],
  })
  // Store times in day order, without duplicates, and keep only the doses
  // for times that are actually selected (and not empty).
  .transform((m) => {
    const times_of_day = SLOTS.filter((s) => (m.times_of_day as readonly string[]).includes(s))
    const dose_by_slot: Record<string, string> = {}
    for (const slot of times_of_day) {
      const dose = m.dose_by_slot[slot]
      if (dose) dose_by_slot[slot] = dose
    }
    return { ...m, times_of_day, dose_by_slot }
  })

export type MedicationInput = z.input<typeof MedicationInputSchema>

export const DoseToggleSchema = z.object({
  medication_id: z.uuid(),
  date: DateSchema,
  slot: z.enum(SLOTS),
  taken: z.boolean(),
})

export type DoseToggle = z.input<typeof DoseToggleSchema>

export const SideEffectInputSchema = z.object({
  date: DateSchema,
  medication_id: z.uuid().nullable(),
  severity: z.union([z.literal(1), z.literal(2), z.literal(3)]),
  text: z.string().trim().min(1, 'What did you notice?').max(1000),
})

export type SideEffectInput = z.input<typeof SideEffectInputSchema>

export const IdSchema = z.object({ id: z.uuid() })
