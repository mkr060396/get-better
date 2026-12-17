// -----------------------------------------------------------------------------
// /day/[date]: backfill or edit any past day, e.g. /day/2026-12-10
// -----------------------------------------------------------------------------
// [date] in the folder name is a DYNAMIC SEGMENT: whatever is in the URL ends
// up in `params.date`.
//
// In this Next.js version `params` is a Promise. Awaiting it is request-time
// work, so we hand the promise to a component inside <Suspense> and await it
// there, which keeps the page shell instant.
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import { Suspense } from 'react'
import { CardSkeleton } from '@/components/page-header'
import { DayView } from '@/components/check-in/day-view'

export const metadata: Metadata = { title: 'Day' }

export default function DayPage({ params }: PageProps<'/day/[date]'>) {
  return (
    <Suspense fallback={<CardSkeleton />}>
      <DayFromParams params={params} />
    </Suspense>
  )
}

async function DayFromParams({ params }: { params: PageProps<'/day/[date]'>['params'] }) {
  const { date } = await params
  return <DayView date={date} />
}
