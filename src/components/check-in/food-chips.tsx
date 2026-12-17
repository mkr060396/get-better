'use client'
// -----------------------------------------------------------------------------
// FoodChips: tap the food groups eaten today (multi-select)
// -----------------------------------------------------------------------------
import { useId } from 'react'
import { FOOD_GROUPS } from '@/lib/food-groups'

type Props = {
  value: string[] | null
  onChange: (value: string[] | null) => void
}

export function FoodChips({ value, onChange }: Props) {
  const labelId = useId()
  const selected = new Set(value ?? [])

  function toggle(group: string) {
    const next = new Set(selected)
    if (next.has(group)) next.delete(group)
    else next.add(group)
    // Keep the fixed list order so stored arrays look tidy.
    const ordered = FOOD_GROUPS.map((g) => g.value).filter((g) => next.has(g))
    onChange(ordered.length > 0 ? ordered : null)
  }

  return (
    <div role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-2 text-sm font-medium">
        What did you eat today?
      </p>
      <div className="flex flex-wrap gap-2">
        {FOOD_GROUPS.map((group) => {
          const isOn = selected.has(group.value)
          return (
            <button
              key={group.value}
              type="button"
              aria-pressed={isOn}
              onClick={() => toggle(group.value)}
              className={`inline-flex min-h-11 items-center gap-1.5 rounded-full border px-4 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${
                isOn
                  ? 'border-accent bg-accent-soft font-semibold text-fg'
                  : 'border-border bg-surface text-muted'
              }`}
            >
              <span aria-hidden="true">{group.emoji}</span>
              {group.label}
              {isOn && <span aria-hidden="true">✓</span>}
            </button>
          )
        })}
      </div>
    </div>
  )
}
