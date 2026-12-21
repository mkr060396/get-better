'use client'
// -----------------------------------------------------------------------------
// TrendChart: a dot per logged day + a smooth 7-day average line
// -----------------------------------------------------------------------------
// Used for mood, energy and sleep.
//
// Why 'use client'? Recharts measures the width of its box and reacts to touch,
// and both only exist in the browser. The numbers are still calculated on the
// server and come in as props.
//
// How Recharts works: you give <ComposedChart> a list of objects, and each child
// says which key to draw. `dataKey="average"` draws a line through
// point.average for every point. A null value becomes a gap.
// -----------------------------------------------------------------------------
import {
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { TrendPoint } from '@/lib/dashboard'
import { formatNumber } from '@/lib/format'
import { nearestOption, type ScaleOptions } from '@/lib/scales'
import { AXIS_TEXT, CHART_HEIGHT, CHART_MARGIN, dateAxisProps, TooltipBox } from './chart-parts'

type Props = {
  /** Read aloud by screen readers when the chart gets focus. */
  label: string
  points: TrendPoint[]
  /** For 1–5 scales: shows emoji on the axis and words in the tooltip. Omitted = hours. */
  options?: ScaleOptions
}

export function TrendChart({ label, points, options }: Props) {
  return (
    <>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
        <ComposedChart data={points} margin={CHART_MARGIN} aria-label={label}>
          {/* Horizontal lines only: enough to read a value, not enough to distract */}
          <CartesianGrid vertical={false} stroke="var(--border)" />
          <XAxis {...dateAxisProps(points)} padding={{ left: 8, right: 8 }} />
          {options ? (
            <YAxis
              domain={[1, 5]}
              ticks={[1, 2, 3, 4, 5]}
              tickFormatter={(value: number) => options[value - 1].emoji}
              tick={{ fontSize: 14 }}
              tickLine={false}
              axisLine={false}
              width={32}
            />
          ) : (
            <YAxis
              // At least 4–10 h, so a normal week doesn't look like a rollercoaster.
              // Grows when a value falls outside.
              domain={([min, max]) => [
                Math.min(4, Math.floor(min)),
                Math.max(10, Math.ceil(max)),
              ]}
              allowDecimals={false}
              tickCount={4}
              tick={AXIS_TEXT}
              tickLine={false}
              axisLine={false}
              width={32}
            />
          )}
          <Tooltip
            // Recharts hides empty days by default. Keep them, so a gap says "nothing logged".
            filterNull={false}
            cursor={{ stroke: 'var(--muted)', strokeWidth: 1 }}
            isAnimationActive={false}
            content={({ active, payload }) => {
              const point = payload?.[0]?.payload as TrendPoint | undefined
              return active && point ? <TrendTooltip point={point} options={options} /> : null
            }}
          />
          {/* The average. connectNulls={false}: don't draw a line across a gap,
              because that would invent data we don't have. */}
          <Line
            dataKey="average"
            type="monotone"
            stroke="var(--accent)"
            strokeWidth={2.5}
            dot={false}
            activeDot={false}
            connectNulls={false}
            isAnimationActive={false}
          />
          {/* Single days: a line with no stroke, so only the dots are visible */}
          <Line
            dataKey="value"
            stroke="none"
            dot={{ r: 4, fill: 'var(--surface)', stroke: 'var(--accent)', strokeWidth: 1.5 }}
            activeDot={{ r: 6, fill: 'var(--accent)', stroke: 'var(--surface)', strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </ComposedChart>
      </ResponsiveContainer>
      <Legend />
    </>
  )
}

function TrendTooltip({ point, options }: { point: TrendPoint; options?: ScaleOptions }) {
  const unit = options ? '' : ' h'
  return (
    <TooltipBox date={point.date}>
      <p className="font-semibold">
        {point.value === null
          ? 'Nothing logged'
          : options
            ? `${nearestOption(options, point.value).emoji} ${nearestOption(options, point.value).label}`
            : `${formatNumber(point.value)} h`}
      </p>
      {point.average !== null && (
        <p className="text-muted">
          7-day average {formatNumber(point.average)}
          {unit}
        </p>
      )}
    </TooltipBox>
  )
}

/** Dots and line differ in SHAPE, not only colour, so colour vision doesn't matter. */
function Legend() {
  return (
    <ul className="mt-2 flex gap-4 text-xs text-muted">
      <li className="flex items-center gap-1.5">
        <span
          aria-hidden="true"
          className="size-2.5 rounded-full border-2 border-accent bg-surface"
        />
        One day
      </li>
      <li className="flex items-center gap-1.5">
        <span aria-hidden="true" className="h-0.5 w-4 rounded-full bg-accent" />
        7-day average
      </li>
    </ul>
  )
}
