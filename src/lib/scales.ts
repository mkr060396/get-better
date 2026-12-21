// -----------------------------------------------------------------------------
// The 1–5 scales: mood, energy and sleep quality
// -----------------------------------------------------------------------------
// 1 = lowest, 5 = highest, so options[value - 1] is the matching option.
//
// Why a file of its own? These lists used to live in scale-picker.tsx, which is
// a 'use client' file. When a Server Component imports something from a client
// file, it only gets a REFERENCE ("the browser has this"), not the real list.
// A plain file without 'use client' works on both sides.
// -----------------------------------------------------------------------------
export type ScaleOption = { emoji: string; label: string }

/** Exactly five options. TypeScript complains if one is missing. */
export type ScaleOptions = readonly [
  ScaleOption,
  ScaleOption,
  ScaleOption,
  ScaleOption,
  ScaleOption,
]

export const MOOD_OPTIONS: ScaleOptions = [
  { emoji: '😞', label: 'Rough' },
  { emoji: '😕', label: 'Meh' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😄', label: 'Great' },
]

export const ENERGY_OPTIONS: ScaleOptions = [
  { emoji: '😴', label: 'Empty' },
  { emoji: '🥱', label: 'Low' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '🤩', label: 'Buzzing' },
]

export const SLEEP_QUALITY_OPTIONS: ScaleOptions = [
  { emoji: '😫', label: 'Awful' },
  { emoji: '😕', label: 'Poor' },
  { emoji: '😐', label: 'OK' },
  { emoji: '🙂', label: 'Good' },
  { emoji: '😌', label: 'Great' },
]

/** The option closest to a value. Also works for averages: 3.8 -> "Good" (4). */
export function nearestOption(options: ScaleOptions, value: number): ScaleOption {
  const index = Math.round(value) - 1
  // Keep the index inside 0–4, so this can never return undefined.
  return options[Math.min(options.length - 1, Math.max(0, index))]
}
