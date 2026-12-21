// -----------------------------------------------------------------------------
// FoodCard: which food groups came up this week + groups per day
// -----------------------------------------------------------------------------
// About variety, not about right or wrong. Groups that didn't come up are just
// shown quieter: no "missing" list and no target to reach.
// -----------------------------------------------------------------------------
import { CHART_DAYS, countValues, hasEnoughForChart, type DayPoint } from '@/lib/dashboard'
import { FOOD_GROUPS, type FoodGroup } from '@/lib/food-groups'
import { DayBarChart } from './bar-chart'
import { NotEnoughYet } from './chart-card'

type Props = {
  /** Groups eaten at least once in the last 7 days. */
  weekGroups: FoodGroup[]
  /** Number of groups per day, for the chart. */
  points: DayPoint[]
}

export function FoodCard({ weekGroups, points }: Props) {
  return (
    <section aria-labelledby="food-heading" className="card">
      <h2 id="food-heading" className="text-lg font-semibold">
        Food variety
      </h2>

      <p className="mt-1 text-sm text-muted">
        {weekGroups.length > 0
          ? `${weekGroups.length} of ${FOOD_GROUPS.length} groups in the last 7 days`
          : 'No food logged in the last 7 days'}
      </p>
      <ul className="mt-3 flex flex-wrap gap-2">
        {FOOD_GROUPS.map((group) => {
          const cameUp = weekGroups.includes(group.value)
          return (
            <li
              key={group.value}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-sm ${
                cameUp
                  ? 'border-accent bg-accent-soft font-medium text-fg'
                  : 'border-dashed border-border text-muted'
              }`}
            >
              <span aria-hidden="true">{group.emoji}</span>
              {group.label}
              {/* The look alone says nothing to a screen reader, so say it in words */}
              <span className="sr-only">{cameUp ? ': logged' : ': not logged'}</span>
            </li>
          )
        })}
      </ul>

      <h3 className="mt-6 text-sm font-medium">Groups per day, last {CHART_DAYS} days</h3>
      {hasEnoughForChart(countValues(points)) ? (
        <div className="mt-3">
          <DayBarChart
            label="Number of food groups per day"
            points={points}
            unit={['group', 'groups']}
            max={FOOD_GROUPS.length}
            emptyText="Nothing logged"
          />
        </div>
      ) : (
        <NotEnoughYet />
      )}
    </section>
  )
}
