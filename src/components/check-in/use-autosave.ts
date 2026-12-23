'use client'
// -----------------------------------------------------------------------------
// useAutosave: save check-in changes automatically, never lose a tap
// -----------------------------------------------------------------------------
// How it works:
//
//   tap ──► queue(patch) ──► pending = { ...pending, ...patch }
//                         ├─► write pending to localStorage  (the "draft")
//                         └─► (re)start a 700 ms timer
//   timer fires ──► flush() ──► send pending to the Server Action
//        success ──► clear the draft
//        failure ──► keep the changes, show a friendly message, retry later
//
// Why batch with a timer ("debounce")? Tapping + five times for water
// would otherwise send five requests. Waiting until you pause sends one.
//
// Why localStorage? If the phone is offline, or you close the app mid-save,
// the unsaved changes survive. Next time this day is opened they're restored
// and saved (see readDraft in CheckInForm).
//
// useRef vs useState: `pending`, the timer and the in-flight request are
// bookkeeping, not things we render, so they live in refs (changing a ref
// doesn't re-render). Only `status` is shown on screen, so it's state.
// -----------------------------------------------------------------------------
import { useCallback, useEffect, useRef, useState } from 'react'
import { saveDayEntry } from '@/app/(app)/day/actions'
import type { DayEntryPatch } from '@/lib/validation/day'

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error'

const DEBOUNCE_MS = 700
const draftKey = (date: string) => `get-better:draft:${date}`

/** Unsaved changes for a day from a previous visit, if any. */
export function readDraft(date: string): DayEntryPatch | null {
  try {
    const raw = localStorage.getItem(draftKey(date))
    return raw ? (JSON.parse(raw) as DayEntryPatch) : null
  } catch {
    return null // private mode, corrupted JSON, ... -> just ignore
  }
}

function writeDraft(date: string, patch: DayEntryPatch) {
  try {
    if (Object.keys(patch).length === 0) localStorage.removeItem(draftKey(date))
    else localStorage.setItem(draftKey(date), JSON.stringify(patch))
  } catch {
    // Storage full or blocked: saving still works, we just lose the safety net.
  }
}

export type SyncReport =
  /** Something changed, and isn't saved yet. */
  | { type: 'edited'; patch: DayEntryPatch }
  /** Saved, at this time on the server's clock. `unsaved` = what changed while saving. */
  | { type: 'saved'; savedAt: number; unsaved: DayEntryPatch }

/**
 * `onSync` hears about every change and every successful save. Give it a function that
 * stays the same between renders, or `queue` and `flush` are new every time.
 */
export function useAutosave(date: string, onSync: (report: SyncReport) => void) {
  const [status, setStatus] = useState<SaveStatus>('idle')
  const [errorText, setErrorText] = useState<string | null>(null)

  const pending = useRef<DayEntryPatch>({})
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const inFlight = useRef<Promise<void> | null>(null)

  /** Send everything pending now. Resolves true when nothing is left unsaved. */
  const flush = useCallback(async (): Promise<boolean> => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = null

    // Wait for an earlier save to finish first, so saves arrive in order.
    if (inFlight.current) await inFlight.current

    const patch = pending.current
    if (Object.keys(patch).length === 0) return true
    pending.current = {}
    setStatus('saving')

    const request = (async () => {
      try {
        const result = await saveDayEntry({ date, patch })
        if (!result.ok) throw new Error(result.error)
        setErrorText(null)
        setStatus('saved')
        onSync({ type: 'saved', savedAt: result.data.savedAt, unsaved: pending.current })
      } catch (error) {
        // Put the failed changes back UNDER any newer ones made meanwhile.
        pending.current = { ...patch, ...pending.current }
        setStatus(navigator.onLine ? 'error' : 'offline')
        setErrorText(error instanceof Error ? error.message : null)
      } finally {
        writeDraft(date, pending.current)
      }
    })()

    inFlight.current = request
    await request
    inFlight.current = null
    return Object.keys(pending.current).length === 0
  }, [date, onSync])

  /** Record a change and schedule a save. */
  const queue = useCallback(
    (patch: DayEntryPatch) => {
      pending.current = { ...pending.current, ...patch }
      writeDraft(date, pending.current) // safe on the phone immediately
      setStatus('saving')
      onSync({ type: 'edited', patch })
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void flush(), DEBOUNCE_MS)
    },
    [date, flush, onSync],
  )

  // Save right away when the app goes to the background (switching apps,
  // locking the phone) and retry when the connection comes back.
  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flush()
    }
    const onOnline = () => void flush()
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('online', onOnline)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('online', onOnline)
    }
  }, [flush])

  return { status, errorText, queue, flush }
}
