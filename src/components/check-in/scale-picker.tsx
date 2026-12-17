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

export type ScaleOption = { emoji: string; label: string }

type Props = {
  label: string
  options: readonly [ScaleOption, ScaleOption, ScaleOption, ScaleOption, ScaleOption]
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

// The three scales used in the check-in. 1 = lowest, 5 = highest.
export const MOOD_OPTIONS = [
  { emoji: '😞', label: 'Rough' },
  { emoji: '😕', label: 'Meh' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😄', label: 'Great' },
] as const

export const ENERGY_OPTIONS = [
  { emoji: '😴', label: 'Empty' },
  { emoji: '🥱', label: 'Low' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '🤩', label: 'Buzzing' },
] as const

export const SLEEP_QUALITY_OPTIONS = [
  { emoji: '😫', label: 'Awful' },
  { emoji: '😕', label: 'Poor' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😌', label: 'Great' },
] as const
