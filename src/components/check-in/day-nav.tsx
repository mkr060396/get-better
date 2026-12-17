'use client'
// -----------------------------------------------------------------------------
// DayNav: ‹ previous day · pick a date · next day ›   (backfill)
// -----------------------------------------------------------------------------
// Routes: today is always "/", any past day is "/day/2026-12-10".
// The native <input type="date"> opens Android's own date picker: big,
// familiar, accessible, and zero extra code. `max` blocks future days.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { addDays, dayHref } from '@/lib/dates'

export function DayNav({ date, today }: { date: string; today: string }) {
  const router = useRouter()
  const prev = addDays(date, -1)
  const next = addDays(date, 1)
  const canGoNext = next <= today

  const arrow =
    'flex size-12 items-center justify-center rounded-full border border-border bg-surface text-xl focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none'

  return (
    <nav aria-label="Choose day" className="mb-4 flex items-center justify-between gap-2">
      <Link href={dayHref(prev, today)} aria-label="Previous day" className={arrow}>
        <span aria-hidden="true">‹</span>
      </Link>

      <label className="flex flex-1 flex-col items-center text-xs text-muted">
        <span className="sr-only">Pick a day to fill in</span>
        <input
          type="date"
          value={date}
          max={today}
          onChange={(e) => {
            if (e.target.value) router.push(dayHref(e.target.value, today))
          }}
          className="field max-w-48 text-center"
        />
      </label>

      {canGoNext ? (
        <Link href={dayHref(next, today)} aria-label="Next day" className={arrow}>
          <span aria-hidden="true">›</span>
        </Link>
      ) : (
        // Keep the layout balanced when there's no "next" (we're on today).
        <span className="size-12" aria-hidden="true" />
      )}
    </nav>
  )
}
