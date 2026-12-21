'use client'
// -----------------------------------------------------------------------------
// Small pieces shared by the charts, so they all look and behave the same
// -----------------------------------------------------------------------------
import type { ReactNode } from 'react'
import { weeklyTicks } from '@/lib/dashboard'
import { formatDayLabel, formatShortDate } from '@/lib/dates'

/** Same height for every chart. Reserved up front, so nothing jumps on load. */
export const CHART_HEIGHT = 180

export const CHART_MARGIN = { top: 8, right: 16, bottom: 0, left: 0 }

// Recharts draws SVG, and SVG understands our CSS variables. That's why the
// charts switch to dark mode by themselves, without any extra code.
export const AXIS_TEXT = { fill: 'var(--muted)', fontSize: 12 }

/** Shared settings for the date axis. Spread onto <XAxis>. */
export function dateAxisProps(points: { date: string }[]) {
  return {
    dataKey: 'date',
    ticks: weeklyTicks(points),
    interval: 0 as const, // show exactly the ticks above, don't skip any
    tickFormatter: formatShortDate,
    tick: AXIS_TEXT,
    tickLine: false,
    axisLine: { stroke: 'var(--border)' },
    tickMargin: 8,
  }
}

/**
 * The little box you get when you touch or hover a day, or step through the
 * chart with the arrow keys.
 *
 * role + aria-live make screen readers read it out every time the day changes.
 * Recharts' own tooltip does this, but we replace that one, so we add it back.
 * "assertive" = read the new day right away, don't finish the old one first.
 */
export function TooltipBox({ date, children }: { date: string; children: ReactNode }) {
  return (
    <div
      role="status"
      aria-live="assertive"
      className="rounded-xl border border-border bg-surface px-3 py-2 text-sm shadow-md"
    >
      <p className="text-xs text-muted">{formatDayLabel(date)}</p>
      {children}
    </div>
  )
}
