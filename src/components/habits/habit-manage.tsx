'use client'
// -----------------------------------------------------------------------------
// HabitManage: pause / resume / delete, under the edit form
// -----------------------------------------------------------------------------
// Pausing is the main action: it hides the habit from Today and keeps the history.
// Delete comes with a confirm step that says what's lost. Same idea as MedManage.
// -----------------------------------------------------------------------------
import { unstable_rethrow } from 'next/navigation'
import { useState, useTransition } from 'react'
import { deleteHabit, setHabitActive } from '@/app/(app)/habits/actions'
import { SAVE_FAILED } from '@/lib/habits'

export function HabitManage({ id, name, active }: { id: string; name: string; active: boolean }) {
  const [isPending, startTransition] = useTransition()
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function toggleActive() {
    setError(null)
    startTransition(async () => {
      try {
        const result = await setHabitActive({ id, active: !active })
        if (!result.ok) setError(result.error)
        // On success the action calls refresh(), so `active` gets its new value.
      } catch {
        setError(SAVE_FAILED) // no connection
      }
    })
  }

  function remove() {
    setError(null)
    startTransition(async () => {
      try {
        // On success we never get past this line: the action sends you to the list.
        const result = await deleteHabit({ id })
        setError(result.error)
      } catch (caught) {
        // A redirect also ends up here, because it works by THROWING a special error. This
        // throws that one again, so a delete that worked never says "Couldn't save".
        unstable_rethrow(caught)
        setError(SAVE_FAILED)
      }
    })
  }

  return (
    <div className="flex flex-col gap-3">
      <button type="button" onClick={toggleActive} disabled={isPending} className="btn-secondary w-full">
        {active ? 'Pause' : 'Resume'}
      </button>
      <p className="text-center text-xs text-muted">
        {active
          ? 'A paused habit disappears from Today, but its history stays.'
          : 'This habit is paused.'}
      </p>

      {confirmingDelete ? (
        <div role="alertdialog" aria-labelledby="delete-habit-question" className="rounded-xl bg-warn-soft p-4">
          <p id="delete-habit-question" className="font-medium text-warn">
            Delete {name} for good?
          </p>
          <p className="mt-1 text-sm text-warn">
            Its ticks are deleted too, and this can&apos;t be undone. Pausing keeps everything
            instead.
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
