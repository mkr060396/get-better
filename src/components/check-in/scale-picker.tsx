'use client'
// -----------------------------------------------------------------------------
// ScalePicker: five big emoji buttons for a 1–5 value (mood, energy, sleep quality)
// -----------------------------------------------------------------------------
// - Tap to choose; tap the chosen one again to clear it (every field is optional).
// - Each button is a toggle with aria-pressed, so screen readers say
//   "Good, toggle button, pressed". The emoji is aria-hidden; the word label
//   is the accessible name. (Emoji names read aloud are often odd.)
// -----------------------------------------------------------------------------
import { useId } from 'react'
import type { ScaleOptions } from '@/lib/scales'

type Props = {
  label: string
  options: ScaleOptions
  value: number | null
  onChange: (value: number | null) => void
}

export function ScalePicker({ label, options, value, onChange }: Props) {
  // useId gives a stable unique id, used to connect the label to the group.
  const labelId = useId()

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-2 text-sm font-medium">
        {label}
      </p>
      <div className="grid grid-cols-5 gap-2">
        {options.map((option, index) => {
          const optionValue = index + 1 // options[0] is 1, options[4] is 5
          const selected = value === optionValue
          return (
            <button
              key={optionValue}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(selected ? null : optionValue)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border text-xs transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                selected
                  ? 'border-accent bg-accent-soft font-semibold text-fg'
                  : 'border-border bg-surface text-muted'
              }`}
            >
              <span aria-hidden="true" className="text-2xl leading-none">
                {option.emoji}
              </span>
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
