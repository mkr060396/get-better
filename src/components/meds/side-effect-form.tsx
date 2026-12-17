'use client'
// -----------------------------------------------------------------------------
// SideEffectForm: quick note about how a med (or anything) made you feel
// -----------------------------------------------------------------------------
// Used in two places: the Meds tab and the "Meds today" card on Today.
// The linked med is optional: "felt dizzy" doesn't have to blame anything.
// -----------------------------------------------------------------------------
import { useState, useTransition } from 'react'
import { addSideEffect } from '@/app/(app)/meds/actions'
import { SEVERITY_LABEL } from '@/lib/meds'

type MedOption = { id: string; name: string }

type Props = {
  meds: MedOption[]
  /** Default date (the day being viewed). */
  date: string
  today: string
  /** Pre-select a med (e.g. on that med's detail page). */
  medicationId?: string
  onDone: () => void
  onCancel?: () => void
}

export function SideEffectForm({ meds, date: initialDate, today, medicationId, onDone, onCancel }: Props) {
  const [date, setDate] = useState(initialDate)
  const [medId, setMedId] = useState(medicationId ?? '')
  const [severity, setSeverity] = useState<1 | 2 | 3>(1)
  const [text, setText] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  function submit(event: React.FormEvent) {
    event.preventDefault()
    setError(null)
    startTransition(async () => {
      const result = await addSideEffect({
        date,
        medication_id: medId || null,
        severity,
        text,
      })
      if (!result.ok) return setError(result.error)
      onDone()
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium">What did you notice?</span>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
          rows={2}
          maxLength={1000}
          placeholder="e.g. headache in the afternoon"
          className="field resize-none py-3"
        />
      </label>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">How strong?</legend>
        <div className="grid grid-cols-3 gap-2">
          {([1, 2, 3] as const).map((level) => (
            <button
              key={level}
              type="button"
              aria-pressed={severity === level}
              onClick={() => setSeverity(level)}
              className="chip justify-center"
            >
              {SEVERITY_LABEL[level]}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Related to</span>
          <select value={medId} onChange={(e) => setMedId(e.target.value)} className="field">
            <option value="">Not sure / nothing</option>
            {meds.map((m) => (
              <option key={m.id} value={m.id}>
                {m.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Day</span>
          <input
            type="date"
            value={date}
            max={today}
            required
            onChange={(e) => setDate(e.target.value)}
            className="field"
          />
        </label>
      </div>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {error}
        </p>
      )}

      <div className={onCancel ? 'grid grid-cols-2 gap-2' : ''}>
        {onCancel && (
          <button type="button" onClick={onCancel} className="btn-secondary">
            Cancel
          </button>
        )}
        <button type="submit" disabled={isPending} className="btn-primary w-full">
          {isPending ? 'Saving…' : 'Save note'}
        </button>
      </div>
    </form>
  )
}
