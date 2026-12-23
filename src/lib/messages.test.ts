// -----------------------------------------------------------------------------
// Tests for the gentle messages (run with `npm test`)
// -----------------------------------------------------------------------------
// We build made-up days instead of using the database. That's also the only safe
// way to test the low-mood card: the app has just one, real database.
// -----------------------------------------------------------------------------
import { describe, expect, it } from 'vitest'
import type { DashboardDay } from '@/lib/dashboard'
import { addDays } from '@/lib/dates'
import type { Medication } from '@/lib/meds'
import {
  idsShownToday,
  MESSAGE_DAYS,
  MESSAGE_KEYS,
  pickMessage,
  RULES,
  toShownMessages,
  type DoseTick,
  type MessageKey,
  type RuleData,
  type ShownMessage,
} from '@/lib/messages'

const TODAY = '2026-12-20'
/** e.g. daysAgo(1) = yesterday */
const daysAgo = (count: number) => addDays(TODAY, -count)

type NumberField = 'mood' | 'energy' | 'sleepHours' | 'water' | 'sessions'

/**
 * 14 empty days ending today, plus the values the test cares about.
 * Each list is read from the end: the LAST value is today, the one before it is
 * yesterday, and so on. null = not logged.
 */
function makeDays(values: Partial<Record<NumberField, (number | null)[]>> = {}): DashboardDay[] {
  const valueFor = (field: NumberField, ago: number) => values[field]?.at(-1 - ago) ?? null

  return Array.from({ length: MESSAGE_DAYS }, (_, index) => {
    const ago = MESSAGE_DAYS - 1 - index
    return {
      date: daysAgo(ago),
      logged: true, // no rule looks at this one
      mood: valueFor('mood', ago),
      energy: valueFor('energy', ago),
      sleepHours: valueFor('sleepHours', ago),
      water: valueFor('water', ago),
      sessions: valueFor('sessions', ago) ?? 0,
      foodGroups: null,
      caffeine: null,
      alcohol: null,
      exerciseMinutes: null,
      sessionsWithoutMinutes: 0,
    }
  })
}

function makeMed(values: Partial<Medication> = {}): Medication {
  return {
    id: 'med-1',
    name: 'Example',
    dose_by_slot: {},
    kind: 'medication',
    times_of_day: ['morning'],
    start_date: null,
    end_date: null,
    active: true,
    ...values,
  }
}

const tick = (ago: number, taken = true): DoseTick => ({
  medication_id: 'med-1',
  date: daysAgo(ago),
  taken,
})

function applies(key: MessageKey, data: Partial<RuleData>): boolean {
  return RULES[key].applies({ days: makeDays(), meds: [], doses: [], ...data })
}

describe('low_mood', () => {
  it.each<[string, (number | null)[], boolean]>([
    ['1 on the last 3 logged days', [4, 1, 1, 1], true],
    ['the same, with days in between that are not logged', [1, null, 1, null, null, 1, null], true],
    ['only 2 logged days', [1, 1], false],
    ['1, 1 and then 2', [5, 5, 1, 1, 2], false],
    ['an average of 1.4 over 5 days', [2, 1, 1, 1, 2], true],
    ['an average of 1.6 over 5 days', [2, 2, 1, 1, 2], false],
    ['a low average, but only 4 logged days', [1, 1, 2, 1], false],
    ['low before, but better now', [1, 1, 1, 3], false],
  ])('%s', (_name, mood, expected) => {
    expect(applies('low_mood', { days: makeDays({ mood }) })).toBe(expected)
  })

  it('ignores days that are more than 14 days old', () => {
    // 1 on three days, but the oldest falls outside the window.
    const old = { ...makeDays({ mood: [1] })[MESSAGE_DAYS - 1], date: daysAgo(14) }
    const days = [old, ...makeDays({ mood: [1, 1] })]
    expect(applies('low_mood', { days })).toBe(false)
  })
})

describe('short_sleep', () => {
  it.each<[string, (number | null)[], boolean]>([
    ['3 nights under 6 hours', [5.5, 5, 4], true],
    ['one of them is exactly 6 hours', [5.5, 6, 4], false],
    ['a night in between is not logged', [5, 5, null, 5], true],
    ['today is not filled in yet', [5, 5, 5, null], true],
    ['only 2 nights logged', [5, 5], false],
    ['the third night is more than 5 days ago', [5, null, null, null, 5, 5], false],
    ['0 hours is a real value', [0, 0, 0], true],
  ])('%s', (_name, sleepHours, expected) => {
    expect(applies('short_sleep', { days: makeDays({ sleepHours }) })).toBe(expected)
  })
})

describe('low_water', () => {
  it.each<[string, (number | null)[], boolean]>([
    // The last number is today, and it must not matter.
    ['3 days under 4 glasses', [3, 2, 3, 8], true],
    ['one of them is exactly 4 glasses', [3, 4, 3, 0], false],
    ['only low because of today', [3, 3, 0], false],
    ['the third day is more than 5 days before today', [3, null, null, null, 3, 3, null], false],
  ])('%s', (_name, water, expected) => {
    expect(applies('low_water', { days: makeDays({ water }) })).toBe(expected)
  })
})

describe('moved', () => {
  it.each<[string, (number | null)[], boolean]>([
    ['3 sessions on 3 days', [1, 0, 1, 0, 1], true],
    ['3 sessions on one day', [3], true],
    ['2 sessions', [1, 1], false],
    ['the third was 7 days ago, so not this week', [1, 0, 0, 0, 0, 0, 1, 1], false],
  ])('%s', (_name, sessions, expected) => {
    expect(applies('moved', { days: makeDays({ sessions }) })).toBe(expected)
  })
})

describe('mood_up', () => {
  const week = (...mood: (number | null)[]) => mood

  it.each<[string, (number | null)[], boolean]>([
    ['up by exactly 0.5', [...week(3, 3, 3, 3, 3, 3, 3), ...week(3, 4, 3, 4, null, 3, 4)], true],
    ['up by less than 0.5', [...week(3, 3, 3, 3, 3, 3, 3), ...week(3, 4, 3, 4, 3, 3, 4)], false],
    ['going down', [...week(4, 4, 4, 4, 4, 4, 4), ...week(3, 3, 3, 3, 3, 3, 3)], false],
    ['only 2 days logged last week', [...week(null, null, null, null, null, 1, 1), ...week(5, 5, 5, 5, 5, 5, 5)], false],
    ['no data', [], false],
  ])('%s', (_name, mood, expected) => {
    expect(applies('mood_up', { days: makeDays({ mood }) })).toBe(expected)
  })

  it('counts a rise of 0.5 even when the computer rounds it to a little less', () => {
    // 2 1/3 -> 2 5/6: neither fits exactly in a computer's numbers.
    const mood = [...week(2, 2, 3, null, null, null, null), ...week(3, 3, 3, 3, 3, 2, null)]
    expect(applies('mood_up', { days: makeDays({ mood }) })).toBe(true)
  })
})

describe('meds_unticked', () => {
  // Checked in every day, so only the ticks decide.
  const days = makeDays({ mood: [3, 3, 3, 3, 3] })

  it('fits when a med you normally tick has no tick for two days', () => {
    expect(applies('meds_unticked', { days, meds: [makeMed()], doses: [tick(3)] })).toBe(true)
  })

  it('sees "ticked, then unticked" as no tick', () => {
    const doses = [tick(3), tick(2, false), tick(1, false)]
    expect(applies('meds_unticked', { days, meds: [makeMed()], doses })).toBe(true)
  })

  it.each<[string, Partial<RuleData>]>([
    ['ticked yesterday', { doses: [tick(3), tick(1)] }],
    ['ticked the day before', { doses: [tick(3), tick(2)] }],
    ['a new med that was never ticked', { doses: [] }],
    ['a supplement', { meds: [makeMed({ kind: 'supplement' })] }],
    ['a med you take as needed', { meds: [makeMed({ times_of_day: ['as_needed'] })] }],
    ['a med you have stopped', { meds: [makeMed({ active: false })] }],
    ['a med that ended before yesterday', { meds: [makeMed({ end_date: daysAgo(2) })] }],
    ['a med that started yesterday', { meds: [makeMed({ start_date: daysAgo(1) })] }],
    ['no check-in yesterday', { days: makeDays({ mood: [3, 3, null, 3] }) }],
    ['no meds at all', { meds: [] }],
  ])('stays quiet: %s', (_name, data) => {
    expect(applies('meds_unticked', { days, meds: [makeMed()], doses: [tick(3)], ...data })).toBe(false)
  })
})

describe('all rules', () => {
  it.each(MESSAGE_KEYS)('%s stays quiet without any data', (key) => {
    expect(applies(key, {})).toBe(false)
    expect(applies(key, { days: [] })).toBe(false)
  })

  it.each(MESSAGE_KEYS)('%s has a text without guilt or medical advice', (key) => {
    // Words that would break the tone rules in CLAUDE.md.
    const forbidden =
      /miss|forgot|fail|should|must|need to|only|streak|too (little|few)|not enough|stop|start|dose/i
    expect(RULES[key].text).not.toMatch(forbidden)
  })
})

describe('pickMessage', () => {
  const SHORT_NIGHTS = [5, 5, 5]
  const data = (values: Parameters<typeof makeDays>[0]): RuleData => ({
    days: makeDays(values),
    meds: [],
    doses: [],
  })
  const shown = (key: MessageKey, ago: number, hidden = false): ShownMessage => ({
    key,
    shownOn: daysAgo(ago),
    hidden,
  })

  // Two rules fit here: short_sleep comes before moved in the list.
  const twoFit = data({ sleepHours: SHORT_NIGHTS, sessions: [1, 1, 1] })
  // Very low mood, and short_sleep fits too.
  const lowMood = data({ mood: [1, 1, 1], sleepHours: SHORT_NIGHTS })

  it('returns nothing when no rule fits', () => {
    expect(pickMessage(data({}), [], TODAY)).toBeNull()
  })

  it('takes the first rule in the list when several fit', () => {
    expect(pickMessage(twoFit, [], TODAY)).toEqual({
      key: 'short_sleep',
      text: RULES.short_sleep.text,
      alreadyShown: false,
    })
  })

  it('goes on to the next rule while the first one is on cooldown', () => {
    expect(pickMessage(twoFit, [shown('short_sleep', 3)], TODAY)?.key).toBe('moved')
  })

  it('stays quiet on the last day of the cooldown, and is back the day after', () => {
    const sleepOnly = data({ sleepHours: SHORT_NIGHTS })
    expect(pickMessage(sleepOnly, [shown('short_sleep', 6)], TODAY)).toBeNull()
    expect(pickMessage(sleepOnly, [shown('short_sleep', 7)], TODAY)?.key).toBe('short_sleep')
  })

  it('uses the newest time a message was shown, whatever the order', () => {
    const sleepOnly = data({ sleepHours: SHORT_NIGHTS })
    const newestFirst = [shown('short_sleep', 2), shown('short_sleep', 9)]
    const oldestFirst = [shown('short_sleep', 9), shown('short_sleep', 2)]
    expect(pickMessage(sleepOnly, newestFirst, TODAY)).toBeNull()
    expect(pickMessage(sleepOnly, oldestFirst, TODAY)).toBeNull()
  })

  it("keeps today's message, also when a rule higher up fits later that day", () => {
    const message = pickMessage(twoFit, [shown('moved', 0)], TODAY)
    expect(message).toMatchObject({ key: 'moved', alreadyShown: true })
  })

  it('shows nothing more that day once you hide it', () => {
    expect(pickMessage(twoFit, [shown('short_sleep', 0, true)], TODAY)).toBeNull()
  })

  it('counts as hidden when it is hidden on one of two devices', () => {
    const history = [shown('short_sleep', 0), shown('short_sleep', 0, true)]
    expect(pickMessage(twoFit, history, TODAY)).toBeNull()
  })

  it("drops today's message when it no longer fits, without a new one", () => {
    // Sleep was corrected, and "moved" fits. Still only one message per day.
    const corrected = data({ sleepHours: [5, 5, 8], sessions: [1, 1, 1] })
    expect(pickMessage(corrected, [shown('short_sleep', 0)], TODAY)).toBeNull()
  })

  it('puts the support card before everything else, also later the same day', () => {
    expect(pickMessage(lowMood, [], TODAY)?.key).toBe('low_mood')
    expect(pickMessage(lowMood, [shown('moved', 0)], TODAY)?.key).toBe('low_mood')
    expect(pickMessage(lowMood, [shown('moved', 0, true)], TODAY)?.key).toBe('low_mood')
  })

  it('shows no other message when the support card is hidden or on cooldown', () => {
    expect(pickMessage(lowMood, [shown('low_mood', 0, true)], TODAY)).toBeNull()
    expect(pickMessage(lowMood, [shown('low_mood', 3)], TODAY)).toBeNull()
  })

  it('still shows the support card when the history could not be loaded, but nothing else', () => {
    expect(pickMessage(lowMood, null, TODAY)?.key).toBe('low_mood')
    expect(pickMessage(twoFit, null, TODAY)).toBeNull()
  })

  it('ignores keys it does not know, e.g. from an older version', () => {
    const history = [{ key: 'old_rule', shownOn: TODAY, hidden: false }]
    expect(pickMessage(twoFit, history, TODAY)?.key).toBe('short_sleep')
  })
})

describe('toShownMessages', () => {
  it('turns a moment into a day, where 01:30 at night is still the day before', () => {
    const rows = [
      // Copenhagen is 1 hour ahead of UTC (the Z) in winter: 01:30 and 04:30.
      { rule_key: 'moved', shown_at: '2026-12-20T00:30:00Z', dismissed_at: null },
      { rule_key: 'moved', shown_at: '2026-12-20T03:30:00Z', dismissed_at: '2026-12-20T03:31:00Z' },
    ]
    expect(toShownMessages(rows, 'Europe/Copenhagen')).toEqual([
      { key: 'moved', shownOn: '2026-12-19', hidden: false },
      { key: 'moved', shownOn: '2026-12-20', hidden: true },
    ])
  })
})

describe('idsShownToday', () => {
  const row = (id: string, rule_key: MessageKey, shown_at: string) => ({ id, rule_key, shown_at })

  it("finds today's rows for one message, among other messages and days", () => {
    const rows = [
      row('today', 'moved', '2026-12-20T18:00:00Z'),
      row('today, other device', 'moved', '2026-12-20T19:00:00Z'),
      row('after midnight, still today', 'moved', '2026-12-21T00:30:00Z'),
      row('other message', 'low_mood', '2026-12-20T18:00:00Z'),
      row('yesterday', 'moved', '2026-12-19T18:00:00Z'),
      row('01:30 this morning, so yesterday', 'moved', '2026-12-20T00:30:00Z'),
    ]
    expect(idsShownToday(rows, 'moved', 'Europe/Copenhagen', TODAY)).toEqual([
      'today',
      'today, other device',
      'after midnight, still today',
    ])
  })
})
