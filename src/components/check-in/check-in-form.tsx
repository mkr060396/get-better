'use client'
// -----------------------------------------------------------------------------
// CheckInForm: the evening check-in (also used during the day and for backfill)
// -----------------------------------------------------------------------------
// Data flow:
//   Server (DayView) loads the saved row ──► `initial` prop
//   Local state `values` = what's on screen; every change updates it instantly
//   ...and queues an autosave (see use-autosave.ts). No Save button needed.
//   "Done for today" only flushes any last change and says something kind.
//
// Every field is optional. Partial check-ins are completely fine.
// -----------------------------------------------------------------------------
import { useCallback, useEffect, useState, type ReactNode } from 'react'
import type { Tables } from '@/lib/supabase/database.types'
import { ENERGY_OPTIONS, MOOD_OPTIONS, SLEEP_QUALITY_OPTIONS } from '@/lib/scales'
import type { DayEntryPatch } from '@/lib/validation/day'
import { MessageUnderDone, useMessageEvents } from '@/components/messages/today-messages'
import { FoodChips } from './food-chips'
import { ScalePicker } from './scale-picker'
import { Stepper } from './stepper'
import { readDraft, useAutosave, type SaveStatus, type SyncReport } from './use-autosave'

/** The editable fields of a day entry (everything except ids and timestamps). */
export type DayValues = Pick<
  Tables<'day_entries'>,
  | 'mood'
  | 'energy'
  | 'sleep_hours'
  | 'sleep_quality'
  | 'food_groups'
  | 'caffeine_count'
  | 'alcohol_units'
  | 'water_glasses'
  | 'energizer_note'
  | 'drainer_note'
  | 'note'
>

export const EMPTY_DAY: DayValues = {
  mood: null,
  energy: null,
  sleep_hours: null,
  sleep_quality: null,
  food_groups: null,
  caffeine_count: null,
  alcohol_units: null,
  water_glasses: null,
  energizer_note: null,
  drainer_note: null,
  note: null,
}

// Picked at random on "Done". Warm, short, never about what's missing.
const DONE_MESSAGES = [
  'Thanks for checking in 🌱',
  'Nice one. That counts 💛',
  "Logged. Be kind to yourself tonight 🌙",
  'Done! Small steps add up 🌿',
]

type Props = {
  date: string
  isToday: boolean
  initial: DayValues
  /** Extra sections (exercise) rendered above the Done button. */
  children?: ReactNode
}

export function CheckInForm({ date, isToday, initial, children }: Props) {
  const [values, setValues] = useState<DayValues>(initial)
  const [doneMessage, setDoneMessage] = useState<string | null>(null)

  // Gentle messages need to know if what's on screen is saved yet (see
  // lib/message-slots.ts). useCallback keeps this the same function between renders.
  const reportEvent = useMessageEvents()
  const onSync = useCallback(
    (report: SyncReport) => {
      if (report.type === 'edited') {
        reportEvent({ type: 'edited', hasMood: 'mood' in report.patch })
      } else {
        reportEvent({
          type: 'saved',
          savedAt: report.savedAt,
          stillUnsaved: Object.keys(report.unsaved).length > 0,
          moodStillUnsaved: 'mood' in report.unsaved,
        })
      }
    },
    [reportEvent],
  )
  const { status, errorText, queue, flush } = useAutosave(date, onSync)

  // Restore unsaved changes from a previous visit (e.g. made while offline).
  // This must run in an effect: localStorage only exists in the browser, and
  // the first render has to match the server-rendered HTML.
  useEffect(() => {
    const draft = readDraft(date)
    if (!draft) return
    // eslint-disable-next-line react-hooks/set-state-in-effect -- syncing once from an external store (localStorage) on mount
    setValues((current) => ({ ...current, ...(draft as Partial<DayValues>) }))
    queue(draft)
  }, [date, queue])

  /** Update the screen immediately and queue the change for saving. */
  function update(patch: DayEntryPatch) {
    setValues((current) => ({ ...current, ...(patch as Partial<DayValues>) }))
    setDoneMessage(null)
    queue(patch)
  }

  async function handleDone() {
    reportEvent({ type: 'done' }) // from now on, a message may show under the button
    const allSaved = await flush()
    const touchedAnything = Object.values(values).some((v) => v !== null)
    if (!touchedAnything) {
      setDoneMessage('Even one tap counts. Come back whenever 🙂')
    } else if (allSaved) {
      setDoneMessage(DONE_MESSAGES[Math.floor(Math.random() * DONE_MESSAGES.length)])
    } else {
      setDoneMessage("Saved on your phone for now. It'll sync when you're back online 📶")
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <SaveIndicator status={status} errorText={errorText} />

      <section aria-labelledby="feel-heading" className="card flex flex-col gap-5">
        <h2 id="feel-heading" className="text-lg font-semibold">
          {isToday ? 'How was today?' : 'How was this day?'}
        </h2>
        <ScalePicker
          label="Mood"
          options={MOOD_OPTIONS}
          value={values.mood}
          onChange={(mood) => update({ mood })}
        />
        <ScalePicker
          label="Energy"
          options={ENERGY_OPTIONS}
          value={values.energy}
          onChange={(energy) => update({ energy })}
        />
      </section>

      <section aria-labelledby="sleep-heading" className="card flex flex-col gap-5">
        <h2 id="sleep-heading" className="text-lg font-semibold">
          Sleep last night
        </h2>
        <Stepper
          label="Hours"
          emoji="🛏️"
          value={values.sleep_hours}
          onChange={(sleep_hours) => update({ sleep_hours })}
          step={0.5}
          min={0}
          max={16}
          startAt={7}
          format={(v) => `${v} h`}
        />
        <ScalePicker
          label="Quality"
          options={SLEEP_QUALITY_OPTIONS}
          value={values.sleep_quality}
          onChange={(sleep_quality) => update({ sleep_quality })}
        />
      </section>

      <section aria-label="Food" className="card">
        <FoodChips value={values.food_groups} onChange={(food_groups) => update({ food_groups })} />
      </section>

      <section aria-labelledby="drinks-heading" className="card flex flex-col gap-4">
        <h2 id="drinks-heading" className="text-lg font-semibold">
          Drinks
        </h2>
        <Stepper
          label="Water"
          emoji="💧"
          value={values.water_glasses}
          onChange={(water_glasses) => update({ water_glasses })}
          format={(v) => `${v}`}
        />
        <Stepper
          label="Coffee / tea"
          emoji="☕"
          value={values.caffeine_count}
          onChange={(caffeine_count) => update({ caffeine_count })}
        />
        <Stepper
          label="Alcohol"
          emoji="🍷"
          value={values.alcohol_units}
          onChange={(alcohol_units) => update({ alcohol_units })}
        />
      </section>

      {children}

      <section aria-labelledby="notes-heading" className="card flex flex-col gap-4">
        <h2 id="notes-heading" className="text-lg font-semibold">
          Notes <span className="text-sm font-normal text-muted">(optional)</span>
        </h2>
        <NoteField
          label="⚡ Gave me energy"
          value={values.energizer_note}
          onChange={(energizer_note) => update({ energizer_note })}
          placeholder="e.g. walk in the sun, call with a friend"
        />
        <NoteField
          label="🪫 Drained me"
          value={values.drainer_note}
          onChange={(drainer_note) => update({ drainer_note })}
          placeholder="e.g. long meeting, doomscrolling"
        />
        {/* <details> = native collapsible. Hides the extra field until wanted. */}
        <details open={Boolean(values.note)} className="group">
          <summary className="cursor-pointer py-2 text-sm font-medium text-accent">
            Anything else?
          </summary>
          <NoteField
            label="Note"
            value={values.note}
            onChange={(note) => update({ note })}
          />
        </details>
      </section>

      <button type="button" onClick={handleDone} className="btn-primary w-full">
        {isToday ? 'Done for today' : 'Done'}
      </button>

      {/* role="status" = polite announcement for screen readers */}
      <p role="status" className="min-h-6 text-center font-medium">
        {doneMessage}
      </p>

      <MessageUnderDone />
    </div>
  )
}

function NoteField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string
  value: string | null
  onChange: (value: string | null) => void
  placeholder?: string
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium">{label}</span>
      <textarea
        value={value ?? ''}
        onChange={(e) => onChange(e.target.value === '' ? null : e.target.value)}
        placeholder={placeholder}
        rows={2}
        maxLength={1000}
        className="field resize-none py-3"
      />
    </label>
  )
}

/** Small, calm save status line at the top of the form. */
function SaveIndicator({ status, errorText }: { status: SaveStatus; errorText: string | null }) {
  const text: Record<SaveStatus, string> = {
    idle: 'Everything saves as you go',
    saving: 'Saving…',
    saved: 'Saved ✓',
    offline: "You're offline. Changes are kept on this phone 📶",
    error: errorText ?? "Couldn't save just now. We'll keep trying.",
  }
  const isProblem = status === 'offline' || status === 'error'

  return (
    <p
      aria-live="polite"
      className={`rounded-xl px-4 py-2 text-center text-sm ${
        isProblem ? 'bg-warn-soft text-warn' : 'text-muted'
      }`}
    >
      {text[status]}
    </p>
  )
}
