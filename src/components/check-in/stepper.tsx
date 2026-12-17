'use client'
// -----------------------------------------------------------------------------
// Stepper: [ − ]  value  [ + ]   (sleep hours, coffee, water, alcohol)
// -----------------------------------------------------------------------------
// One pattern for every number in the check-in, so there's only one thing to learn.
//
// `null` = not logged yet. The value then shows as "–", and the first tap starts
// from `startAt` (e.g. sleep: 7 h, so + gives 7.5 and − gives 6.5).
//
// Accessibility: aria-live="polite" on the value makes screen readers announce
// the new number after each tap, without interrupting.
// -----------------------------------------------------------------------------
type Props = {
  label: string
  emoji?: string
  value: number | null
  onChange: (value: number | null) => void
  step?: number
  min?: number
  max?: number
  /** Where the first tap starts from when value is null. */
  startAt?: number
  /** Formats the number for display, e.g. (v) => `${v} h`. */
  format?: (value: number) => string
}

export function Stepper({
  label,
  emoji,
  value,
  onChange,
  step = 1,
  min = 0,
  max = 99,
  startAt = 0,
  format = String,
}: Props) {
  const base = value ?? startAt
  // Round to avoid floating point noise like 7.000000001 after 0.5 steps.
  const clamp = (n: number) => Math.min(max, Math.max(min, Math.round(n * 100) / 100))

  const canDecrease = value === null ? startAt - step >= min : value > min
  const canIncrease = value === null ? true : value < max

  const buttonClass =
    'flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-surface text-2xl font-medium text-fg focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none disabled:opacity-40'

  return (
    <div className="flex items-center justify-between gap-3">
      <span className="flex items-center gap-2 text-sm font-medium">
        {emoji && (
          <span aria-hidden="true" className="text-xl">
            {emoji}
          </span>
        )}
        {label}
      </span>

      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label={`Less ${label.toLowerCase()}`}
          disabled={!canDecrease}
          onClick={() => onChange(clamp(base - step))}
          className={buttonClass}
        >
          −
        </button>
        <output
          aria-live="polite"
          aria-label={label}
          className={`min-w-14 text-center text-lg font-semibold tabular-nums ${value === null ? 'text-muted' : ''}`}
        >
          {value === null ? '–' : format(value)}
        </output>
        <button
          type="button"
          aria-label={`More ${label.toLowerCase()}`}
          disabled={!canIncrease}
          onClick={() => onChange(clamp(value === null ? startAt + step : value + step))}
          className={buttonClass}
        >
          +
        </button>
      </div>
    </div>
  )
}
