'use client'
// -----------------------------------------------------------------------------
// MedManage: deactivate / reactivate / delete buttons on a med's detail page
// -----------------------------------------------------------------------------
// Deactivate is the main action: it hides the med from Today but keeps all
// history. Delete is tucked behind a confirm step that explains what's lost
// and points back to deactivating.
// -----------------------------------------------------------------------------
import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { deleteMedication, setMedicationActive } from '@/app/(app)/meds/actions'

export function MedManage({ id, name, active }: { id: string; name: string; active: boolean }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleActive() {
    startTransition(async () => {
      const result = await setMedicationActive({ id, active: !active })
      if (!result.ok) setError(result.error)
      // On success the action calls refresh(), so this page re-renders itself.
    })
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteMedication({ id })
      if (!result.ok) return setError(result.error)
      router.push('/meds')
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={toggleActive} disabled={isPending} className="btn-secondary w-full">
        {active ? 'Mark as stopped' : 'Mark as active again'}
      </button>
      {active && (
        <p className="text-center text-xs text-muted">
          Stopped meds disappear from Today, but their history stays.
        </p>
      )}

      {confirmingDelete ? (
        <div role="alertdialog" aria-labelledby="delete-q" className="rounded-xl bg-warn-soft p-4">
          <p id="delete-q" className="font-medium text-warn">
            Delete {name} for good?
          </p>
          <p className="mt-1 text-sm text-warn">
            Its &quot;taken&quot; history is deleted too. Side-effect notes are kept. This
            can&apos;t be undone. Marking it as stopped keeps everything instead.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => setConfirmingDelete(false)} className="btn-secondary">
              Keep it
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={isPending}
              className="btn-secondary border-warn text-warn"
            >
              {isPending ? 'Deleting…' : 'Delete'}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setConfirmingDelete(true)}
          className="min-h-11 text-sm text-muted underline underline-offset-4"
        >
          Delete instead
        </button>
      )}

      {error && (
        <p role="alert" className="text-center text-sm text-warn">
          {error}
        </p>
      )}
    </div>
  )
}
