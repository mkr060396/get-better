'use client'
// -----------------------------------------------------------------------------
// MedForm: add or edit a medication / supplement
// -----------------------------------------------------------------------------
// One form for both "new" and "edit": pass `medication` to edit.
// Required: just a name. Everything else has a sensible default.
// -----------------------------------------------------------------------------
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { createMedication, updateMedication } from '@/app/(app)/meds/actions'
import {
  KIND_LABEL,
  MED_KINDS,
  SCHEDULED_SLOTS,
  SLOT_EMOJI,
  SLOT_LABEL,
  type MedKind,
  type Medication,
  type Slot,
} from '@/lib/meds'

type Props = {
  /** Omit for "add new". */
  medication?: Medication
  today: string
}

export function MedForm({ medication, today }: Props) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const [name, setName] = useState(medication?.name ?? '')
  // Dose text per time of day. Kept for unselected times too, so un-ticking
  // and re-ticking a time doesn't lose what you typed (only selected times
  // are saved; the Zod schema drops the rest).
  const [doses, setDoses] = useState<Record<string, string>>(
    (medication?.dose_by_slot as Record<string, string>) ?? {},
  )
  const [kind, setKind] = useState<MedKind>((medication?.kind as MedKind) ?? 'medication')
  const [asNeeded, setAsNeeded] = useState(medication?.times_of_day.includes('as_needed') ?? false)
  const [times, setTimes] = useState<string[]>(
    medication && !medication.times_of_day.includes('as_needed')
      ? medication.times_of_day
      : ['morning'],
  )
  const [startDate, setStartDate] = useState(medication?.start_date ?? today)
  const [endDate, setEndDate] = useState(medication?.end_date ?? '')

  // The times that get a dose field, in day order.
  const activeSlots = asNeeded ? ['as_needed'] : SCHEDULED_SLOTS.filter((s) => times.includes(s))

  function toggleTime(slot: string) {
    if (times.includes(slot)) {
      setTimes(times.filter((t) => t !== slot))
      return
    }
    setTimes([...times, slot])
    // Convenience: a newly added time starts with the dose of an existing one,
    // so "same dose, twice a day" needs no retyping. Easy to change.
    if (!doses[slot]) {
      const existing = activeSlots.map((s) => doses[s]).find(Boolean)
      if (existing) setDoses((d) => ({ ...d, [slot]: existing }))
    }
  }

  function setDose(slot: string, value: string) {
    setDoses((d) => ({ ...d, [slot]: value }))
  }

  function submit(event: React.FormEvent) {
    event.preventDefault() // we handle saving ourselves, no full page post
    setError(null)

    const med = {
      name,
      dose_by_slot: Object.fromEntries(activeSlots.map((s) => [s, doses[s] || null])),
      kind,
      times_of_day: asNeeded ? ['as_needed'] : times,
      start_date: startDate || null,
      end_date: endDate || null,
    }

    startTransition(async () => {
      if (medication) {
        const result = await updateMedication({ id: medication.id, med })
        if (!result.ok) return setError(result.error)
        router.push(`/meds/${medication.id}`)
      } else {
        const result = await createMedication(med)
        if (!result.ok) return setError(result.error)
        router.push(`/meds/${result.data.id}`)
      }
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium">Type</legend>
        <div className="grid grid-cols-2 gap-2">
          {MED_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              aria-pressed={kind === k}
              onClick={() => setKind(k)}
              className="chip justify-center"
            >
              {k === 'medication' ? '💊' : '🌿'} {KIND_LABEL[k]}
            </button>
          ))}
        </div>
      </fieldset>

      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">Name</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={80}
          autoComplete="off"
          className="field"
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">When?</legend>
        <div className="flex flex-wrap gap-2">
          {SCHEDULED_SLOTS.map((slot) => (
            <button
              key={slot}
              type="button"
              aria-pressed={!asNeeded && times.includes(slot)}
              disabled={asNeeded}
              onClick={() => toggleTime(slot)}
              className="chip disabled:opacity-40"
            >
              <span aria-hidden="true">{SLOT_EMOJI[slot]}</span>
              {SLOT_LABEL[slot]}
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs text-muted">Pick more than one if you take it several times a day.</p>
        <label className="mt-3 flex min-h-11 items-center gap-3">
          <input
            type="checkbox"
            checked={asNeeded}
            onChange={(e) => setAsNeeded(e.target.checked)}
            className="size-5 accent-accent"
          />
          <span className="text-sm">As needed (not on a schedule)</span>
        </label>
      </fieldset>

      {/* One dose field per chosen time. With a single time it's just "Dose". */}
      {activeSlots.length > 0 && (
        <fieldset className="flex flex-col gap-3">
          <legend className="mb-2 text-sm font-medium">
            {activeSlots.length > 1 ? 'Dose per time' : 'Dose'}{' '}
            <span className="font-normal text-muted">(optional)</span>
          </legend>
          {activeSlots.map((slot) => (
            <label key={slot} className="flex items-center gap-3">
              {activeSlots.length > 1 && (
                <span className="w-24 shrink-0 text-sm">
                  <span aria-hidden="true">{SLOT_EMOJI[slot as Slot]}</span> {SLOT_LABEL[slot as Slot]}
                </span>
              )}
              <input
                value={doses[slot] ?? ''}
                onChange={(e) => setDose(slot, e.target.value)}
                maxLength={40}
                placeholder="e.g. 40 mg"
                autoComplete="off"
                // With several times, the wrapping <label> ("Morning") names the input.
                // With one time there's no label text, so give it a name directly.
                aria-label={activeSlots.length > 1 ? undefined : 'Dose'}
                className="field"
              />
            </label>
          ))}
        </fieldset>
      )}

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Started</span>
          <input
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="field"
          />
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">
            Ends <span className="font-normal text-muted">(optional)</span>
          </span>
          <input
            type="date"
            value={endDate}
            min={startDate || undefined}
            onChange={(e) => setEndDate(e.target.value)}
            className="field"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending} className="btn-primary w-full">
        {isPending ? 'Saving…' : medication ? 'Save changes' : 'Add'}
      </button>
    </form>
  )
}
