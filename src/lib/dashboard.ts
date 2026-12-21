// -----------------------------------------------------------------------------
// Dashboard maths: turns database rows into numbers the dashboard can show
// -----------------------------------------------------------------------------
// Everything here is a PURE function: data in, data out. No database, no clock,
// no React. That makes it easy to test (see dashboard.test.ts) and means the
// page itself only has to load data and draw it.
//
// The most important rule in this file:
//
//     null = not logged        0 = logged as zero
//
// "I had 0 coffees" is real data. "I didn't fill in coffee" is not. If we mixed
// them up, every empty day would drag the averages down.
// -----------------------------------------------------------------------------
import { addDays, type DateString } from '@/lib/dates'
import { FOOD_GROUPS, type FoodGroup } from '@/lib/food-groups'
import type { Tables } from '@/lib/supabase/database.types'

/** How many days the charts show. */
export const CHART_DAYS = 30

/** The average looks at a day plus the 6 days before it. */
export const AVERAGE_WINDOW = 7

/** Fewer logged days than this: no average, and no chart. One day isn't a trend. */
export const MIN_LOGGED_FOR_TREND = 3

/**
 * How many days to load. The first day on the chart needs the 6 days BEFORE it
 * for its average, so we load a bit more than we show.
 */
export const LOAD_DAYS = CHART_DAYS + AVERAGE_WINDOW - 1

/** The check-in columns we read. Any ONE of them being filled = a logged day. */
export type EntryRow = Pick<
  Tables<'day_entries'>,
  | 'date'
  | 'mood'
  | 'energy'
  | 'sleep_hours'
  | 'sleep_quality'
  | 'food_groups'
  | 'caffeine_count'
  | 'alcohol_units'
  | 'water_glasses'
  | 'energizer_note'
  | 'drainer_note'
  | 'note'
>

export type ExerciseRow = Pick<Tables<'exercises'>, 'date' | 'minutes'>

/**
 * One calendar day, ready for the dashboard.
 * Note what is NOT here: the notes. They only decide whether the day counts as
 * logged, so their text never has to be sent to the browser.
 */
export type DashboardDay = {
  date: DateString
  logged: boolean
  mood: number | null
  energy: number | null
  sleepHours: number | null
  foodGroups: string[] | null
  water: number | null
  caffeine: number | null
  alcohol: number | null
  /** Number of exercises that day, with or without minutes. */
  sessions: number
  /** Total minutes, or null when no exercise that day has minutes. */
  exerciseMinutes: number | null
  /** Minutes are optional, so some sessions can't be drawn as a bar. */
  sessionsWithoutMinutes: number
}

/** True if at least one check-in field is filled in. */
function hasAnyValue(entry: EntryRow): boolean {
  // Why not just "a row exists"? Tapping a mood and then clearing it again
  // leaves a row behind where every field is null.
  return Object.entries(entry).some(([field, value]) => {
    if (field === 'date') return false // always there, says nothing about logging
    return Array.isArray(value) ? value.length > 0 : value !== null
  })
}

/**
 * One item per calendar day, oldest first, from `firstDate` and `count` days on.
 *
 * The database only has rows for days with data. A chart needs EVERY day, or
 * 1 December and 9 December would be drawn right next to each other.
 */
export function buildDays(
  entries: EntryRow[],
  exercises: ExerciseRow[],
  firstDate: DateString,
  count: number,
): DashboardDay[] {
  // A Map gives instant lookup by date, instead of searching the list each time.
  const entryByDate = new Map(entries.map((entry) => [entry.date, entry]))

  const exercisesByDate = new Map<DateString, ExerciseRow[]>()
  for (const exercise of exercises) {
    const sameDay = exercisesByDate.get(exercise.date) ?? []
    exercisesByDate.set(exercise.date, [...sameDay, exercise])
  }

  return Array.from({ length: count }, (_, index) => {
    const date = addDays(firstDate, index)
    const entry = entryByDate.get(date)
    const dayExercises = exercisesByDate.get(date) ?? []
    const minutes = dayExercises.map((e) => e.minutes).filter((m) => m !== null)

    return {
      date,
      logged: (entry !== undefined && hasAnyValue(entry)) || dayExercises.length > 0,
      // `?? null` turns "no row" (undefined) into null, but keeps a real 0.
      mood: entry?.mood ?? null,
      energy: entry?.energy ?? null,
      // Postgres `numeric` can arrive as a string in some setups: normalise.
      sleepHours: entry?.sleep_hours == null ? null : Number(entry.sleep_hours),
      foodGroups: entry?.food_groups?.length ? entry.food_groups : null,
      water: entry?.water_glasses ?? null,
      caffeine: entry?.caffeine_count ?? null,
      alcohol: entry?.alcohol_units ?? null,
      sessions: dayExercises.length,
      exerciseMinutes: minutes.length > 0 ? sum(minutes) : null,
      sessionsWithoutMinutes: dayExercises.length - minutes.length,
    }
  })
}

/** For "Logged X of the last 30 days". Never a streak: gaps don't matter. */
export function countLoggedDays(days: DashboardDay[]): number {
  return days.filter((day) => day.logged).length
}

// --- 7-day rolling average ---------------------------------------------------

/**
 * A smoothed version of a list of daily values.
 *
 * "Rolling" = a 7-day window that slides one day at a time. For each day we
 * average that day and the 6 before it:
 *
 *   values:   3  4  -  5  2  -  4  5        (- = not logged)
 *             |______ day 7 ____|           average of 3 4 5 2 4
 *                |______ day 8 ____|        average of 4 5 2 4 5
 *
 * Single days jump up and down a lot. The average hides that noise, so you can
 * see which direction things are moving.
 *
 * Days without a value are skipped, not counted as 0. With fewer than
 * `minValues` logged days in the window the result is null (a gap in the line).
 */
export function rollingAverage(
  values: (number | null)[],
  windowSize: number = AVERAGE_WINDOW,
  minValues: number = MIN_LOGGED_FOR_TREND,
): (number | null)[] {
  return values.map((_, index) => {
    // slice() leaves out the end index, hence `index + 1` to include the day itself.
    // Math.max stops a negative start, which slice() would count from the end.
    const windowValues = values
      .slice(Math.max(0, index - windowSize + 1), index + 1)
      .filter((value) => value !== null)

    return windowValues.length >= minValues ? average(windowValues) : null
  })
}

/** One day on a chart. null = no value that day. */
export type DayPoint = { date: DateString; value: number | null }
export type TrendPoint = DayPoint & { average: number | null }

/**
 * Chart data for one metric: the daily value plus its 7-day average.
 * Give it ALL loaded days. It calculates first and cuts down to the last 30
 * afterwards, so the first days on the chart get a proper average too.
 */
export function buildTrend(
  days: DashboardDay[],
  getValue: (day: DashboardDay) => number | null,
): TrendPoint[] {
  const averages = rollingAverage(days.map(getValue))
  return days
    .map((day, index) => ({ date: day.date, value: getValue(day), average: averages[index] }))
    .slice(-CHART_DAYS)
}

/** Chart data without an average, for the bar charts. Last 30 days. */
export function buildDayPoints(
  days: DashboardDay[],
  getValue: (day: DashboardDay) => number | null,
): DayPoint[] {
  return days.slice(-CHART_DAYS).map((day) => ({ date: day.date, value: getValue(day) }))
}

/** One date label per week, counted back from today, so there's room for them. */
export function weeklyTicks(points: { date: DateString }[]): DateString[] {
  return points
    .filter((_, index) => (points.length - 1 - index) % 7 === 0)
    .map((point) => point.date)
}

/** How many days on the chart have a value. */
export function countValues(points: DayPoint[]): number {
  return points.filter((point) => point.value !== null).length
}

/** One or two dots say nothing about a trend, so charts wait for a few days. */
export function hasEnoughForChart(loggedDays: number): boolean {
  return loggedDays >= MIN_LOGGED_FOR_TREND
}

// --- Last 7 days -------------------------------------------------------------

/** Every field is null (or empty) when nothing was logged, so the UI can show "–". */
export type WeekSummary = {
  /** Averages over the days where that field was logged. */
  mood: number | null
  sleepHours: number | null
  water: number | null
  caffeine: number | null
  /** A total, because "0.4 alcohol a day" doesn't say much. */
  alcohol: number | null
  sessions: number
  exerciseMinutes: number | null
  /** The different food groups eaten at least once, in the app's usual order. */
  foodGroups: FoodGroup[]
}

/** Sums up the last 7 days of the list (today is the last one). */
export function summariseWeek(days: DashboardDay[]): WeekSummary {
  const week = days.slice(-7)

  // All logged values of one field, e.g. every mood from this week.
  const logged = (getValue: (day: DashboardDay) => number | null) =>
    week.map(getValue).filter((value) => value !== null)

  // A Set keeps each group once, however many days it was eaten.
  const eaten = new Set(week.flatMap((day) => day.foodGroups ?? []))

  return {
    mood: averageOrNull(logged((day) => day.mood)),
    sleepHours: averageOrNull(logged((day) => day.sleepHours)),
    water: averageOrNull(logged((day) => day.water)),
    caffeine: averageOrNull(logged((day) => day.caffeine)),
    alcohol: sumOrNull(logged((day) => day.alcohol)),
    sessions: sum(week.map((day) => day.sessions)),
    exerciseMinutes: sumOrNull(logged((day) => day.exerciseMinutes)),
    foodGroups: FOOD_GROUPS.map((group) => group.value).filter((value) => eaten.has(value)),
  }
}

// --- Small maths helpers -----------------------------------------------------
// The "OrNull" versions matter: the average of nothing is 0 / 0 = NaN, and the
// sum of nothing is 0. Both would be wrong on screen.

function averageOrNull(values: number[]): number | null {
  return values.length > 0 ? average(values) : null
}

function sumOrNull(values: number[]): number | null {
  return values.length > 0 ? sum(values) : null
}

function average(values: number[]): number {
  return sum(values) / values.length
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0)
}
