// -----------------------------------------------------------------------------
// DashboardView: lays out all the cards. Gets the days as a prop.
// -----------------------------------------------------------------------------
// It doesn't load anything itself. Loading (page.tsx) and showing (this file)
// are kept apart, so the same view can be drawn with any list of days.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import {
  buildDayPoints,
  buildTrend,
  CHART_DAYS,
  countLoggedDays,
  countValues,
  hasEnoughForChart,
  summariseWeek,
  type DashboardDay,
} from '@/lib/dashboard'
import { movementEmptyText, movementSummary, trendSummary } from '@/lib/dashboard-text'
import { ENERGY_OPTIONS, MOOD_OPTIONS } from '@/lib/scales'
import { DayBarChart } from './bar-chart'
import { ChartCard, NotEnoughYet } from './chart-card'
import { FoodCard } from './food-card'
import { TrendChart } from './trend-chart'
import { WeekCard } from './week-card'

export function DashboardView({ days }: { days: DashboardDay[] }) {
  const chartDays = days.slice(-CHART_DAYS)
  const loggedDays = countLoggedDays(chartDays)

  if (loggedDays === 0) return <EmptyDashboard />

  const week = summariseWeek(days)

  // Built from ALL loaded days (36), so the first average on the chart is right.
  const mood = buildTrend(days, (day) => day.mood)
  const energy = buildTrend(days, (day) => day.energy)
  const sleep = buildTrend(days, (day) => day.sleepHours)

  const movement = buildDayPoints(days, (day) => day.exerciseMinutes)
  const foodGroups = buildDayPoints(days, (day) => day.foodGroups?.length ?? null)

  const anyChartReady = [mood, energy, sleep, movement].some((points) =>
    hasEnoughForChart(countValues(points)),
  )

  const sessions = total(chartDays, (day) => day.sessions)
  const withoutMinutes = total(chartDays, (day) => day.sessionsWithoutMinutes)

  // Minutes are optional when you log movement, but the bars need them. Explain
  // that, or it would look as if those sessions had disappeared.
  const movementCard = (
    <ChartCard
      title="Movement"
      summary={`${movementSummary(sessions)} · minutes per day`}
      loggedDays={countValues(movement)}
      note={withoutMinutes > 0 ? `${withoutMinutes} logged without minutes, so no bar.` : null}
      emptyText={movementEmptyText(sessions, withoutMinutes)}
    >
      <DayBarChart
        label="Minutes of movement per day"
        points={movement}
        unit={['minute', 'minutes']}
        // Not "nothing logged": there may be a session without minutes.
        emptyText="No minutes logged"
      />
    </ChartCard>
  )

  return (
    <div className="flex flex-col gap-4">
      {/* Never a streak: a gap doesn't reset anything. */}
      <p className="text-muted">
        Logged <strong className="font-semibold text-fg">{loggedDays}</strong> of the last{' '}
        {CHART_DAYS} days
      </p>

      <WeekCard week={week} />

      {anyChartReady ? (
        <>
          <ChartCard title="Mood" summary={trendSummary(mood, 'of 5')} loggedDays={countValues(mood)}>
            <TrendChart label="Mood per day" points={mood} options={MOOD_OPTIONS} />
          </ChartCard>

          <ChartCard
            title="Energy"
            summary={trendSummary(energy, 'of 5')}
            loggedDays={countValues(energy)}
          >
            <TrendChart label="Energy per day" points={energy} options={ENERGY_OPTIONS} />
          </ChartCard>

          <ChartCard
            title="Sleep"
            summary={trendSummary(sleep, 'h a night')}
            loggedDays={countValues(sleep)}
          >
            <TrendChart label="Hours of sleep per night" points={sleep} />
          </ChartCard>

          {movementCard}
        </>
      ) : (
        <>
          {/* In the first days, ONE friendly card instead of four almost empty ones.
              Movement gets its own only when there are sessions to explain. */}
          <section aria-labelledby="graphs-heading" className="card">
            <h2 id="graphs-heading" className="text-lg font-semibold">
              {withoutMinutes > 0 ? 'Mood, energy and sleep' : 'Mood, energy, sleep and movement'}
            </h2>
            <NotEnoughYet />
          </section>
          {withoutMinutes > 0 && movementCard}
        </>
      )}

      <FoodCard weekGroups={week.foodGroups} points={foodGroups} />
    </div>
  )
}

function total(days: DashboardDay[], getValue: (day: DashboardDay) => number): number {
  return days.reduce((sum, day) => sum + getValue(day), 0)
}

/**
 * Nothing logged in the last 30 days. That can be someone brand new OR someone
 * back after a break, so the text fits both ("next", not "first").
 */
function EmptyDashboard() {
  return (
    <section className="card">
      <p className="font-medium">Your next check-in will show up here 🌱</p>
      <p className="mt-1 text-sm text-muted">
        One tap is enough. Graphs appear after a few days.
      </p>
      <Link href="/" className="btn-primary mt-4 w-full">
        Go to Today
      </Link>
    </section>
  )
}
