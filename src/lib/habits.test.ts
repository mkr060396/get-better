// -----------------------------------------------------------------------------
// Tests for the habit rules
// -----------------------------------------------------------------------------
// Good to read next to habits.ts: each test is a small example of one rule.
//
// Handy dates: 20 and 27 December 2026 and 3 January 2027 are Sundays.
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import {
  canMove,
  canUndoMove,
  countDoneInWeek,
  habitSummary,
  movedText,
  nextDue,
  nextDueText,
  scheduleText,
  showsOn,
  statusOn,
  toHabit,
  toHabitLogs,
  toScheduleColumns,
  weekCountText,
  withStatus,
  type Habit,
  type HabitLog,
  type HabitSchedule,
} from '@/lib/habits'

function habit(schedule: HabitSchedule, active = true): Habit {
  return { id: 'h1', name: 'Test', emoji: null, active, schedule }
}

const sundays = (everyWeeks: number): HabitSchedule => ({
  kind: 'set_days',
  firstDate: '2026-12-20',
  everyWeeks,
})

const done = (date: string): HabitLog => ({ date, status: 'done' })
const moved = (date: string): HabitLog => ({ date, status: 'moved' })

describe('showsOn: the plan', () => {
  it('shows "every day" and "X times a week" on any day', () => {
    expect(showsOn(habit({ kind: 'daily' }), [], '2026-12-23')).toBe(true)
    expect(showsOn(habit({ kind: 'weekly_count', timesPerWeek: 3 }), [], '2026-12-23')).toBe(true)
  })

  it.each([
    // [what we are checking, every N weeks, the date, expected]
    ['the first date itself', 2, '2026-12-20', true],
    ['the day after', 2, '2026-12-21', false],
    ['before the first date', 1, '2026-12-13', false],
    ['every week: the next Sunday', 1, '2026-12-27', true],
    ['every 2 weeks: not the next Sunday', 2, '2026-12-27', false],
    ['every 2 weeks: across New Year', 2, '2027-01-03', true],
    ['every 3 weeks: not after two', 3, '2027-01-03', false],
    ['every 3 weeks: after three', 3, '2027-01-10', true],
    // The clocks go forward on 28 March 2027. 14 weeks after the first date.
    ['when the clocks go forward', 2, '2027-03-28', true],
    ['the week after the clocks went forward', 1, '2027-04-04', true],
  ])('%s', (_name, everyWeeks, date, expected) => {
    expect(showsOn(habit(sundays(everyWeeks)), [], date)).toBe(expected)
  })
})

describe('showsOn: moved to the next day', () => {
  const plants = habit(sundays(2))

  it('shows on the next day, and is gone the day after that', () => {
    const logs = [moved('2026-12-20')]
    expect(showsOn(plants, logs, '2026-12-21')).toBe(true)
    expect(showsOn(plants, logs, '2026-12-22')).toBe(false)
  })

  it('can be moved twice', () => {
    const logs = [moved('2026-12-20'), moved('2026-12-21')]
    expect(showsOn(plants, logs, '2026-12-22')).toBe(true)
  })

  it('does not change the schedule', () => {
    const logs = [moved('2026-12-20'), done('2026-12-21')]
    expect(showsOn(plants, logs, '2027-01-03')).toBe(true)
    expect(showsOn(plants, logs, '2027-01-04')).toBe(false)
  })

  it('is no longer due the next day if you tick the original day after all', () => {
    // A day has one status, so ticking replaces "moved".
    expect(showsOn(plants, [done('2026-12-20')], '2026-12-21')).toBe(false)
  })
})

describe('showsOn: paused', () => {
  it('hides the habit, also when it was moved', () => {
    expect(showsOn(habit({ kind: 'daily' }, false), [], '2026-12-23')).toBe(false)
    expect(showsOn(habit(sundays(1), false), [moved('2026-12-20')], '2026-12-21')).toBe(false)
  })

  it('still shows it on days with a log', () => {
    const logs = [done('2026-12-22')]
    expect(showsOn(habit({ kind: 'daily' }, false), logs, '2026-12-22')).toBe(true)
  })
})

it('keeps a ticked day after the schedule changed', () => {
  // Done on a Wednesday, and now it's planned for Sundays.
  expect(showsOn(habit(sundays(1)), [done('2026-12-23')], '2026-12-23')).toBe(true)
})

describe('canMove', () => {
  const today = '2026-12-21'

  it.each([
    ['from today', '2026-12-21', true],
    ['from yesterday', '2026-12-20', true],
    ['not from an older day', '2026-12-19', false],
    ['not from a day in the future', '2026-12-22', false],
  ])('%s', (_name, date, expected) => {
    expect(canMove(habit(sundays(1)), date, today)).toBe(expected)
  })

  it('is only for active habits on set days', () => {
    expect(canMove(habit({ kind: 'daily' }), today, today)).toBe(false)
    expect(canMove(habit({ kind: 'weekly_count', timesPerWeek: 2 }), today, today)).toBe(false)
    expect(canMove(habit(sundays(1), false), today, today)).toBe(false)
  })
})

describe('canUndoMove', () => {
  const today = '2026-12-21'

  it.each<[string, HabitLog[], string, boolean]>([
    ['moved today', [moved('2026-12-21')], '2026-12-21', true],
    ['moved yesterday', [moved('2026-12-20')], '2026-12-20', true],
    ['moved longer ago', [moved('2026-12-19')], '2026-12-19', false],
    ['done, not moved', [done('2026-12-21')], '2026-12-21', false],
    ['nothing logged', [], '2026-12-21', false],
  ])('%s', (_name, logs, date, expected) => {
    expect(canUndoMove(logs, date, today)).toBe(expected)
  })
})

describe('withStatus (what a tap changes)', () => {
  const logs = [done('2026-12-20'), moved('2026-12-21')]

  it('replaces the status of that day, and leaves the other days alone', () => {
    expect(withStatus(logs, '2026-12-21', 'done')).toEqual([done('2026-12-20'), done('2026-12-21')])
  })

  it('adds a day that had nothing yet', () => {
    expect(withStatus(logs, '2026-12-22', 'done')).toEqual([...logs, done('2026-12-22')])
  })

  it('removes the log of that day with null, without changing the original list', () => {
    expect(withStatus(logs, '2026-12-21', null)).toEqual([done('2026-12-20')])
    expect(logs).toHaveLength(2)
  })
})

describe('nextDue', () => {
  const plants = habit(sundays(2)) // 20 December, 3 January, 17 January

  it.each<[string, HabitLog[], string, string]>([
    // [what we are checking, logs, today, expected]
    ['the first date is still ahead', [], '2026-12-01', '2026-12-20'],
    ['the first date is tomorrow', [], '2026-12-19', '2026-12-20'],
    ['it is due today', [], '2026-12-20', '2026-12-20'],
    ['done today', [done('2026-12-20')], '2026-12-20', '2027-01-03'],
    ['moved to tomorrow', [moved('2026-12-20')], '2026-12-20', '2026-12-21'],
    ['moved here from yesterday', [moved('2026-12-20')], '2026-12-21', '2026-12-21'],
    ['moved and then done', [moved('2026-12-20'), done('2026-12-21')], '2026-12-21', '2027-01-03'],
    ['not ticked on its day: just the next one', [], '2026-12-21', '2027-01-03'],
    ['the day before the next one', [], '2027-01-02', '2027-01-03'],
  ])('%s', (_name, logs, today, expected) => {
    expect(nextDue(plants, logs, today)).toBe(expected)
  })

  it('is the same day when it is moved onto its own next date', () => {
    const weekly = habit(sundays(1))
    const logs = [20, 21, 22, 23, 24, 25, 26].map((day) => moved(`2026-12-${day}`))
    expect(nextDue(weekly, logs, '2026-12-27')).toBe('2026-12-27')
    expect(nextDue(weekly, [...logs, done('2026-12-27')], '2026-12-27')).toBe('2027-01-03')
  })

  it('has no date when the habit is paused or not on set days', () => {
    expect(nextDue(habit(sundays(1), false), [], '2026-12-20')).toBeNull()
    expect(nextDue(habit({ kind: 'daily' }), [], '2026-12-20')).toBeNull()
  })
})

describe('X times a week', () => {
  // Monday 21 to Sunday 27 December, plus the days just outside that week.
  const logs = ['2026-12-20', '2026-12-21', '2026-12-24', '2026-12-27', '2026-12-28'].map(done)

  it.each([
    ['on the Monday', '2026-12-21', 3],
    ['on the Sunday', '2026-12-27', 3],
    ['the week before', '2026-12-20', 1],
    ['the week after', '2026-12-28', 1],
  ])('counts Monday to Sunday: %s', (_name, date, expected) => {
    expect(countDoneInWeek(logs, date)).toBe(expected)
  })

  it('does not count a day it was moved', () => {
    expect(countDoneInWeek([moved('2026-12-22')], '2026-12-22')).toBe(0)
  })

  it('has a text that also works for more than planned', () => {
    expect(weekCountText(1, 3)).toBe('1 of 3 this week')
    expect(weekCountText(3, 3)).toBe('3 of 3 this week')
    expect(weekCountText(4, 3)).toBe('4 this week')
  })
})

it('statusOn is null for a day without a log', () => {
  expect(statusOn([done('2026-12-20')], '2026-12-21')).toBeNull()
})

describe('between the database and the app', () => {
  const schedules: HabitSchedule[] = [
    { kind: 'daily' },
    { kind: 'weekly_count', timesPerWeek: 3 },
    { kind: 'set_days', firstDate: '2026-12-20', everyWeeks: 2 },
  ]

  it.each(schedules)('gets the same schedule back: $kind', (schedule) => {
    const row = { id: 'h1', name: 'Test', emoji: null, active: true, ...toScheduleColumns(schedule) }
    expect(toHabit(row)).toEqual(habit(schedule))
  })

  it('clears the columns of the other kinds', () => {
    expect(toScheduleColumns({ kind: 'daily' })).toEqual({
      schedule: 'daily',
      times_per_week: null,
      first_date: null,
      every_weeks: null,
    })
  })

  it('skips a row that makes no sense, instead of breaking', () => {
    const row = {
      id: 'h1',
      name: 'Test',
      emoji: null,
      active: true,
      schedule: 'set_days',
      times_per_week: null,
      first_date: null,
      every_weeks: null,
    }
    expect(toHabit(row)).toBeNull()
    expect(toHabit({ ...row, schedule: 'something_else' })).toBeNull()
    expect(toHabitLogs([{ date: '2026-12-20', status: 'something_else' }])).toEqual([])
  })
})

describe('texts', () => {
  it.each<[string, HabitSchedule]>([
    ['Every day', { kind: 'daily' }],
    ['Once a week', { kind: 'weekly_count', timesPerWeek: 1 }],
    ['3 times a week', { kind: 'weekly_count', timesPerWeek: 3 }],
    ['Every Sunday', sundays(1)],
    ['Every second Sunday', sundays(2)],
    ['Sunday, every 3 weeks', sundays(3)],
  ])('scheduleText: %s', (expected, schedule) => {
    expect(scheduleText(schedule)).toBe(expected)
  })

  it.each([
    ['2026-12-20', 'Next: today'],
    ['2026-12-19', 'Next: tomorrow'],
    ['2026-12-21', 'Next: Sun 3 Jan'],
  ])('nextDueText on %s: %s', (today, expected) => {
    expect(nextDueText(habit(sundays(2)), [], today)).toBe(expected)
  })

  it.each([
    ['2026-12-20', 'moved to tomorrow'],
    ['2026-12-19', 'moved to today'],
    ['2026-12-18', 'moved to the next day'],
  ])('movedText for %s: %s', (date, expected) => {
    expect(movedText(date, '2026-12-20')).toBe(expected)
  })

  it('nextDueText is null without a next date', () => {
    expect(nextDueText(habit({ kind: 'daily' }), [], '2026-12-20')).toBeNull()
  })
})

describe('habitSummary (the line on the Dashboard)', () => {
  const today = '2026-12-23' // 7 days = 17 to 23 December
  const daily = habit({ kind: 'daily' })
  const weekly = habit({ kind: 'weekly_count', timesPerWeek: 3 })
  const plants = habit(sundays(2))

  it.each<[string, Habit, HabitLog[], string]>([
    ['nothing at all', daily, [], 'No ticks yet'],
    ['only moved', plants, [moved('2026-12-20')], 'No ticks yet'],
    ['every day', daily, [done('2026-12-23'), done('2026-12-21')], '2 of the last 7 days'],
    ['X times a week', weekly, [done('2026-12-22')], '1 of the last 7 days'],
    ['the 7th day back counts', daily, [done('2026-12-17')], '1 of the last 7 days'],
    ['the 8th day back does not', daily, [done('2026-12-16')], 'Last done 16 Dec'],
    ['set days', plants, [done('2026-12-06'), done('2026-12-20')], 'Last done 20 Dec'],
    ['set days: today', plants, [done('2026-12-23')], 'Last done today'],
    ['set days: yesterday', plants, [done('2026-12-22')], 'Last done yesterday'],
    ['moved does not count as done', daily, [done('2026-12-22'), moved('2026-12-21')], '1 of the last 7 days'],
  ])('%s', (_name, theHabit, logs, expected) => {
    expect(habitSummary(theHabit, logs, today)).toBe(expected)
  })

  it('never uses a word that sounds like blame', () => {
    const texts = [daily, weekly, plants].flatMap((theHabit) =>
      [[], [done('2026-12-01')], [done('2026-12-22')], [moved('2026-12-22')]].flatMap((logs) => [
        habitSummary(theHabit, logs, today),
        scheduleText(theHabit.schedule),
        nextDueText(theHabit, logs, today) ?? '',
      ]),
    )
    for (const text of texts) {
      expect(text).not.toMatch(/miss|forgot|fail|should|must|streak|only|late|overdue|\b0\b/i)
    }
  })
})
