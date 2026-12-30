// -----------------------------------------------------------------------------
// Habits tab (/habits): all your habits, and when they're next due
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { nextDueText, scheduleText, type HabitWithLogs } from '@/lib/habits'
import { getHabitsWithRecentLogs } from '@/lib/habits-data'
import { getUserToday } from '@/lib/settings'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Habits' }

export default function HabitsPage() {
  return (
    <>
      <PageHeader title="Habits" subtitle="Small things you'd like to do now and then." />
      <Suspense fallback={<CardSkeleton />}>
        <HabitsContent />
      </Suspense>
    </>
  )
}

async function HabitsContent() {
  const { supabase } = await requireUser()
  const [habits, today] = await Promise.all([
    getHabitsWithRecentLogs(supabase),
    getUserToday(supabase),
  ])

  if (!habits) {
    return (
      <section className="card">
        <p className="font-medium">Couldn&apos;t load your habits just now</p>
        <p className="mt-1 text-sm text-muted">Everything is safe. Try again in a moment.</p>
      </section>
    )
  }

  const active = habits.filter(({ habit }) => habit.active)
  const paused = habits.filter(({ habit }) => !habit.active)

  return (
    <div className="flex flex-col gap-4">
      {habits.length === 0 && (
        <section className="card text-center">
          <p className="text-4xl" aria-hidden="true">
            🪴
          </p>
          <p className="mt-3 font-medium">Nothing added yet</p>
          <p className="mt-1 text-sm text-muted">
            Add a habit, and you can tick it off on Today.
          </p>
        </section>
      )}

      {active.length > 0 && (
        <section aria-label="Active habits" className="card">
          <HabitLinks items={active} today={today} />
        </section>
      )}

      <Link href="/habits/new" className="btn-primary w-full">
        + Add habit
      </Link>

      {paused.length > 0 && (
        <details className="card">
          <summary className="cursor-pointer font-medium">Paused ({paused.length})</summary>
          <HabitLinks items={paused} today={today} />
        </details>
      )}
    </div>
  )
}

function HabitLinks({ items, today }: { items: HabitWithLogs[]; today: string }) {
  return (
    <ul className="flex flex-col">
      {items.map(({ habit, logs }) => {
        const details = [scheduleText(habit.schedule), nextDueText(habit, logs, today)]
        return (
          <li key={habit.id} className="border-b border-border last:border-0">
            <Link
              href={`/habits/${habit.id}/edit`}
              className="flex min-h-14 items-center justify-between gap-3 py-2"
            >
              {/* min-w-0 lets a very long name wrap instead of pushing the arrow out */}
              <span className="min-w-0 break-words">
                <span className="font-medium">
                  {habit.emoji && <span aria-hidden="true">{habit.emoji} </span>}
                  {habit.name}
                </span>
                <span className="block text-sm text-muted">
                  {details.filter(Boolean).join(' · ')}
                </span>
              </span>
              <span aria-hidden="true" className="text-xl text-muted">
                ›
              </span>
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
