// -----------------------------------------------------------------------------
// HabitsCard: one line per active habit, like "4 of the last 7 days"
// -----------------------------------------------------------------------------
// The sentences come from habitSummary() in habits.ts. Paused habits aren't shown.
//
// The heading's id must be different from the one on Today: Next.js keeps hidden pages
// in the document, and an id may only be there once.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import { habitSummary, type HabitWithLogs } from '@/lib/habits'

export function HabitsCard({ items, today }: { items: HabitWithLogs[]; today: string }) {
  const active = items.filter(({ habit }) => habit.active)
  if (active.length === 0) return null

  return (
    <section aria-labelledby="dashboard-habits-heading" className="card">
      <div className="flex items-center justify-between">
        <h2 id="dashboard-habits-heading" className="text-lg font-semibold">
          Habits
        </h2>
        <Link href="/habits" className="inline-flex min-h-11 items-center text-sm text-accent">
          Manage
        </Link>
      </div>
      <ul className="mt-1 flex flex-col">
        {active.map(({ habit, logs }) => (
          <li
            key={habit.id}
            className="flex min-h-11 items-center justify-between gap-4 border-b border-border py-2 last:border-0"
          >
            <span className="min-w-0 font-medium break-words">
              {habit.emoji && <span aria-hidden="true">{habit.emoji} </span>}
              {habit.name}
            </span>
            <span className="shrink-0 text-sm text-muted">{habitSummary(habit, logs, today)}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}
