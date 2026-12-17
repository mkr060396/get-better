// -----------------------------------------------------------------------------
// /meds/[id]: one med's details, 30-day history, side effects, manage buttons
// -----------------------------------------------------------------------------
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Suspense } from 'react'
import { z } from 'zod'
import { requireUser } from '@/lib/auth'
import { getUserToday } from '@/lib/settings'
import { getMedication, getSideEffects } from '@/lib/meds-data'
import { addDays, formatDayLabel } from '@/lib/dates'
import { KIND_LABEL, SLOT_EMOJI, SLOT_LABEL, doseFor, type MedKind, type Slot } from '@/lib/meds'
import { CardSkeleton } from '@/components/page-header'
import { MedManage } from '@/components/meds/med-manage'
import { SideEffectsSection } from '@/components/meds/side-effects-section'

export const metadata: Metadata = { title: 'Med' }

const HISTORY_DAYS = 30

export default function MedPage({ params }: PageProps<'/meds/[id]'>) {
  return (
    <>
      <Link href="/meds" className="mb-2 inline-flex min-h-11 items-center text-sm text-accent">
        ‹ Meds
      </Link>
      <Suspense fallback={<CardSkeleton />}>
        <MedDetail params={params} />
      </Suspense>
    </>
  )
}

async function MedDetail({ params }: { params: PageProps<'/meds/[id]'>['params'] }) {
  const { id } = await params
  if (!z.uuid().safeParse(id).success) notFound()

  const { supabase } = await requireUser()
  const today = await getUserToday(supabase)
  const firstDay = addDays(today, -(HISTORY_DAYS - 1))

  const [med, { data: logs }, sideEffects] = await Promise.all([
    getMedication(supabase, id),
    supabase
      .from('dose_logs')
      .select('date, slot, taken, dose')
      .eq('medication_id', id)
      .gte('date', firstDay),
    getSideEffects(supabase, { medicationId: id }),
  ])
  if (!med) notFound()

  // --- Build the 30-day history -------------------------------------------
  // For each day: which doses were ticked (with the dose saved at the time),
  // out of how many are scheduled.
  const dosesPerDay = med.times_of_day.length // 'as_needed' counts as 1
  const takenPerDay = new Map<string, string[]>()
  for (const log of logs ?? []) {
    if (!log.taken) continue
    const label = [SLOT_LABEL[log.slot as Slot], log.dose].filter(Boolean).join(' ')
    takenPerDay.set(log.date, [...(takenPerDay.get(log.date) ?? []), label])
  }

  const days = Array.from({ length: HISTORY_DAYS }, (_, i) => {
    const date = addDays(firstDay, i)
    const beforeStart = Boolean(med.start_date && date < med.start_date)
    const takenList = takenPerDay.get(date) ?? []
    return { date, beforeStart, taken: takenList.length, takenList }
  })
  const countedDays = days.filter((d) => !d.beforeStart)
  const daysTicked = countedDays.filter((d) => d.taken > 0).length
  const isAsNeeded = med.times_of_day.includes('as_needed')

  return (
    <div className="flex flex-col gap-4">
      <header>
        <p className="text-sm text-muted">
          {med.kind === 'supplement' ? '🌿' : '💊'} {KIND_LABEL[med.kind as MedKind]}
          {!med.active && ' · Stopped'}
        </p>
        <h1 className="text-2xl font-semibold">{med.name}</h1>
        {/* One line per time of day, with its dose */}
        <ul className="mt-2 flex flex-col gap-1 text-muted">
          {med.times_of_day.map((slot) => (
            <li key={slot}>
              <span aria-hidden="true">{SLOT_EMOJI[slot as Slot]}</span> {SLOT_LABEL[slot as Slot]}
              {doseFor(med, slot) && <span className="text-fg"> · {doseFor(med, slot)}</span>}
            </li>
          ))}
        </ul>
        {(med.start_date || med.end_date) && (
          <p className="mt-1 text-sm text-muted">
            {med.start_date && `Since ${formatDayLabel(med.start_date)}`}
            {med.end_date && ` · until ${formatDayLabel(med.end_date)}`}
          </p>
        )}
        <Link href={`/meds/${med.id}/edit`} className="btn-secondary mt-4 w-full">
          Edit details
        </Link>
      </header>

      <section aria-labelledby="history-heading" className="card">
        <h2 id="history-heading" className="text-lg font-semibold">
          Last {HISTORY_DAYS} days
        </h2>
        <p className="mt-1 text-sm text-muted">
          {isAsNeeded
            ? `Taken on ${daysTicked} of ${countedDays.length} days.`
            : `Ticked on ${daysTicked} of ${countedDays.length} days.`}
        </p>

        {/* A list of days; each cell's label is read by screen readers. */}
        <ol className="mt-4 grid grid-cols-10 gap-1.5">
          {days.map((day) => {
            const label = day.beforeStart
              ? `${formatDayLabel(day.date)}: before start`
              : `${formatDayLabel(day.date)}: ${day.taken} of ${dosesPerDay} ticked${
                  day.takenList.length > 0 ? ` (${day.takenList.join(', ')})` : ''
                }`
            const fill = day.beforeStart
              ? 'bg-transparent border-dashed'
              : day.taken >= dosesPerDay
                ? 'bg-accent border-accent'
                : day.taken > 0
                  ? 'bg-accent-soft border-accent'
                  : 'bg-surface'
            return (
              <li
                key={day.date}
                aria-label={label}
                title={label}
                className={`aspect-square rounded-md border border-border ${fill} ${
                  day.date === today ? 'ring-2 ring-accent ring-offset-1 ring-offset-surface' : ''
                }`}
              />
            )
          })}
        </ol>
        <p className="mt-3 text-xs text-muted">
          Filled = all doses ticked{dosesPerDay > 1 && ' · light = some'} · outlined today
        </p>
      </section>

      <SideEffectsSection
        items={sideEffects}
        meds={[{ id: med.id, name: med.name }]}
        today={today}
        medicationId={med.id}
        emptyText="No side-effect notes for this one."
      />

      <MedManage id={med.id} name={med.name} active={med.active} />
    </div>
  )
}
