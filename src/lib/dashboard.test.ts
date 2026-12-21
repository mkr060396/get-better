// -----------------------------------------------------------------------------
// Tests for the dashboard maths
// -----------------------------------------------------------------------------
// The happy path is easy. These tests are mostly about the messy real world:
// days with nothing, days with one tap, and 0 versus "not filled in".
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import {
  buildDayPoints,
  buildDays,
  buildTrend,
  CHART_DAYS,
  countLoggedDays,
  countValues,
  hasEnoughForChart,
  LOAD_DAYS,
  rollingAverage,
  summariseWeek,
  type EntryRow,
  weeklyTicks,
} from '@/lib/dashboard'

/** An entry where nothing is filled in, except what the test cares about. */
function entry(date: string, values: Partial<EntryRow> = {}): EntryRow {
  return {
    date,
    mood: null,
    energy: null,
    sleep_hours: null,
    sleep_quality: null,
    food_groups: null,
    caffeine_count: null,
    alcohol_units: null,
    water_glasses: null,
    energizer_note: null,
    drainer_note: null,
    note: null,
    ...values,
  }
}

describe('buildDays', () => {
  it('returns every calendar day in order, also the ones without data', () => {
    const days = buildDays([entry('2026-12-02', { mood: 4 })], [], '2026-11-30', 4)

    expect(days.map((d) => d.date)).toEqual(['2026-11-30', '2026-12-01', '2026-12-02', '2026-12-03'])
    expect(days.map((d) => d.mood)).toEqual([null, null, 4, null])
  })

  it('keeps 0 (logged as zero) apart from null (not logged)', () => {
    const [zero, empty] = buildDays(
      [entry('2026-12-01', { caffeine_count: 0 }), entry('2026-12-02')],
      [],
      '2026-12-01',
      2,
    )
    expect(zero.caffeine).toBe(0)
    expect(empty.caffeine).toBeNull()
  })

  it('adds up several exercises on the same day', () => {
    const [day] = buildDays(
      [],
      [
        { date: '2026-12-01', minutes: 20 },
        { date: '2026-12-01', minutes: 25 },
      ],
      '2026-12-01',
      1,
    )
    expect(day).toMatchObject({ sessions: 2, exerciseMinutes: 45 })
  })

  it('counts an exercise without minutes as a session with unknown minutes', () => {
    const [day] = buildDays([], [{ date: '2026-12-01', minutes: null }], '2026-12-01', 1)
    expect(day).toMatchObject({ sessions: 1, exerciseMinutes: null, sessionsWithoutMinutes: 1 })
  })

  it('never passes note text on', () => {
    const [day] = buildDays([entry('2026-12-01', { note: 'private' })], [], '2026-12-01', 1)
    expect(JSON.stringify(day)).not.toContain('private')
  })
})

describe('countLoggedDays', () => {
  const count = (entries: EntryRow[], exercises: { date: string; minutes: number | null }[] = []) =>
    countLoggedDays(buildDays(entries, exercises, '2026-12-01', 30))

  it.each([
    ['nothing at all', [], 0],
    ['a row where everything was cleared again', [entry('2026-12-01')], 0],
    ['an empty food list', [entry('2026-12-01', { food_groups: [] })], 0],
    ['one tap', [entry('2026-12-01', { mood: 1 })], 1],
    ['a counter at 0', [entry('2026-12-01', { alcohol_units: 0 })], 1],
    ['only a note', [entry('2026-12-01', { energizer_note: 'sun' })], 1],
  ])('%s', (_name, entries, expected) => {
    expect(count(entries)).toBe(expected)
  })

  it('counts a day with only an exercise', () => {
    expect(count([], [{ date: '2026-12-05', minutes: null }])).toBe(1)
  })

  it('counts a day once, even with a check-in and an exercise', () => {
    expect(count([entry('2026-12-05', { mood: 3 })], [{ date: '2026-12-05', minutes: 10 }])).toBe(1)
  })
})

describe('rollingAverage', () => {
  it('averages a day and the 6 days before it', () => {
    const result = rollingAverage([1, 2, 3, 4, 5, 6, 7, 15])
    expect(result[6]).toBe(4) // (1+2+3+4+5+6+7) / 7
    expect(result[7]).toBe(6) // the 1 has slid out, the 15 has come in
  })

  it('skips days that are not logged instead of counting them as 0', () => {
    const result = rollingAverage([2, null, 4, null, 3])
    expect(result[4]).toBe(3) // (2+4+3) / 3, not / 5
  })

  it('does count a logged 0', () => {
    expect(rollingAverage([0, 0, 3])[2]).toBe(1)
  })

  it('leaves a gap until there are 3 logged days in the window', () => {
    expect(rollingAverage([4, null, 4, 4])).toEqual([null, null, null, 4])
  })

  it('goes back to a gap when the logged days are more than a week old', () => {
    const result = rollingAverage([4, 4, 4, null, null, null, null, null])
    expect(result[6]).toBe(4) // all three are still inside the window
    expect(result[7]).toBeNull() // only two left
  })

  it('handles an empty list', () => {
    expect(rollingAverage([])).toEqual([])
  })
})

describe('buildTrend', () => {
  it('uses the 6 days before the chart for the first average, but does not show them', () => {
    // Mood is logged ONLY on the 6 days before the 30-day chart begins.
    const entries = ['01', '02', '03', '04', '05', '06'].map((d) =>
      entry(`2026-11-${d}`, { mood: 3 }),
    )
    const days = buildDays(entries, [], '2026-11-01', LOAD_DAYS)

    const trend = buildTrend(days, (day) => day.mood)

    expect(trend).toHaveLength(CHART_DAYS)
    expect(trend[0]).toEqual({ date: '2026-11-07', value: null, average: 3 })
  })
})

describe('buildDayPoints', () => {
  it('gives the last 30 days, with null where nothing was logged', () => {
    const days = buildDays([], [{ date: '2026-12-06', minutes: 20 }], '2026-11-01', LOAD_DAYS)
    const points = buildDayPoints(days, (day) => day.exerciseMinutes)

    expect(points).toHaveLength(CHART_DAYS)
    expect(points[0]).toEqual({ date: '2026-11-07', value: null })
    expect(points.at(-1)).toEqual({ date: '2026-12-06', value: 20 })
  })
})

describe('hasEnoughForChart', () => {
  it('needs 3 logged days', () => {
    expect(hasEnoughForChart(2)).toBe(false)
    expect(hasEnoughForChart(3)).toBe(true)
  })
})

describe('weeklyTicks', () => {
  it('labels today and every 7th day before it', () => {
    const points = buildDayPoints(buildDays([], [], '2026-11-01', LOAD_DAYS), () => null)
    expect(weeklyTicks(points)).toEqual([
      '2026-11-08',
      '2026-11-15',
      '2026-11-22',
      '2026-11-29',
      '2026-12-06', // the last day = today
    ])
  })

  it('handles an empty list', () => {
    expect(weeklyTicks([])).toEqual([])
  })
})

describe('countValues', () => {
  it('counts logged values, including 0, but not gaps', () => {
    const days = buildDays(
      [
        entry('2026-12-01', { water_glasses: 0 }),
        entry('2026-12-02'),
        entry('2026-12-03', { water_glasses: 4 }),
      ],
      [],
      '2026-12-01',
      5,
    )
    expect(countValues(buildTrend(days, (day) => day.water))).toBe(2)
  })
})

describe('summariseWeek', () => {
  const summarise = (
    entries: EntryRow[],
    exercises: { date: string; minutes: number | null }[] = [],
  ) => summariseWeek(buildDays(entries, exercises, '2026-12-01', 10)) // the week is 4–10 December

  it('gives null, not 0 or NaN, when nothing is logged', () => {
    expect(summarise([])).toEqual({
      mood: null,
      sleepHours: null,
      water: null,
      caffeine: null,
      alcohol: null,
      sessions: 0,
      exerciseMinutes: null,
      foodGroups: [],
    })
  })

  it('averages each field over the days where that field was logged', () => {
    const week = summarise([
      entry('2026-12-05', { mood: 2, sleep_hours: 6.5 }),
      entry('2026-12-06', { mood: 4, water_glasses: 0 }),
      entry('2026-12-07', { water_glasses: 5 }),
    ])
    expect(week).toMatchObject({ mood: 3, sleepHours: 6.5, water: 2.5, caffeine: null })
  })

  it('adds up alcohol, and keeps a logged 0 as 0', () => {
    expect(
      summarise([
        entry('2026-12-05', { alcohol_units: 2 }),
        entry('2026-12-06', { alcohol_units: 1 }),
      ]).alcohol,
    ).toBe(3)
    expect(summarise([entry('2026-12-05', { alcohol_units: 0 })]).alcohol).toBe(0)
  })

  it('only looks at the last 7 days', () => {
    const week = summarise([
      entry('2026-12-03', { mood: 1 }), // just too old
      entry('2026-12-04', { mood: 5 }), // the first day of the week
    ])
    expect(week.mood).toBe(5)
  })

  it('counts exercise without minutes as a session, but not in the minutes', () => {
    const week = summarise(
      [],
      [
        { date: '2026-12-08', minutes: 30 },
        { date: '2026-12-08', minutes: null },
        { date: '2026-12-09', minutes: null },
      ],
    )
    expect(week).toMatchObject({ sessions: 3, exerciseMinutes: 30 })
  })

  it('lists each food group once, in the same order as the check-in', () => {
    const week = summarise([
      entry('2026-12-05', { food_groups: ['fish', 'fruit'] }),
      entry('2026-12-06', { food_groups: ['fruit', 'vegetables'] }),
    ])
    expect(week.foodGroups).toEqual(['vegetables', 'fruit', 'fish'])
  })
})
