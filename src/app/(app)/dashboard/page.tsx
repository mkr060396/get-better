// -----------------------------------------------------------------------------
// Dashboard (/dashboard). Placeholder until Milestone 4.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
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
  await requireUser()

  return (
    <section className="card">
      <p className="font-medium">Your trends will grow here 🌿</p>
      <p className="mt-1 text-sm text-muted">
        Graphs need a few days of check-ins before they have something to show.
      </p>
    </section>
  )
}
