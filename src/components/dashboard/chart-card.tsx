// -----------------------------------------------------------------------------
// ChartCard: the frame around a chart: heading, one line of text, the chart
// -----------------------------------------------------------------------------
// The line of text (`summary`) says the main thing in words. Handy when you're
// tired, and it's what makes the chart useful with a screen reader.
//
// With too little data the chart is replaced by a friendly line.
// -----------------------------------------------------------------------------
import { useId, type ReactNode } from 'react'
import { hasEnoughForChart, MIN_LOGGED_FOR_TREND } from '@/lib/dashboard'

type Props = {
  title: string
  summary: string
  /** Days with a value for THIS chart. */
  loggedDays: number
  /** Small print under the chart. */
  note?: string | null
  /** Replaces the standard "not enough yet" text, when there's more to say. */
  emptyText?: string | null
  children: ReactNode
}

export function ChartCard({ title, summary, loggedDays, note, emptyText, children }: Props) {
  const headingId = useId()

  return (
    <section aria-labelledby={headingId} className="card">
      <h2 id={headingId} className="text-lg font-semibold">
        {title}
      </h2>
      {hasEnoughForChart(loggedDays) ? (
        <>
          <p className="mt-1 text-sm text-muted">{summary}</p>
          <div className="mt-4">{children}</div>
          {note && <p className="mt-2 text-xs text-muted">{note}</p>}
        </>
      ) : (
        <NotEnoughYet text={emptyText} />
      )}
    </section>
  )
}

/** Shown instead of a chart. Says when it will appear, not what's lacking. */
export function NotEnoughYet({ text }: { text?: string | null }) {
  return (
    <p className="mt-1 text-sm text-muted">
      {text ?? `This graph grows once you have ${MIN_LOGGED_FOR_TREND} days to show 🌱`}
    </p>
  )
}
