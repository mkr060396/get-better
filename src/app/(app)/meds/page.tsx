// -----------------------------------------------------------------------------
// Meds & supplements (/meds). Placeholder until Milestone 3.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Meds' }

export default function MedsPage() {
  return (
    <>
      <PageHeader title="Meds & supplements" />
      <Suspense fallback={<CardSkeleton />}>
        <MedsContent />
      </Suspense>
    </>
  )
}

async function MedsContent() {
  await requireUser()

  return (
    <section className="card">
      <p className="font-medium">Nothing added yet 💊</p>
      <p className="mt-1 text-sm text-muted">
        Adding medications and supplements arrives in Milestone 3.
      </p>
    </section>
  )
}
