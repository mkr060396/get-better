// -----------------------------------------------------------------------------
// Dashboard (/dashboard): how things have been going
// -----------------------------------------------------------------------------
// This file only LOADS the data. The path it takes:
//
//   database rows ─► buildDays()      one item per day, with gaps  (lib/dashboard.ts)
//                 ─► DashboardView    picks out numbers and charts
//
// Habits have their own query and card. They're separate from the check-in, so the
// card is there even if you've only ticked habits so far.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getDashboardDays } from '@/lib/dashboard-data'
import { getHabitsWithRecentLogs } from '@/lib/habits-data'
import { getUserToday } from '@/lib/settings'
import { DashboardView } from '@/components/dashboard/dashboard-view'
import { HabitsCard } from '@/components/dashboard/habits-card'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Dashboard' }

export default function DashboardPage() {
  return (
    <>
      <PageHeader title="Dashboard" subtitle="How things have been going." />
      <Suspense fallback={<CardSkeleton />}>
        <DashboardContent />
      </Suspense>
    </>
  )
}

async function DashboardContent() {
  const { supabase } = await requireUser()
  const today = await getUserToday(supabase) // "today" follows the 04:00 rule
  const [days, habits] = await Promise.all([
    getDashboardDays(supabase, today),
    getHabitsWithRecentLogs(supabase),
  ])

  return (
    <div className="flex flex-col gap-4">
      {days ? <DashboardView days={days} /> : <CouldNotLoad what="your dashboard" />}
      {habits ? <HabitsCard items={habits} today={today} /> : <CouldNotLoad what="your habits" />}
    </div>
  )
}

function CouldNotLoad({ what }: { what: string }) {
  return (
    <section className="card">
      <p className="font-medium">Couldn&apos;t load {what} just now</p>
      <p className="mt-1 text-sm text-muted">
        Everything you logged is safe. Try again in a moment.
      </p>
    </section>
  )
}
