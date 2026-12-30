// Tests for what the habit actions accept (run with `npm test`).
import { describe, expect, it } from 'vitest'
import { HabitInputSchema, HabitStatusSchema } from '@/lib/validation/habits'

const daily = { name: 'Test', emoji: null, schedule: { kind: 'daily' } }

describe('HabitInputSchema: the schedule', () => {
  it.each([
    ['every day', { kind: 'daily' }],
    ['X times a week', { kind: 'weekly_count', timesPerWeek: 3 }],
    ['set days', { kind: 'set_days', firstDate: '2026-12-20', everyWeeks: 2 }],
  ])('accepts %s', (_name, schedule) => {
    expect(HabitInputSchema.parse({ ...daily, schedule }).schedule).toEqual(schedule)
  })

  it('drops fields that belong to another kind', () => {
    const schedule = { kind: 'daily', timesPerWeek: 3, firstDate: '2026-12-20', everyWeeks: 2 }
    expect(HabitInputSchema.parse({ ...daily, schedule }).schedule).toEqual({ kind: 'daily' })
  })

  it.each([
    ['an unknown kind', { kind: 'monthly' }],
    ['X times a week without X', { kind: 'weekly_count' }],
    ['0 times a week', { kind: 'weekly_count', timesPerWeek: 0 }],
    ['7 times a week', { kind: 'weekly_count', timesPerWeek: 7 }],
    ['set days without a date', { kind: 'set_days', firstDate: '', everyWeeks: 1 }],
    ['a date that does not exist', { kind: 'set_days', firstDate: '2026-02-31', everyWeeks: 1 }],
    ['every 13 weeks', { kind: 'set_days', firstDate: '2026-12-20', everyWeeks: 13 }],
  ])('rejects %s', (_name, schedule) => {
    expect(HabitInputSchema.safeParse({ ...daily, schedule }).success).toBe(false)
  })

  it('says what to do when the date is empty', () => {
    const schedule = { kind: 'set_days', firstDate: '', everyWeeks: 1 }
    const result = HabitInputSchema.safeParse({ ...daily, schedule })
    expect(result.error?.issues[0].message).toBe('Pick the first date')
  })
})

describe('HabitInputSchema: name and emoji', () => {
  it('needs a name', () => {
    expect(HabitInputSchema.safeParse({ ...daily, name: '   ' }).success).toBe(false)
  })

  it.each([
    ['a simple emoji', '🪴'],
    ['a flag', '🇩🇰'],
    ['a skin tone', '👍🏽'],
    ['a family', '👨‍👩‍👧'],
  ])('accepts %s', (_name, emoji) => {
    expect(HabitInputSchema.parse({ ...daily, emoji }).emoji).toBe(emoji)
  })

  it('saves an empty emoji as null', () => {
    expect(HabitInputSchema.parse({ ...daily, emoji: ' ' }).emoji).toBeNull()
  })

  it.each(['🪴🌿', 'plant'])('rejects more than one symbol: %s', (emoji) => {
    expect(HabitInputSchema.safeParse({ ...daily, emoji }).success).toBe(false)
  })
})

describe('HabitStatusSchema', () => {
  const log = { habit_id: '3f0e8a52-6c1d-4b7e-9a34-5d2c1b0f8e76', date: '2026-12-20' }

  it.each(['done', 'moved', null])('accepts %s', (status) => {
    expect(HabitStatusSchema.safeParse({ ...log, status }).success).toBe(true)
  })

  it.each([
    ['an unknown status', { ...log, status: 'missed' }],
    ['no status', log],
    ['a wrong id', { ...log, habit_id: '1', status: 'done' }],
    ['a wrong date', { ...log, date: 'today', status: 'done' }],
  ])('rejects %s', (_name, input) => {
    expect(HabitStatusSchema.safeParse(input).success).toBe(false)
  })
})
