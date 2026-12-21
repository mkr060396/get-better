// -----------------------------------------------------------------------------
// Dashboard sentences: turns numbers into short, friendly text
// -----------------------------------------------------------------------------
// Why not inside the components? As plain functions they're easy to test, and
// the small cases (1 time / 2 times, no minutes) are exactly where text goes wrong.
//
// Tone: say what IS there. Never what's lacking, and never "missed".
// -----------------------------------------------------------------------------
import {
  CHART_DAYS,
  countValues,
  MIN_LOGGED_FOR_TREND,
  type TrendPoint,
  type WeekSummary,
} from '@/lib/dashboard'
import { formatNumber } from '@/lib/format'

/** A trend chart in one short sentence, e.g. "7-day average: 3.6 of 5". */
export function trendSummary(points: TrendPoint[], unit: string): string {
  // `?.` and `?? null`: an empty list has no last point, so treat it as "no average".
  const latest = points.at(-1)?.average ?? null
  return latest === null
    ? `${countValues(points)} days logged in the last ${CHART_DAYS}`
    : `7-day average: ${formatNumber(latest)} ${unit}`
}

/** Movement in the "Last 7 days" card, or null when there was none. */
export function movementText({
  sessions,
  exerciseMinutes,
}: Pick<WeekSummary, 'sessions' | 'exerciseMinutes'>): string | null {
  if (sessions === 0) return null
  const times = sessions === 1 ? 'Once' : `${sessions} times`
  // Minutes are optional when logging, so they can be missing here.
  return exerciseMinutes === null ? times : `${times} · ${exerciseMinutes} min`
}

/** e.g. "8 times in the last 30 days". Counts sessions with AND without minutes. */
export function movementSummary(sessions: number): string {
  return `${sessions} ${sessions === 1 ? 'time' : 'times'} in the last ${CHART_DAYS} days`
}

/**
 * Shown instead of the movement chart while too few days have minutes.
 * Returns null when no session lacks minutes: then the standard text fits.
 */
export function movementEmptyText(sessions: number, withoutMinutes: number): string | null {
  if (withoutMinutes === 0) return null
  return `${movementSummary(sessions)} 🌱 The bars show minutes, so they appear once ${MIN_LOGGED_FOR_TREND} days have them.`
}
