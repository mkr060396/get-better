// -----------------------------------------------------------------------------
// Habits: which habits belong to which day?
// -----------------------------------------------------------------------------
// Everything here is a PURE function: data in, answer out. No database, no clock
// ("today" is always passed in). See habits.test.ts for examples of every rule.
//
// The idea in short:
//
//   habit      = the plan      "water the plants, every second Sunday"
//   habit log  = what happened "Sunday 3 January: done"
//
// A log has one of two statuses:
//
//   done    you ticked it that day
//   moved   not that day, show it on the NEXT day instead
//
// No log = nothing to say about that day. It's never "missed" (hard rule).
// -----------------------------------------------------------------------------
import {
  addDays,
  daysBetween,
  formatShortDate,
  formatShortDayLabel,
  startOfWeek,
  type DateString,
} from '@/lib/dates'
import type { Tables } from '@/lib/supabase/database.types'

// These lists and limits match the CHECK constraints in the habits migration.
export const SCHEDULE_KINDS = ['daily', 'weekly_count', 'set_days'] as const
export type ScheduleKind = (typeof SCHEDULE_KINDS)[number]

export const LOG_STATUSES = ['done', 'moved'] as const
export type LogStatus = (typeof LOG_STATUSES)[number]

export const MAX_TIMES_PER_WEEK = 6 // 7 would be "every day"
export const MAX_EVERY_WEEKS = 12

/** Shown when saving fails, by the server and by the browser (no connection). */
export const SAVE_FAILED = "Couldn't save that just now. Try again in a moment?"
export const HABIT_GONE = 'That habit no longer exists.'

/**
 * How often. This is a DISCRIMINATED UNION: three possible shapes, told apart by
 * `kind`. After `if (schedule.kind === 'set_days')` TypeScript knows that
 * `firstDate` exists, and it won't let you read it on the other two.
 */
export type HabitSchedule =
  | { kind: 'daily' }
  | { kind: 'weekly_count'; timesPerWeek: number }
  /** The weekday isn't saved: it's simply the weekday of `firstDate`. */
  | { kind: 'set_days'; firstDate: DateString; everyWeeks: number }

export type Habit = {
  id: string
  name: string
  emoji: string | null
  /** false = paused: hidden from Today, but the history stays. */
  active: boolean
  schedule: HabitSchedule
}

/** One day for one habit. All functions below expect the logs of ONE habit. */
export type HabitLog = { date: DateString; status: LogStatus }

/** A habit together with its own logs. How many logs depends on who loaded them. */
export type HabitWithLogs = { habit: Habit; logs: HabitLog[] }

// --- Between the database and the app -----------------------------------------
// The database has one flat row with columns that can be empty. The app uses the
// union above, where a wrong combination can't even be written. These functions
// are the only place that knows both shapes.

/** The columns we select whenever we load habits. Keep in sync with `HabitRow`. */
export const HABIT_COLUMNS =
  'id, name, emoji, active, schedule, times_per_week, first_date, every_weeks'

export type HabitRow = Pick<
  Tables<'habits'>,
  | 'id'
  | 'name'
  | 'emoji'
  | 'active'
  | 'schedule'
  | 'times_per_week'
  | 'first_date'
  | 'every_weeks'
>

/**
 * Database row -> Habit. null = the row makes no sense. The CHECK constraint should
 * make that impossible, but skipping one habit is better than breaking all of Today.
 */
export function toHabit(row: HabitRow): Habit | null {
  const schedule = toSchedule(row)
  if (!schedule) return null
  return { id: row.id, name: row.name, emoji: row.emoji, active: row.active, schedule }
}

function toSchedule(row: HabitRow): HabitSchedule | null {
  if (row.schedule === 'daily') return { kind: 'daily' }
  if (row.schedule === 'weekly_count' && row.times_per_week !== null) {
    return { kind: 'weekly_count', timesPerWeek: row.times_per_week }
  }
  if (row.schedule === 'set_days' && row.first_date !== null && row.every_weeks !== null) {
    return { kind: 'set_days', firstDate: row.first_date, everyWeeks: row.every_weeks }
  }
  return null
}

/** The other way: schedule -> columns. Unused columns are set to null on purpose, so
 *  changing a habit from "set days" to "every day" clears the old date. */
export function toScheduleColumns(
  schedule: HabitSchedule,
): Pick<HabitRow, 'schedule' | 'times_per_week' | 'first_date' | 'every_weeks'> {
  return {
    schedule: schedule.kind,
    times_per_week: schedule.kind === 'weekly_count' ? schedule.timesPerWeek : null,
    first_date: schedule.kind === 'set_days' ? schedule.firstDate : null,
    every_weeks: schedule.kind === 'set_days' ? schedule.everyWeeks : null,
  }
}

/** Log rows -> HabitLog. To TypeScript, a text column could hold anything, so check it. */
export function toHabitLogs(rows: { date: string; status: string }[]): HabitLog[] {
  return rows.flatMap(({ date, status }) =>
    status === 'done' || status === 'moved' ? [{ date, status }] : [],
  )
}

/** What was logged on this day? null = nothing. */
export function statusOn(logs: HabitLog[], date: DateString): LogStatus | null {
  return logs.find((log) => log.date === date)?.status ?? null
}

/** The same logs, but with this status on this day. null = no log that day. */
export function withStatus(
  logs: HabitLog[],
  date: DateString,
  status: LogStatus | null,
): HabitLog[] {
  const otherDays = logs.filter((log) => log.date !== date)
  return status === null ? otherDays : [...otherDays, { date, status }]
}

// --- The schedule -------------------------------------------------------------

/** Does the plan itself include this day? Says nothing about moves or pauses. */
function isPlannedOn(schedule: HabitSchedule, date: DateString): boolean {
  // "3 times a week" can be done on any day, so it's always an option.
  if (schedule.kind !== 'set_days') return true

  // Every 2 weeks = every 14 days, counted from the first date. The % gives what's
  // left over after dividing, so 0 means "exactly on one of those days".
  const daysSinceFirst = daysBetween(schedule.firstDate, date)
  return daysSinceFirst >= 0 && daysSinceFirst % (schedule.everyWeeks * 7) === 0
}

/**
 * Should this habit be on the page for `date`? Yes, if one of these is true:
 *
 *   1. the day has a log      (keeps old days right after a pause or a new schedule)
 *   2. it was moved here from the day before
 *   3. the plan says so
 */
export function showsOn(habit: Habit, logs: HabitLog[], date: DateString): boolean {
  if (statusOn(logs, date) !== null) return true
  if (!habit.active) return false
  if (statusOn(logs, addDays(date, -1)) === 'moved') return true
  return isPlannedOn(habit.schedule, date)
}

/**
 * Can you move this habit from `date` to the day after?
 * Only from today and yesterday. From an older day it would land on another day in
 * the past, where nobody would see it.
 */
export function canMove(habit: Habit, date: DateString, today: DateString): boolean {
  return habit.active && habit.schedule.kind === 'set_days' && isRecent(date, today)
}

/** Can a move be taken back? Also when the habit was paused after you moved it. */
export function canUndoMove(logs: HabitLog[], date: DateString, today: DateString): boolean {
  return statusOn(logs, date) === 'moved' && isRecent(date, today)
}

function isRecent(date: DateString, today: DateString): boolean {
  return date === today || date === addDays(today, -1)
}

/**
 * The next day this habit is waiting for you: today or later.
 * null = there's no such day, because it's paused or not on set days.
 */
export function nextDue(habit: Habit, logs: HabitLog[], today: DateString): DateString | null {
  if (!habit.active || habit.schedule.kind !== 'set_days') return null

  const tomorrow = addDays(today, 1)
  const status = statusOn(logs, today)
  if (status === 'moved') return tomorrow
  if (status === null && showsOn(habit, logs, today)) return today

  // Done today, or nothing planned today: find the first planned day from tomorrow on.
  const { firstDate, everyWeeks } = habit.schedule
  if (firstDate >= tomorrow) return firstDate

  // Count in whole rounds of N weeks from the first date, and round UP, so we land on
  // tomorrow or later. We could also try the days one by one, but this is one step.
  const daysPerRound = everyWeeks * 7
  const rounds = Math.ceil(daysBetween(firstDate, tomorrow) / daysPerRound)
  return addDays(firstDate, rounds * daysPerRound)
}

// --- X times a week -----------------------------------------------------------

/** How many days it was done in the week (Monday to Sunday) that `date` is in. */
export function countDoneInWeek(logs: HabitLog[], date: DateString): number {
  const monday = startOfWeek(date)
  const sunday = addDays(monday, 6)
  return logs.filter(
    (log) => log.status === 'done' && log.date >= monday && log.date <= sunday,
  ).length
}

/** "1 of 3 this week". More than planned? Then just "4 this week". */
export function weekCountText(count: number, timesPerWeek: number): string {
  return count > timesPerWeek ? `${count} this week` : `${count} of ${timesPerWeek} this week`
}

// --- Texts --------------------------------------------------------------------
// Hard rules for all of them: no "missed", no streaks, nothing about what's lacking.

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "Every day", "3 times a week", "Every second Sunday". */
export function scheduleText(schedule: HabitSchedule): string {
  switch (schedule.kind) {
    case 'daily':
      return 'Every day'
    case 'weekly_count':
      return schedule.timesPerWeek === 1 ? 'Once a week' : `${schedule.timesPerWeek} times a week`
    case 'set_days': {
      const weekday = WEEKDAYS[new Date(`${schedule.firstDate}T00:00:00Z`).getUTCDay()]
      if (schedule.everyWeeks === 1) return `Every ${weekday}`
      if (schedule.everyWeeks === 2) return `Every second ${weekday}`
      return `${weekday}, every ${schedule.everyWeeks} weeks`
    }
  }
}

/** Shown on a day the habit was moved away from. */
export function movedText(date: DateString, today: DateString): string {
  if (date === today) return 'moved to tomorrow'
  if (date === addDays(today, -1)) return 'moved to today'
  return 'moved to the next day'
}

/** "Next: Sun 3 Jan", or null when there's no next date. */
export function nextDueText(habit: Habit, logs: HabitLog[], today: DateString): string | null {
  const next = nextDue(habit, logs, today)
  if (next === null) return null
  if (next === today) return 'Next: today'
  if (next === addDays(today, 1)) return 'Next: tomorrow'
  return `Next: ${formatShortDayLabel(next)}`
}

/**
 * The line on the Dashboard:
 *
 *   "4 of the last 7 days"   every day, or X times a week
 *   "Last done 20 Dec"       set days, or nothing in the last 7 days
 *   "No ticks yet"
 */
export function habitSummary(habit: Habit, logs: HabitLog[], today: DateString): string {
  // Newest first, so [0] is the last time. "Moved" is not done, so it's left out.
  const doneDates = logs
    .filter((log) => log.status === 'done' && log.date <= today)
    .map((log) => log.date)
    .sort()
    .reverse()
  if (doneDates.length === 0) return 'No ticks yet'

  if (habit.schedule.kind !== 'set_days') {
    const firstDay = addDays(today, -6) // 6 days back + today = 7 days
    const count = doneDates.filter((date) => date >= firstDay).length
    // Never "0 of the last 7 days": the last time says the same in a kinder way.
    if (count > 0) return `${count} of the last 7 days`
  }

  const last = doneDates[0]
  if (last === today) return 'Last done today'
  if (last === addDays(today, -1)) return 'Last done yesterday'
  return `Last done ${formatShortDate(last)}`
}
