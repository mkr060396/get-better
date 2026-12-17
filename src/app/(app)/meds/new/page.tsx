// -----------------------------------------------------------------------------
// /meds/new: add a medication or supplement
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getUserToday } from '@/lib/settings'
import { CardSkeleton, PageHeader } from '@/components/page-header'
import { MedForm } from '@/components/meds/med-form'

export const metadata: Metadata = { title: 'Add med' }

export default function NewMedPage() {
  return (
    <>
      <Link href="/meds" className="mb-2 inline-flex min-h-11 items-center text-sm text-accent">
        ‹ Meds
      </Link>
      <PageHeader title="Add" />
      <Suspense fallback={<CardSkeleton />}>
        <NewMedForm />
      </Suspense>
    </>
  )
}

async function NewMedForm() {
  const { supabase } = await requireUser()
  const today = await getUserToday(supabase)
  return (
    <div className="card">
      <MedForm today={today} />
    </div>
  )
}
