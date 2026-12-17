// -----------------------------------------------------------------------------
// Zod schemas for the check-in (shared by client and server)
// -----------------------------------------------------------------------------
// The SAME schema is used in two places:
// - the client builds data in this shape,
// - the Server Action re-checks it, because anything can arrive over HTTP.
// `z.infer<typeof Schema>` turns a schema into a TypeScript type, so the type
// and the runtime check can never drift apart.
//
// The limits mirror the CHECK constraints in the SQL migration. The database
// is the final guard; Zod gives friendlier errors before we get there.
// -----------------------------------------------------------------------------
import { z } from 'zod'
import { FOOD_GROUPS } from '@/lib/food-groups'
import { isDateString } from '@/lib/dates'

// .nullable() everywhere: sending `null` means "clear this field".
const scale = z.number().int().min(1).max(5).nullable()
const counter = z.number().int().min(0).max(99).nullable()

// Notes: trim whitespace; an empty string becomes null ("no note").
const note = z
  .string()
  .trim()
  .max(1000)
  .nullable()
  .transform((v) => (v ? v : null))

const foodGroupValues = FOOD_GROUPS.map((g) => g.value) as [string, ...string[]]

export const DateSchema = z.string().refine(isDateString, 'Invalid date')

/**
 * A PATCH of the day entry: only the fields that changed.
 * `.partial()` makes every key optional; `.strict()` rejects unknown keys.
 */
export const DayEntryPatchSchema = z
  .object({
    mood: scale,
    energy: scale,
    sleep_quality: scale,
    sleep_hours: z.number().min(0).max(24).multipleOf(0.5).nullable(),
    food_groups: z
      .array(z.enum(foodGroupValues))
      .max(foodGroupValues.length)
      .nullable()
      // Remove duplicates; store "nothing ticked" as null (= not logged).
      .transform((v) => (v && v.length > 0 ? [...new Set(v)] : null)),
    caffeine_count: counter,
    alcohol_units: counter,
    water_glasses: counter,
    energizer_note: note,
    drainer_note: note,
    note,
  })
  .partial()
  .strict()

// z.input = the shape BEFORE transforms (what the client sends).
export type DayEntryPatch = z.input<typeof DayEntryPatchSchema>

export const EFFORTS = ['easy', 'medium', 'hard'] as const
export type Effort = (typeof EFFORTS)[number]

export const ExerciseInputSchema = z.object({
  date: DateSchema,
  type: z.string().trim().min(1, 'What kind of exercise?').max(40),
  minutes: z.number().int().min(1).max(1440).nullable(),
  effort: z.enum(EFFORTS).nullable(),
})

export type ExerciseInput = z.input<typeof ExerciseInputSchema>

/** What Server Actions return. A plain object, so it can cross the network. */
export type ActionResult<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string }
