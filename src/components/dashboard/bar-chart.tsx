'use client'
// -----------------------------------------------------------------------------
// DayBarChart: one bar per day (movement minutes, number of food groups)
// -----------------------------------------------------------------------------
// Why bars here, but dots and a line for mood? Bars show AMOUNTS, so they must
// start at 0. Mood is a position on a scale: there is no "zero mood".
//
// A day without a value has no bar at all.
// -----------------------------------------------------------------------------
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DayPoint } from '@/lib/dashboard'
import { AXIS_TEXT, CHART_HEIGHT, CHART_MARGIN, dateAxisProps, TooltipBox } from './chart-parts'

type Props = {
  /** Read aloud by screen readers when the chart gets focus. */
  label: string
  points: DayPoint[]
  /** Word after the number in the tooltip: [one, several], e.g. ['group', 'groups']. */
  unit: [string, string]
  /** Fixed top of the axis, e.g. 8 food groups. Omitted = fits the data. */
  max?: number
  /** Tooltip for a day without a bar. */
  emptyText: string
}

// Note: functions can't be sent from a Server Component to a client one, only
// plain data. That's why `unit` is two words and not a formatting function.
export function DayBarChart({ label, points, unit, max, emptyText }: Props) {
  return (
    <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
      <BarChart data={points} margin={CHART_MARGIN} aria-label={label}>
        <CartesianGrid vertical={false} stroke="var(--border)" />
        <XAxis {...dateAxisProps(points)} />
        <YAxis
          domain={[0, max ?? 'auto']}
          allowDecimals={false}
          tickCount={max ? 5 : 4}
          tick={AXIS_TEXT}
          tickLine={false}
          axisLine={false}
          width={32}
        />
        <Tooltip
          // Recharts hides empty days by default. Keep them, so a gap says "nothing logged".
          filterNull={false}
          cursor={{ fill: 'var(--accent-soft)' }}
          isAnimationActive={false}
          content={({ active, payload, label: date }) => {
            if (!active || date === undefined) return null
            const value = payload?.[0]?.payload?.value as number | null | undefined
            return (
              <TooltipBox date={String(date)}>
                <p className="font-semibold">
                  {value == null ? emptyText : `${value} ${value === 1 ? unit[0] : unit[1]}`}
                </p>
              </TooltipBox>
            )
          }}
        />
        <Bar
          dataKey="value"
          fill="var(--accent)"
          radius={[4, 4, 0, 0]} // rounded top, flat on the baseline
          maxBarSize={24}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  )
}
