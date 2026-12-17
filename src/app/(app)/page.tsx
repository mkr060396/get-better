// -----------------------------------------------------------------------------
// Today (/) — the home screen. Placeholder until Milestone 2 (check-in form).
// -----------------------------------------------------------------------------
// The pattern used on every logged-in page:
//
//   <PageHeader />                 static -> prerendered, shows instantly
//   <Suspense fallback=...>        boundary: "this part waits for the request"
//     <TodayContent />             reads the login cookie -> request-time
//   </Suspense>
//
// With Cache Components, reading cookies outside a <Suspense> is a build
// error. That's on purpose: it forces us to keep the static parts fast.
// -----------------------------------------------------------------------------
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { CardSkeleton, PageHeader } from '@/components/page-header'

export default function TodayPage() {
  return (
    <>
      <PageHeader title="Today" subtitle="Hey 👋 how's it going?" />
      <Suspense fallback={<CardSkeleton />}>
        <TodayContent />
      </Suspense>
    </>
  )
}

async function TodayContent() {
  // Verifies the login (redirects to /login if missing). In Milestone 2 we'll
  // use the returned `supabase` client to load today's entry.
  await requireUser()

  return (
    <section className="card text-center">
      <p className="text-4xl" aria-hidden="true">
        🌱
      </p>
      <p className="mt-3 font-medium">Your first check-in will show up here.</p>
      <p className="mt-1 text-sm text-muted">The check-in form arrives in the next milestone.</p>
    </section>
  )
}
