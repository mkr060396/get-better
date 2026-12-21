// -----------------------------------------------------------------------------
// WeekCard: the last 7 days in a few numbers
// -----------------------------------------------------------------------------
// A <dl> (description list) is the HTML element for "label + value" pairs, so
// screen readers read "Mood: 3.8 of 5" as belonging together.
// -----------------------------------------------------------------------------
import type { WeekSummary } from '@/lib/dashboard'
import { movementText } from '@/lib/dashboard-text'
import { FOOD_GROUPS } from '@/lib/food-groups'
import { formatNumber } from '@/lib/format'
import { MOOD_OPTIONS, nearestOption } from '@/lib/scales'

export function WeekCard({ week }: { week: WeekSummary }) {
  const mood = week.mood === null ? null : nearestOption(MOOD_OPTIONS, week.mood)

  return (
    <section aria-labelledby="week-heading" className="card">
      <h2 id="week-heading" className="text-lg font-semibold">
        Last 7 days
      </h2>
      <dl className="mt-2 divide-y divide-border">
        <Row
          emoji={mood?.emoji ?? '🙂'}
          label="Mood"
          value={mood && `${mood.label} · ${formatNumber(week.mood)} of 5`}
        />
        <Row
          emoji="🛏️"
          label="Sleep"
          value={week.sleepHours !== null && `${formatNumber(week.sleepHours)} h a night`}
        />
        <Row
          emoji="🥦"
          label="Food variety"
          value={
            week.foodGroups.length > 0 && `${week.foodGroups.length} of ${FOOD_GROUPS.length} groups`
          }
        />
        <Row emoji="🚶" label="Movement" value={movementText(week)} />
        <Row
          emoji="💧"
          label="Water"
          value={week.water !== null && `${formatNumber(week.water)} a day`}
        />
        <Row
          emoji="☕"
          label="Coffee / tea"
          value={week.caffeine !== null && `${formatNumber(week.caffeine)} a day`}
        />
        <Row
          emoji="🍷"
          label="Alcohol"
          value={week.alcohol !== null && `${formatNumber(week.alcohol)} in total`}
        />
      </dl>
    </section>
  )
}

/** `value` is falsy when nothing was logged: then we show a calm "–". */
function Row({
  emoji,
  label,
  value,
}: {
  emoji: string
  label: string
  value: string | false | null
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-2.5">
      <dt className="flex items-center gap-2 text-sm text-muted">
        <span aria-hidden="true" className="text-xl">
          {emoji}
        </span>
        {label}
      </dt>
      <dd className="text-right font-medium">
        {value || (
          <>
            <span aria-hidden="true" className="text-muted">
              –
            </span>
            <span className="sr-only">nothing logged</span>
          </>
        )}
      </dd>
    </div>
  )
}
