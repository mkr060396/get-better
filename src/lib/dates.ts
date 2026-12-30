// -----------------------------------------------------------------------------
// Date helpers: "which day is it?" for a health log
// -----------------------------------------------------------------------------
// Two rules make this trickier than `new Date()`:
//
// 1. The day is the user's LOCAL day (Europe/Copenhagen), not the server's.
//    Vercel servers run in UTC, so at 00:30 in Copenhagen it's still 23:30
//    "yesterday" on the server. We always convert with an explicit time zone.
//
// 2. The 04:00 rule: a check-in at 01:30 at night belongs to the evening
//    before. So before 04:00 local time, "today" is yesterday's date.
//
// Dates are passed around as plain 'YYYY-MM-DD' strings, the same format as
// Postgres `date` columns. That avoids time-zone surprises entirely: a string
// like '2026-12-17' means the same day everywhere.
// -----------------------------------------------------------------------------

/** Check-ins before this local hour count as the previous day. */
export const DAY_START_HOUR = 4

export const DEFAULT_TIMEZONE = 'Europe/Copenhagen'

/** 'YYYY-MM-DD' */
export type DateString = string

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/

/** True for a real calendar date in 'YYYY-MM-DD' form (rejects '2026-02-31'). */
export function isDateString(value: string): value is DateString {
  if (!DATE_RE.test(value)) return false
  const d = new Date(`${value}T00:00:00Z`)
  // If JS had to "roll over" an invalid date (Feb 31 -> Mar 3), it won't match.
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value
}

/**
 * The "logical" date right now for a user in `timeZone`, applying the 04:00 rule.
 * Example (Copenhagen): 17 Dec 23:10 -> '2026-12-17', 18 Dec 01:30 -> '2026-12-17'.
 */
export function getLogicalToday(timeZone: string = DEFAULT_TIMEZONE, now: Date = new Date()): DateString {
  // Intl.DateTimeFormat can tell us the date/hour in ANY time zone, with
  // daylight saving time handled for us. formatToParts splits it into pieces.
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23', // 0–23, never "24"
  }).formatToParts(now)

  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? ''
  const localDate = `${get('year')}-${get('month')}-${get('day')}`
  const localHour = Number(get('hour'))

  return localHour < DAY_START_HOUR ? addDays(localDate, -1) : localDate
}

/** Wait this long before reloading for a new day again: 5 minutes. */
const NEW_DAY_RETRY_MS = 5 * 60 * 1000

/**
 * Was this page made on an earlier day than it is now? Then it has to be loaded
 * again (see components/check-in/new-day-guard.tsx).
 *
 * Why the waiting time? The phone and the server can disagree when the phone's
 * clock is wrong. The phone says "it's tomorrow", we reload, the server answers
 * with today again, and so on: an endless loop. With a pause between two tries
 * that can't happen, and a clock that's only a few minutes off sorts itself out.
 */
export function shouldReloadForNewDay(
  shownToday: DateString,
  actualToday: DateString,
  lastReload: number | null,
  now: number,
): boolean {
  // 'YYYY-MM-DD' strings sort like dates, so <= means "the same day or earlier".
  if (actualToday <= shownToday) return false
  return lastReload === null || now - lastReload >= NEW_DAY_RETRY_MS
}

/** Add (or subtract) whole days to a 'YYYY-MM-DD' string. */
export function addDays(date: DateString, days: number): DateString {
  // Do the maths in UTC so DST changes can never shift the result by an hour.
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

/** Whole days from one date to another: '2026-12-20' to '2026-12-23' = 3. */
export function daysBetween(from: DateString, to: DateString): number {
  // Both are midnight in UTC, where every day is exactly 24 hours. In local time a
  // day can be 23 or 25 hours (when the clocks change), and this would go wrong.
  const ms = Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)
  return ms / (24 * 60 * 60 * 1000)
}

/** The Monday of the week that `date` is in. */
export function startOfWeek(date: DateString): DateString {
  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay() // 0 = Sunday, 1 = Monday, …
  // JavaScript starts the week on Sunday, we start on Monday. (weekday + 6) % 7 turns
  // that into "days since Monday": Monday 0, Tuesday 1, … Sunday 6.
  return addDays(date, -((weekday + 6) % 7))
}

/** Friendly label, e.g. 'Wednesday 17 December'. */
export function formatDayLabel(date: DateString): string {
  // timeZone: 'UTC' because the string IS the day; we don't want conversion.
  return new Intl.DateTimeFormat('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`))
}

/** Short label for chart axes, e.g. '5 Dec'. */
export function formatShortDate(date: DateString): string {
  return new Intl.DateTimeFormat('en-GB', {
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC', // same reason as in formatDayLabel
  }).format(new Date(`${date}T00:00:00Z`))
}

/** Short label with the weekday, e.g. 'Sun 3 Jan'. */
export function formatShortDayLabel(date: DateString): string {
  // Two formatters put together, because some browsers add a comma ("Sun, 3 Jan")
  // when one formatter does both.
  const weekday = new Intl.DateTimeFormat('en-GB', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  )
  return `${weekday} ${formatShortDate(date)}`
}

/** URL for a day: today is always "/", past days are "/day/YYYY-MM-DD". */
export function dayHref(date: DateString, today: DateString): string {
  return date === today ? '/' : `/day/${date}`
}

/** 'Today', 'Yesterday' or the formatted date, relative to `today`. */
export function relativeDayLabel(date: DateString, today: DateString): string {
  if (date === today) return 'Today'
  if (date === addDays(today, -1)) return 'Yesterday'
  return formatDayLabel(date)
}
