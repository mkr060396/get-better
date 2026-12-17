'use client'
// -----------------------------------------------------------------------------
// SideEffectsSection: list of side-effect notes + "add" form
// -----------------------------------------------------------------------------
// The list itself comes from the server (props). After adding or deleting,
// the Server Action calls refresh(), so the server re-renders the page and
// we receive the updated list as new props. No client-side bookkeeping.
// -----------------------------------------------------------------------------
import { useState, useTransition } from 'react'
import { deleteSideEffect } from '@/app/(app)/meds/actions'
import { formatDayLabel } from '@/lib/dates'
import { SEVERITY_LABEL } from '@/lib/meds'
import { SideEffectForm } from './side-effect-form'

export type SideEffectItem = {
  id: string
  date: string
  severity: number
  text: string
  medName: string | null
}

type Props = {
  items: SideEffectItem[]
  meds: { id: string; name: string }[]
  today: string
  medicationId?: string
  /** Shown when there are no notes yet. */
  emptyText?: string
}

export function SideEffectsSection({ items, meds, today, medicationId, emptyText }: Props) {
  const [isAdding, setIsAdding] = useState(false)

  return (
    <section aria-labelledby="side-effects-heading" className="card flex flex-col gap-4">
      <h2 id="side-effects-heading" className="text-lg font-semibold">
        Side-effect notes
      </h2>

      {items.length === 0 && !isAdding && (
        <p className="text-sm text-muted">{emptyText ?? 'No notes yet.'}</p>
      )}

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((item) => (
            <SideEffectRow key={item.id} item={item} />
          ))}
        </ul>
      )}

      {isAdding ? (
        <SideEffectForm
          meds={meds}
          date={today}
          today={today}
          medicationId={medicationId}
          onDone={() => setIsAdding(false)}
          onCancel={() => setIsAdding(false)}
        />
      ) : (
        <button type="button" onClick={() => setIsAdding(true)} className="btn-secondary w-full">
          + Add a note
        </button>
      )}
    </section>
  )
}

function SideEffectRow({ item }: { item: SideEffectItem }) {
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  return (
    <li className="rounded-xl bg-accent-soft px-4 py-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs text-muted">
            {formatDayLabel(item.date)} · {SEVERITY_LABEL[item.severity as 1 | 2 | 3]}
            {item.medName && ` · ${item.medName}`}
          </p>
          <p className="mt-0.5">{item.text}</p>
        </div>
        {!confirming && (
          <button
            type="button"
            aria-label="Delete this note"
            onClick={() => setConfirming(true)}
            className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted"
          >
            <span aria-hidden="true">✕</span>
          </button>
        )}
      </div>

      {confirming && (
        <div className="mt-2 flex items-center justify-end gap-1">
          <span className="mr-auto text-sm">Delete this note?</span>
          <button
            type="button"
            disabled={isPending}
            onClick={() =>
              startTransition(async () => {
                const result = await deleteSideEffect({ id: item.id })
                if (!result.ok) setError(result.error)
              })
            }
            className="min-h-10 rounded-lg px-3 text-sm font-semibold text-warn"
          >
            {isPending ? '…' : 'Delete'}
          </button>
          <button type="button" onClick={() => setConfirming(false)} className="min-h-10 rounded-lg px-3 text-sm">
            Keep
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-1 text-sm text-warn">
          {error}
        </p>
      )}
    </li>
  )
}
