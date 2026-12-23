// -----------------------------------------------------------------------------
// Gentle messages: which one (if any) does Today show?
// -----------------------------------------------------------------------------
// Everything here is a PURE function: data in, answer out. No database and no
// clock, so every rule can be tested with made-up days (see messages.test.ts).
//
// Two parts:
//   1. The RULES: "is this true for the last days?" + text + cooldown.
//   2. pickMessage(): looks at all rules AND at what was shown before, and
//      returns one message or none.
//
// Tone (hard rules): no guilt, no "missed", no numbers about what's lacking, and
// never advice about medication.
// -----------------------------------------------------------------------------
import { rollingAverage, type DashboardDay } from '@/lib/dashboard'
import { addDays, getLogicalToday, type DateString } from '@/lib/dates'
import { isScheduledOn, type Medication } from '@/lib/meds'
import type { Tables } from '@/lib/supabase/database.types'

// --- The limits: guesses, so change them freely ------------------------------

/** How many days of data the rules need, today included. */
export const MESSAGE_DAYS = 14

/** "Lately" for sleep and water. Allows a gap or two between the logged days. */
const RECENT_DAYS = 5
/** Sleep and water need this many logged days in a row that fit. */
const IN_A_ROW = 3

const SHORT_SLEEP_HOURS = 6
const LOW_WATER_GLASSES = 4
const MOOD_RISE = 0.5
const ACTIVE_SESSIONS = 3

// --- Types -------------------------------------------------------------------

/** In order of priority. The keys are saved in the database: don't rename them. */
export const MESSAGE_KEYS = [
  'low_mood',
  'meds_unticked',
  'short_sleep',
  'mood_up',
  'moved',
  'low_water',
] as const
export type MessageKey = (typeof MESSAGE_KEYS)[number]

export type DoseTick = Pick<Tables<'dose_logs'>, 'medication_id' | 'date' | 'taken'>

/** What the rules may look at. */
export type RuleData = {
  /** One item per calendar day, oldest first. The last one is today. */
  days: DashboardDay[]
  meds: Medication[]
  doses: DoseTick[]
}

type Rule = {
  text: string
  /** Shown on the 1st with 7 days of cooldown = may show again on the 8th. */
  cooldownDays: number
  applies: (data: RuleData) => boolean
}

// --- The rules ---------------------------------------------------------------

export const RULES: Record<MessageKey, Rule> = {
  low_mood: {
    text: "Things seem heavy lately 💛 You don't have to carry it alone. Talking to someone can really help.",
    cooldownDays: 7,
    applies: ({ days }) => isMoodVeryLow(days),
  },
  meds_unticked: {
    // Only about TICKING. No tick doesn't mean "not taken", and the app must never
    // suggest catching up on a dose.
    text: "Some meds haven't been ticked for a couple of days. If you took them, you can tick them off on those days 🌿",
    cooldownDays: 7,
    applies: hasUntickedMeds,
  },
  short_sleep: {
    text: 'A few short nights lately. Maybe something calm tonight 🌙',
    cooldownDays: 7,
    applies: ({ days }) => {
      // Today counts: today's sleep field is about LAST night, which is over.
      const nights = latestValues(days.slice(-RECENT_DAYS), (day) => day.sleepHours, IN_A_ROW)
      return nights !== null && nights.every((hours) => hours < SHORT_SLEEP_HOURS)
    },
  },
  mood_up: {
    text: 'Your mood has been climbing this past week 🌱',
    cooldownDays: 14,
    applies: ({ days }) => isMoodRising(days),
  },
  moved: {
    text: "You've moved 3 times or more this past week. Nice 💚",
    cooldownDays: 7,
    applies: ({ days }) => {
      const sessions = days.slice(-7).reduce((total, day) => total + day.sessions, 0)
      return sessions >= ACTIVE_SESSIONS
    },
  },
  low_water: {
    text: 'A glass of water might feel good right now 💧',
    cooldownDays: 7,
    applies: ({ days }) => {
      // slice(…, -1) leaves out today. The day isn't over, so today's number is
      // always too low.
      const glasses = latestValues(days.slice(-RECENT_DAYS - 1, -1), (day) => day.water, IN_A_ROW)
      return glasses !== null && glasses.every((count) => count < LOW_WATER_GLASSES)
    },
  },
}

/**
 * The low-mood safety net, exactly as in the brief: mood 1 on the last 3 logged
 * days, OR an average of 1.5 or less over the last 5 logged days.
 */
function isMoodVeryLow(days: DashboardDay[]): boolean {
  const recent = days.slice(-MESSAGE_DAYS)
  const lastThree = latestValues(recent, (day) => day.mood, 3)
  const lastFive = latestValues(recent, (day) => day.mood, 5)

  return (
    (lastThree !== null && lastThree.every((mood) => mood === 1)) ||
    (lastFive !== null && lastFive.reduce((total, mood) => total + mood, 0) / 5 <= 1.5)
  )
}

/** Compares the 7-day average today with the one from a week ago. */
function isMoodRising(days: DashboardDay[]): boolean {
  const averages = rollingAverage(days.map((day) => day.mood))
  // at() counts from the end: -1 is today, -8 is the same weekday last week.
  // An average is null when fewer than 3 of its 7 days have a mood.
  const now = averages.at(-1) ?? null
  const weekAgo = averages.at(-8) ?? null
  if (now === null || weekAgo === null) return false

  // Computers can't store most fractions exactly, so a rise of 0.5 can come out as
  // 0.49999999. The tiny extra number makes sure that still counts.
  return now - weekAgo >= MOOD_RISE - 1e-9
}

/**
 * Is there a medication without a tick yesterday AND the day before?
 *
 * Careful on purpose, to avoid a wrong message:
 * - Both days need a check-in. Otherwise you just didn't open the app, and that's
 *   never something to point out.
 * - The med must have been ticked before those two days. A med you just added has
 *   no ticks yet, and some people never use the ticks at all.
 */
function hasUntickedMeds({ days, meds, doses }: RuleData): boolean {
  const twoDays = days.slice(-3, -1) // the day before yesterday, and yesterday
  if (twoDays.length < 2) return false

  const checkedInBoth = twoDays.every((day) => day.mood !== null || day.energy !== null)
  if (!checkedInBoth) return false

  const [dayBefore, yesterday] = twoDays.map((day) => day.date)

  return meds.some((med) => {
    if (med.kind !== 'medication' || med.times_of_day.includes('as_needed')) return false
    if (!isScheduledOn(med, dayBefore) || !isScheduledOn(med, yesterday)) return false

    // A row with taken = false means "ticked, then unticked", so it's not a tick.
    const tickedDates = doses
      .filter((dose) => dose.medication_id === med.id && dose.taken)
      .map((dose) => dose.date)

    const usedBefore = tickedDates.some((date) => date < dayBefore)
    return usedBefore && !tickedDates.includes(dayBefore) && !tickedDates.includes(yesterday)
  })
}

/**
 * The newest `count` logged values, or null if there are fewer than that.
 * Days without a value are skipped: "not filled in" is never counted as 0.
 */
function latestValues(
  days: DashboardDay[],
  getValue: (day: DashboardDay) => number | null,
  count: number,
): number[] | null {
  const logged = days.map(getValue).filter((value) => value !== null)
  return logged.length >= count ? logged.slice(-count) : null
}

// --- Which message, if any? --------------------------------------------------

/** One time a message was shown. */
export type ShownMessage = {
  key: string
  /** The user's own day, so 01:30 at night belongs to the day before. */
  shownOn: DateString
  /** True when you tapped "Hide". */
  hidden: boolean
}

/** What the card needs. Plain data, because it's sent from the server to the browser. */
export type TodayMessage = {
  key: MessageKey
  text: string
  /** Already saved as shown today, so it doesn't have to be saved again. */
  alreadyShown: boolean
}

/** Database rows -> ShownMessage. `shown_at` is a moment in time; we need a day. */
export function toShownMessages(
  rows: Pick<Tables<'messages'>, 'rule_key' | 'shown_at' | 'dismissed_at'>[],
  timeZone: string,
): ShownMessage[] {
  return rows.map((row) => ({
    key: row.rule_key,
    shownOn: getLogicalToday(timeZone, new Date(row.shown_at)),
    hidden: row.dismissed_at !== null,
  }))
}

/** The ids of the rows that say "this message was shown today". */
export function idsShownToday(
  rows: Pick<Tables<'messages'>, 'id' | 'rule_key' | 'shown_at'>[],
  key: MessageKey,
  timeZone: string,
  today: DateString,
): string[] {
  return rows
    .filter((row) => row.rule_key === key)
    .filter((row) => getLogicalToday(timeZone, new Date(row.shown_at)) === today)
    .map((row) => row.id)
}

/**
 * The one message Today shows, or null.
 *
 * 1. Very low mood? Then it's the support card or nothing. A tip about water or
 *    sleep would feel wrong on such a day, also while the card is on cooldown.
 * 2. Was there a gentle message today already? Then it's that one or nothing: it
 *    stays until you hide it, and there's never a second one on the same day.
 * 3. Otherwise: the first rule in the list that fits and isn't on cooldown.
 *
 * `history` is null when it couldn't be loaded. Then we don't know what's on
 * cooldown, so gentle messages stay quiet. The support card shows anyway: once too
 * often is better than not at all.
 */
export function pickMessage(
  data: RuleData,
  history: ShownMessage[] | null,
  today: DateString,
): TodayMessage | null {
  if (history === null) {
    if (!RULES.low_mood.applies(data)) return null
    return { key: 'low_mood', text: RULES.low_mood.text, alreadyShown: false }
  }
  return pickWithHistory(data, history, today)
}

function pickWithHistory(
  data: RuleData,
  history: ShownMessage[],
  today: DateString,
): TodayMessage | null {
  /** Where a message is in its cycle, looking only at when it was shown. */
  function statusOf(key: MessageKey): 'ready' | 'showing' | 'hidden' | 'cooldown' {
    const shown = history.filter((item) => item.key === key)
    const shownToday = shown.filter((item) => item.shownOn === today)

    // Two devices can save the same message twice. Hidden on one = hidden.
    if (shownToday.some((item) => item.hidden)) return 'hidden'
    if (shownToday.length > 0) return 'showing'

    // 'YYYY-MM-DD' strings sort like dates, so > means "later than".
    const isResting = shown.some(
      (item) => addDays(item.shownOn, RULES[key].cooldownDays) > today,
    )
    return isResting ? 'cooldown' : 'ready'
  }

  /** The message, if its rule fits AND it's allowed to be on screen now. */
  function messageFor(key: MessageKey): TodayMessage | null {
    const status = statusOf(key)
    if (status === 'hidden' || status === 'cooldown') return null
    if (!RULES[key].applies(data)) return null
    return { key, text: RULES[key].text, alreadyShown: status === 'showing' }
  }

  // Asks the RULE, not messageFor(): during the cooldown the answer must also be
  // "no other messages".
  if (RULES.low_mood.applies(data)) return messageFor('low_mood')

  const gentleKeys = MESSAGE_KEYS.filter((key) => key !== 'low_mood')
  const usedToday = gentleKeys.filter((key) => ['showing', 'hidden'].includes(statusOf(key)))
  const candidates = usedToday.length > 0 ? usedToday : gentleKeys

  for (const key of candidates) {
    const message = messageFor(key)
    if (message) return message
  }
  return null
}
