// -----------------------------------------------------------------------------
// Tests for the date helpers
// -----------------------------------------------------------------------------
// Run with `npm test`. These functions are "pure": the same input always gives
// the same output, with no database or browser needed. That makes them the
// easiest (and most valuable) code to test.
//
// getLogicalToday() takes `now` as an argument, so a test can pretend it's any
// moment in time. The times below end in "Z", which means UTC. Copenhagen is
// UTC+1 in winter and UTC+2 in summer.
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import {
  addDays,
  dayHref,
  daysBetween,
  formatShortDate,
  formatShortDayLabel,
  getLogicalToday,
  isDateString,
  relativeDayLabel,
  shouldReloadForNewDay,
  startOfWeek,
} from '@/lib/dates'

const CPH = 'Europe/Copenhagen'

describe('getLogicalToday (the 04:00 rule)', () => {
  it.each([
    // [what we are checking, the moment in UTC, the expected day]
    ['an evening check-in counts as that day', '2026-12-17T22:10:00Z', '2026-12-17'], // 23:10 local
    ['01:30 at night counts as the day before', '2026-12-18T00:30:00Z', '2026-12-17'], // 01:30 local
    ['03:59 is still the day before', '2026-12-18T02:59:00Z', '2026-12-17'],
    ['04:00 starts the new day', '2026-12-18T03:00:00Z', '2026-12-18'],
    ['summer time: 03:59 is still the day before', '2026-07-01T01:59:00Z', '2026-06-30'],
    ['summer time: 04:00 starts the new day', '2026-07-01T02:00:00Z', '2026-07-01'],
    ['New Year: 00:30 on 1 January belongs to 31 December', '2026-12-31T23:30:00Z', '2026-12-31'],
  ])('%s', (_name, now, expected) => {
    expect(getLogicalToday(CPH, new Date(now))).toBe(expected)
  })

  it('uses the time zone it is given, not the server time zone', () => {
    const now = new Date('2026-12-17T12:00:00Z')
    expect(getLogicalToday('Pacific/Auckland', now)).toBe('2026-12-17') // 01:00 on the 18th -> the 17th
    expect(getLogicalToday('America/Los_Angeles', now)).toBe('2026-12-17') // 04:00 on the 17th
  })
})

describe('shouldReloadForNewDay (is this page from an earlier day?)', () => {
  const now = Date.parse('2026-12-22T20:00:00Z')
  const minutesAgo = (minutes: number) => now - minutes * 60 * 1000

  it.each([
    ['the same day is fine', '2026-12-22', '2026-12-22', null, false],
    ['the next day: reload', '2026-12-21', '2026-12-22', null, true],
    ['into a new year: reload', '2026-12-31', '2027-01-01', null, true],
    ['just reloaded: no endless loop', '2026-12-21', '2026-12-22', minutesAgo(1), false],
    ['a while since the last try: try again', '2026-12-21', '2026-12-22', minutesAgo(5), true],
    ['a phone clock that is behind', '2026-12-22', '2026-12-21', null, false],
  ])('%s', (_name, shown, actual, lastReload, expected) => {
    expect(shouldReloadForNewDay(shown, actual, lastReload, now)).toBe(expected)
  })
})

describe('addDays', () => {
  it.each([
    ['across a month', '2026-11-30', 1, '2026-12-01'],
    ['backwards across a year', '2027-01-01', -1, '2026-12-31'],
    ['over a leap day', '2028-02-28', 1, '2028-02-29'],
    ['when the clocks go forward', '2026-03-28', 2, '2026-03-30'],
    ['when the clocks go back', '2026-10-24', 2, '2026-10-26'],
  ])('%s', (_name, date, days, expected) => {
    expect(addDays(date, days)).toBe(expected)
  })
})

describe('daysBetween', () => {
  it.each([
    ['the same day', '2026-12-23', '2026-12-23', 0],
    ['across New Year', '2026-12-30', '2027-01-02', 3],
    ['backwards', '2026-12-23', '2026-12-20', -3],
    // These days have 23 and 25 hours in Copenhagen, but must still count as one.
    ['when the clocks go forward', '2026-03-28', '2026-03-30', 2],
    ['when the clocks go back', '2026-10-24', '2026-10-26', 2],
  ])('%s', (_name, from, to, expected) => {
    expect(daysBetween(from, to)).toBe(expected)
  })
})

describe('startOfWeek (Monday)', () => {
  it.each([
    ['a Monday is its own start', '2026-12-21', '2026-12-21'],
    ['a Wednesday', '2026-12-23', '2026-12-21'],
    ['a Sunday belongs to the week before it', '2026-12-27', '2026-12-21'],
    ['across New Year', '2027-01-01', '2026-12-28'],
  ])('%s', (_name, date, expected) => {
    expect(startOfWeek(date)).toBe(expected)
  })
})

describe('isDateString', () => {
  it('accepts a real date', () => {
    expect(isDateString('2026-12-17')).toBe(true)
  })

  it.each(['2026-02-31', '2026-13-01', '17-12-2026', '2026-1-1', ''])('rejects "%s"', (value) => {
    expect(isDateString(value)).toBe(false)
  })
})

describe('links and labels', () => {
  const today = '2026-12-17'

  it('links today to "/" and other days to their own page', () => {
    expect(dayHref(today, today)).toBe('/')
    expect(dayHref('2026-12-16', today)).toBe('/day/2026-12-16')
  })

  it('has a short label for chart axes', () => {
    expect(formatShortDate('2026-12-05')).toBe('5 Dec')
  })

  it('has a short label with the weekday, without a comma', () => {
    expect(formatShortDayLabel('2027-01-03')).toBe('Sun 3 Jan')
  })

  it('says Today and Yesterday, then falls back to the date', () => {
    expect(relativeDayLabel(today, today)).toBe('Today')
    expect(relativeDayLabel('2026-12-16', today)).toBe('Yesterday')
    expect(relativeDayLabel('2026-12-15', today)).toContain('15 December')
  })
})
