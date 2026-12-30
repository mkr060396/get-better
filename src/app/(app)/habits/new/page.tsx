// -----------------------------------------------------------------------------
// /habits/new: add a habit
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getUserToday } from '@/lib/settings'
import { FreshOnReturn } from '@/components/habits/fresh-on-return'
import { HabitForm } from '@/components/habits/habit-form'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Add habit' }

export default function NewHabitPage() {
  return (
    <>
      <Link href="/habits" className="mb-2 inline-flex min-h-11 items-center text-sm text-accent">
        ‹ Habits
      </Link>
      <PageHeader title="Add habit" />
      <Suspense fallback={<CardSkeleton />}>
        <NewHabitForm />
      </Suspense>
    </>
  )
}

async function NewHabitForm() {
  const { supabase } = await requireUser()
  const today = await getUserToday(supabase)
  return (
    <div className="card">
      <FreshOnReturn>
        {/* The key: on a new day the form starts over, so its first date is today's. */}
        <HabitForm key={today} today={today} />
      </FreshOnReturn>
    </div>
  )
}
