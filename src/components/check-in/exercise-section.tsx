'use client'
// -----------------------------------------------------------------------------
// ExerciseSection: list of today's exercise + a quick "add" form
// -----------------------------------------------------------------------------
// Unlike the check-in fields, an exercise is a separate row (many per day),
// so adding one is an explicit action with an "Add" button.
//
// The list lives in local state: after addExercise() succeeds we append the
// returned row (with its real id). No page reload needed.
//
// Deleting asks "Remove?" inline first (the brief: always confirm deletes).
// An inline confirm is easier to tap on a phone than a browser popup.
// -----------------------------------------------------------------------------
import { useState, useTransition } from 'react'
import { addExercise, deleteExercise, type ExerciseRow } from '@/app/(app)/day/actions'
import { EFFORTS, type Effort } from '@/lib/validation/day'

const TYPES = ['Walk', 'Run', 'Cycling', 'Gym', 'Yoga', 'Swim', 'Dance', 'Other']
const MINUTES = [10, 20, 30, 45, 60, 90]
const EFFORT_LABEL: Record<Effort, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

type Props = { date: string; initial: ExerciseRow[] }

export function ExerciseSection({ date, initial }: Props) {
  const [items, setItems] = useState<ExerciseRow[]>(initial)
  const [isAdding, setIsAdding] = useState(false)

  return (
    <section aria-labelledby="exercise-heading" className="card flex flex-col gap-4">
      <h2 id="exercise-heading" className="text-lg font-semibold">
        Movement <span className="text-sm font-normal text-muted">(optional)</span>
      </h2>

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <ExerciseItem
              key={item.id}
              item={item}
              onDeleted={() => setItems((all) => all.filter((x) => x.id !== item.id))}
            />
          ))}
        </ul>
      )}

      {isAdding ? (
        <AddExerciseForm
          date={date}
          onAdded={(row) => {
            setItems((all) => [...all, row])
            setIsAdding(false)
          }}
          onCancel={() => setIsAdding(false)}
        />
      ) : (
        <button type="button" onClick={() => setIsAdding(true)} className="btn-secondary w-full">
          + Add movement
        </button>
      )}
    </section>
  )
}

function ExerciseItem({ item, onDeleted }: { item: ExerciseRow; onDeleted: () => void }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  // useTransition gives us `isPending` while the Server Action runs.
  const [isPending, startTransition] = useTransition()

  const details = [
    item.minutes ? `${item.minutes} min` : null,
    item.effort ? EFFORT_LABEL[item.effort as Effort] : null,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <li className="flex min-h-12 items-center justify-between gap-2 rounded-xl bg-accent-soft px-4 py-2">
      <span>
        <span className="font-medium">{item.type}</span>
        {details && <span className="text-sm text-muted"> · {details}</span>}
        {error && (
          <span role="alert" className="block text-sm text-warn">
            {error}
          </span>
        )}
      </span>

      {confirming ? (
        <span className="flex shrink-0 gap-1">
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteExercise({ id: item.id })
                if (result.ok) onDeleted()
                else setError(result.error)
              })
            }
            className="min-h-10 rounded-lg px-3 text-sm font-semibold text-warn"
          >
            {isPending ? '…' : 'Remove'}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            className="min-h-10 rounded-lg px-3 text-sm"
          >
            Keep
          </button>
        </span>
      ) : (
        <button
          type="button"
          aria-label={`Remove ${item.type}`}
          onClick={() => setConfirming(true)}
          className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted"
        >
          <span aria-hidden="true">✕</span>
        </button>
      )}
    </li>
  )
}

function AddExerciseForm({
  date,
  onAdded,
  onCancel,
}: {
  date: string
  onAdded: (row: ExerciseRow) => void
  onCancel: () => void
}) {
  const [type, setType] = useState<string | null>(null)
  const [otherType, setOtherType] = useState('')
  const [minutes, setMinutes] = useState<number | null>(null)
  const [effort, setEffort] = useState<Effort | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const finalType = type === 'Other' ? otherType.trim() : type

  function submit() {
    if (!finalType) {
      setError('Pick what you did first 🙂')
      return
    }
    startTransition(async () => {
      const result = await addExercise({ date, type: finalType, minutes, effort })
      if (result.ok) onAdded(result.data)
      else setError(result.error)
    })
  }

  // Shared look for the small choice chips.
  const chip = (on: boolean) =>
    `min-h-11 rounded-full border px-4 text-sm focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
      on ? 'border-accent bg-accent-soft font-semibold text-fg' : 'border-border bg-surface text-muted'
    }`

  return (
    <div className="flex flex-col gap-4">
      <ChipGroup label="What?">
        {TYPES.map((t) => (
          <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={chip(type === t)}>
            {t}
          </button>
        ))}
      </ChipGroup>

      {type === 'Other' && (
        <label className="flex flex-col gap-1.5">
          <span className="text-sm font-medium">Which kind?</span>
          <input
            value={otherType}
            onChange={(e) => setOtherType(e.target.value)}
            maxLength={40}
            className="field"
            autoFocus
          />
        </label>
      )}

      <ChipGroup label="How long?">
        {MINUTES.map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={minutes === m}
            onClick={() => setMinutes(minutes === m ? null : m)}
            className={chip(minutes === m)}
          >
            {m} min
          </button>
        ))}
      </ChipGroup>

      <ChipGroup label="How did it feel?">
        {EFFORTS.map((e) => (
          <button
            key={e}
            type="button"
            aria-pressed={effort === e}
            onClick={() => setEffort(effort === e ? null : e)}
            className={chip(effort === e)}
          >
            {EFFORT_LABEL[e]}
          </button>
        ))}
      </ChipGroup>

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-2 text-sm text-warn">
          {error}
        </p>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
        <button type="button" onClick={submit} disabled={isPending} className="btn-primary">
          {isPending ? 'Adding…' : 'Add'}
        </button>
      </div>
    </div>
  )
}

function ChipGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    // <fieldset> + <legend> is the native way to label a group of controls.
    <fieldset>
      <legend className="mb-2 text-sm font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  )
}
