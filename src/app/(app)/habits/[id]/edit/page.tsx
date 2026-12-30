// -----------------------------------------------------------------------------
// Edit a habit: change it, pause it or delete it
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { getHabit } from '@/lib/habits-data'
import { getUserToday } from '@/lib/settings'
import { FreshOnReturn } from '@/components/habits/fresh-on-return'
import { HabitForm } from '@/components/habits/habit-form'
import { HabitManage } from '@/components/habits/habit-manage'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export const metadata: Metadata = { title: 'Edit habit' }

export default function EditHabitPage({ params }: PageProps<'/habits/[id]/edit'>) {
  return (
    <>
      <Link href="/habits" className="mb-2 inline-flex min-h-11 items-center text-sm text-accent">
        ‹ Habits
      </Link>
      <PageHeader title="Edit habit" />
      <Suspense fallback={<CardSkeleton />}>
        <EditHabit params={params} />
      </Suspense>
    </>
  )
}

async function EditHabit({ params }: { params: PageProps<'/habits/[id]/edit'>['params'] }) {
  const { id } = await params
  // A non-UUID would make Postgres error; treat it as "not found" instead.
  if (!z.uuid().safeParse(id).success) notFound()

  const { supabase } = await requireUser()
  const [habit, today] = await Promise.all([getHabit(supabase, id), getUserToday(supabase)])
  if (!habit) notFound() // also what you'd get for someone else's habit (RLS)

  // The form reads the habit only once, when it's made. After saving, Next.js can still
  // have the page in memory with the OLD habit, and the new one arrives a moment later.
  // A new key makes the form start over then. Otherwise you'd see the old name, and
  // saving again would put it back.
  // `active` is left out on purpose: tapping "Pause" shouldn't undo what you're typing.
  const savedValues = JSON.stringify([habit.name, habit.emoji, habit.schedule])

  return (
    <div className="flex flex-col gap-6">
      <FreshOnReturn>
        <div className="card">
          <HabitForm key={savedValues} habit={habit} today={today} />
        </div>
        <HabitManage id={habit.id} name={habit.name} active={habit.active} />
      </FreshOnReturn>
    </div>
  )
}
