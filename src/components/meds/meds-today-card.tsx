'use client'
// -----------------------------------------------------------------------------
// MedsTodayCard: "taken" toggles for the day, grouped by time of day
// -----------------------------------------------------------------------------
// One toggle per med PER SLOT, so a med taken morning + evening shows twice.
//
// Optimistic update: the tick appears the moment you tap, and the save runs in
// the background. If it fails, we undo the tick and say so. That feels instant
// on a phone, and it's safe because a failed save is visible and retryable.
//
// Wording is deliberately neutral: unticked is just unticked. No "missed",
// no red, no counting what wasn't taken.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import { useState, useTransition } from 'react'
import { setDoseTaken } from '@/app/(app)/meds/actions'
import { SLOTS, SLOT_EMOJI, SLOT_LABEL, doseFor, type Medication, type Slot } from '@/lib/meds'
import { SideEffectForm } from './side-effect-form'

type Props = {
  date: string
  today: string
  meds: Medication[]
  /** Saved state, keyed "medicationId:slot" -> taken. */
  initialTaken: Record<string, boolean>
  /** Dose saved with each tick, same keys. Shown instead of the current dose
   *  so a past day shows what you actually took. */
  loggedDoses: Record<string, string | null>
}

const keyOf = (medId: string, slot: string) => `${medId}:${slot}`

export function MedsTodayCard({ date, today, meds, initialTaken, loggedDoses }: Props) {
  const [taken, setTaken] = useState(initialTaken)
  const [error, setError] = useState<string | null>(null)
  const [addingNote, setAddingNote] = useState(false)
  const [noteSaved, setNoteSaved] = useState(false)
  const [, startTransition] = useTransition()

  function toggle(medId: string, slot: Slot) {
    const key = keyOf(medId, slot)
    const next = !taken[key]
    setTaken((t) => ({ ...t, [key]: next })) // optimistic
    setError(null)

    startTransition(async () => {
      const result = await setDoseTaken({ medication_id: medId, date, slot, taken: next })
      if (!result.ok) {
        setTaken((t) => ({ ...t, [key]: !next })) // undo
        setError(result.error)
      }
    })
  }

  // Build the groups: for each slot (in day order), the meds scheduled then.
  const groups = SLOTS.map((slot) => ({
    slot,
    meds: meds.filter((m) => m.times_of_day.includes(slot)),
  })).filter((g) => g.meds.length > 0)

  return (
    <section aria-labelledby="meds-today-heading" className="card mb-4 flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 id="meds-today-heading" className="text-lg font-semibold">
          {date === today ? 'Meds today' : 'Meds'}
        </h2>
        <Link href="/meds" className="text-sm text-accent">
          Manage
        </Link>
      </div>

      {groups.map((group) => (
        <div key={group.slot} role="group" aria-label={SLOT_LABEL[group.slot]}>
          <p className="mb-2 text-sm text-muted">
            <span aria-hidden="true">{SLOT_EMOJI[group.slot]}</span> {SLOT_LABEL[group.slot]}
          </p>
          <div className="flex flex-wrap gap-2">
            {group.meds.map((med) => {
              const key = keyOf(med.id, group.slot)
              const isTaken = Boolean(taken[key])
              const dose = (isTaken && loggedDoses[key]) || doseFor(med, group.slot)
              return (
                <button
                  key={med.id}
                  type="button"
                  aria-pressed={isTaken}
                  onClick={() => toggle(med.id, group.slot)}
                  className="chip"
                >
                  {/* Fixed-width check area so chips don't jump when ticked */}
                  <span aria-hidden="true" className="inline-block w-4 text-center">
                    {isTaken ? '✓' : '○'}
                  </span>
                  {med.name}
                  {dose && <span className="font-normal text-muted">{dose}</span>}
                </button>
              )
            })}
          </div>
        </div>
      ))}

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      {addingNote ? (
        <SideEffectForm
          meds={meds.map((m) => ({ id: m.id, name: m.name }))}
          date={date}
          today={today}
          onDone={() => {
            setAddingNote(false)
            setNoteSaved(true)
          }}
          onCancel={() => setAddingNote(false)}
        />
      ) : (
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={() => {
              setAddingNote(true)
              setNoteSaved(false)
            }}
            className="min-h-11 text-sm text-accent"
          >
            + Side effect
          </button>
          {noteSaved && (
            <span role="status" className="text-sm text-muted">
              Noted 🌿
            </span>
          )}
        </div>
      )}
    </section>
  )
}
