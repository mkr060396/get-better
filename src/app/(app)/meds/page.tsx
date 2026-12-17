// -----------------------------------------------------------------------------
// Meds tab (/meds): list of meds & supplements + side-effect notes
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { Suspense } from 'react'
import { requireUser } from '@/lib/auth'
import { getUserToday } from '@/lib/settings'
import { getMedications, getSideEffects } from '@/lib/meds-data'
import { formatSchedule, type Medication } from '@/lib/meds'
import { CardSkeleton, PageHeader } from '@/components/page-header'
import { SideEffectsSection } from '@/components/meds/side-effects-section'

export const metadata: Metadata = { title: 'Meds' }

export default function MedsPage() {
  return (
    <>
      <PageHeader title="Meds & supplements" />
      <Suspense fallback={<CardSkeleton />}>
        <MedsContent />
      </Suspense>
      <p className="mt-6 text-center text-xs text-muted">
        For tracking only, not medical advice. Talk to your doctor before changing anything.
      </p>
    </>
  )
}

async function MedsContent() {
  const { supabase } = await requireUser()
  const [meds, sideEffects, today] = await Promise.all([
    getMedications(supabase),
    getSideEffects(supabase, { limit: 20 }),
    getUserToday(supabase),
  ])

  const active = meds.filter((m) => m.active)
  const stopped = meds.filter((m) => !m.active)

  return (
    <div className="flex flex-col gap-4">
      {meds.length === 0 ? (
        <section className="card text-center">
          <p className="text-4xl" aria-hidden="true">
            💊
          </p>
          <p className="mt-3 font-medium">Nothing added yet</p>
          <p className="mt-1 text-sm text-muted">
            Add what you take, and you can tick it off on Today.
          </p>
        </section>
      ) : (
        <>
          <MedList title="Medications" meds={active.filter((m) => m.kind === 'medication')} />
          <MedList title="Supplements" meds={active.filter((m) => m.kind === 'supplement')} />
        </>
      )}

      <Link href="/meds/new" className="btn-primary w-full">
        + Add medication or supplement
      </Link>

      {stopped.length > 0 && (
        // Native collapsible: stopped meds are out of the way but reachable.
        <details className="card">
          <summary className="cursor-pointer font-medium">Stopped ({stopped.length})</summary>
          <MedLinks meds={stopped} />
        </details>
      )}

      <SideEffectsSection
        items={sideEffects}
        meds={active.map((m) => ({ id: m.id, name: m.name }))}
        today={today}
        emptyText="If something feels off after a med, a quick note here helps you spot patterns (and is handy for doctor visits)."
      />
    </div>
  )
}

function MedList({ title, meds }: { title: string; meds: Medication[] }) {
  if (meds.length === 0) return null
  return (
    <section aria-label={title} className="card">
      <h2 className="text-lg font-semibold">{title}</h2>
      <MedLinks meds={meds} />
    </section>
  )
}

function MedLinks({ meds }: { meds: Medication[] }) {
  return (
    <ul className="mt-2 flex flex-col">
      {meds.map((med) => (
        <li key={med.id}>
          <Link
            href={`/meds/${med.id}`}
            className="flex min-h-14 items-center justify-between gap-3 border-b border-border py-2 last:border-0"
          >
            <span>
              <span className="font-medium">{med.name}</span>
              <span className="block text-sm text-muted">{formatSchedule(med)}</span>
            </span>
            <span aria-hidden="true" className="text-xl text-muted">
              ›
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
