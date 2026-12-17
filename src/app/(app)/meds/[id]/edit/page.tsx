// -----------------------------------------------------------------------------
// /meds/[id]/edit: change a med's details
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { getUserToday } from '@/lib/settings'
import { getMedication } from '@/lib/meds-data'
import { CardSkeleton, PageHeader } from '@/components/page-header'
import { MedForm } from '@/components/meds/med-form'

export const metadata: Metadata = { title: 'Edit med' }

export default function EditMedPage({ params }: PageProps<'/meds/[id]/edit'>) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <EditMed params={params} />
    </Suspense>
  )
}

async function EditMed({ params }: { params: PageProps<'/meds/[id]/edit'>['params'] }) {
  const { id } = await params
  // A non-UUID would make Postgres error; treat it as "not found" instead.
  if (!z.uuid().safeParse(id).success) notFound()

  const { supabase } = await requireUser()
  const [med, today] = await Promise.all([getMedication(supabase, id), getUserToday(supabase)])
  if (!med) notFound() // also what you'd get for someone else's med (RLS)

  return (
    <>
      <Link href={`/meds/${id}`} className="mb-2 inline-flex min-h-11 items-center text-sm text-accent">
        ‹ {med.name}
      </Link>
      <PageHeader title="Edit" />
      <div className="card">
        <MedForm medication={med} today={today} />
      </div>
    </>
  )
}
