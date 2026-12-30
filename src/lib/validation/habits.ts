// -----------------------------------------------------------------------------
// Zod schemas for habits and their logs
// -----------------------------------------------------------------------------
import { z } from 'zod'
import { DateSchema } from './day'
import { LOG_STATUSES, MAX_EVERY_WEEKS, MAX_TIMES_PER_WEEK } from '@/lib/habits'

/**
 * How many symbols do you SEE? "👨‍👩‍👧".length is 8, because a family is three emoji
 * glued together. Intl.Segmenter splits text the way people read it, so it says 1.
 */
function countSymbols(text: string): number {
  return [...new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(text)].length
}

const EmojiSchema = z
  .string()
  .trim()
  .refine((v) => v === '' || countSymbols(v) === 1, 'Use just one emoji')
  // [...v] counts the way Postgres' length() does. Same limit as in the migration.
  .refine((v) => [...v].length <= 16, 'That emoji is too long, try another one')
  .nullable()
  .transform((v) => (v ? v : null))

/**
 * discriminatedUnion: Zod looks at `kind` first, and then checks only the fields that
 * belong to it. Extra fields are dropped, so "every day" can never carry a date along.
 */
const ScheduleSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('daily') }),
  z.object({
    kind: z.literal('weekly_count'),
    timesPerWeek: z.number().int().min(1).max(MAX_TIMES_PER_WEEK),
  }),
  z.object({
    kind: z.literal('set_days'),
    // The only thing that can go wrong in the form is an empty date.
    firstDate: z.string().min(1, 'Pick the first date').pipe(DateSchema),
    everyWeeks: z.number().int().min(1).max(MAX_EVERY_WEEKS),
  }),
])

export const HabitInputSchema = z.object({
  name: z.string().trim().min(1, 'Give it a name').max(80),
  emoji: EmojiSchema,
  schedule: ScheduleSchema,
})

export type HabitInput = z.input<typeof HabitInputSchema>

/** What to log for one habit on one day. status null = remove the log. */
export const HabitStatusSchema = z.object({
  habit_id: z.uuid(),
  date: DateSchema,
  status: z.enum(LOG_STATUSES).nullable(),
})

export type HabitStatusInput = z.input<typeof HabitStatusSchema>
