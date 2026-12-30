'use client'
// -----------------------------------------------------------------------------
// HabitForm: add or edit a habit
// -----------------------------------------------------------------------------
// One form for both: pass `habit` to edit. Only the name is required.
//
// Each schedule has its own fields, and all of them live in state the whole time.
// So you can look at another schedule and come back without losing what you chose.
// Only the fields of the chosen schedule are sent.
//
// Next.js keeps pages in memory, so two things make sure you never see old values:
//   <FreshOnReturn>   starts over when you leave the page
//   key={...}         starts over when the server sends something newer
// Both are in the pages that use this form.
// -----------------------------------------------------------------------------
import { useRouter } from 'next/navigation'
import { useId, useState, useTransition } from 'react'
import { createHabit, updateHabit } from '@/app/(app)/habits/actions'
import {
  MAX_EVERY_WEEKS,
  MAX_TIMES_PER_WEEK,
  SAVE_FAILED,
  SCHEDULE_KINDS,
  scheduleText,
  type Habit,
  type HabitSchedule,
  type ScheduleKind,
} from '@/lib/habits'

const KIND_LABEL: Record<ScheduleKind, string> = {
  daily: 'Every day',
  weekly_count: 'X times a week',
  set_days: 'On set days',
}

type Props = {
  /** Omit for "add new". */
  habit?: Habit
  today: string
}

export function HabitForm({ habit, today }: Props) {
  const router = useRouter()
  const emojiHintId = useId() // "add" and "edit" can be in memory at the same time
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const saved = habit?.schedule
  const [name, setName] = useState(habit?.name ?? '')
  const [emoji, setEmoji] = useState(habit?.emoji ?? '')
  const [kind, setKind] = useState<ScheduleKind>(saved?.kind ?? 'daily')
  const [timesPerWeek, setTimesPerWeek] = useState(
    saved?.kind === 'weekly_count' ? saved.timesPerWeek : 3,
  )
  const [firstDate, setFirstDate] = useState(saved?.kind === 'set_days' ? saved.firstDate : today)
  const [everyWeeks, setEveryWeeks] = useState(saved?.kind === 'set_days' ? saved.everyWeeks : 1)

  function buildSchedule(): HabitSchedule {
    if (kind === 'weekly_count') return { kind, timesPerWeek }
    if (kind === 'set_days') return { kind, firstDate, everyWeeks }
    return { kind }
  }

  function submit(event: React.FormEvent) {
    event.preventDefault() // we save it ourselves, no full page post
    setError(null)
    const input = { name, emoji, schedule: buildSchedule() }

    startTransition(async () => {
      try {
        const result = habit
          ? await updateHabit({ id: habit.id, habit: input })
          : await createHabit(input)
        if (!result.ok) return setError(result.error)
        router.push('/habits')
      } catch {
        // No connection. Without this catch, an error page would replace the form, and
        // what you typed would be gone.
        setError(SAVE_FAILED)
      }
    })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      <div className="flex gap-3">
        <label className="flex min-w-0 flex-1 flex-col gap-1.5">
          <span className="text-sm font-medium">Name</span>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            maxLength={80}
            placeholder="e.g. Water the plants"
            autoComplete="off"
            className="field"
          />
        </label>
        <label className="flex w-24 shrink-0 flex-col gap-1.5">
          <span className="text-sm font-medium">Emoji</span>
          <input
            value={emoji}
            onChange={(e) => setEmoji(e.target.value)}
            placeholder="🪴"
            autoComplete="off"
            aria-describedby={emojiHintId}
            className="field text-center"
          />
        </label>
      </div>
      <p id={emojiHintId} className="-mt-3 text-xs text-muted">
        The emoji is optional.
      </p>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">How often?</legend>
        <div className="flex flex-wrap gap-2">
          {SCHEDULE_KINDS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={kind === option}
              onClick={() => setKind(option)}
              className="chip"
            >
              {KIND_LABEL[option]}
            </button>
          ))}
        </div>
      </fieldset>

      {kind === 'weekly_count' && (
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Times a week</legend>
          <div className="flex flex-wrap gap-2">
            {/* 1, 2, 3 … 6. Array.from builds a list of a given length. */}
            {Array.from({ length: MAX_TIMES_PER_WEEK }, (_, index) => index + 1).map((count) => (
              <button
                key={count}
                type="button"
                aria-pressed={timesPerWeek === count}
                onClick={() => setTimesPerWeek(count)}
                className="chip min-w-11 justify-center"
              >
                {count}
              </button>
            ))}
          </div>
          <p className="mt-2 text-xs text-muted">On any days you like.</p>
        </fieldset>
      )}

      {kind === 'set_days' && (
        <div className="flex flex-col gap-3">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">First time</span>
            <input
              type="date"
              value={firstDate}
              onChange={(e) => setFirstDate(e.target.value)}
              required
              className="field"
            />
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-medium">Repeat</span>
            <select
              value={everyWeeks}
              onChange={(e) => setEveryWeeks(Number(e.target.value))}
              className="field"
            >
              {Array.from({ length: MAX_EVERY_WEEKS }, (_, index) => index + 1).map((weeks) => (
                <option key={weeks} value={weeks}>
                  {weeks === 1 ? 'Every week' : `Every ${weeks} weeks`}
                </option>
              ))}
            </select>
          </label>
          {/* Says it back in words, because the weekday comes from the date you picked.
              The box is always there: screen readers only announce changes inside an
              element they already know. */}
          <p aria-live="polite" className="text-sm text-muted">
            {firstDate && `That's: ${scheduleText({ kind, firstDate, everyWeeks })}`}
          </p>
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-3 text-sm text-warn">
          {error}
        </p>
      )}

      <button type="submit" disabled={isPending} className="btn-primary w-full">
        {isPending ? 'Saving…' : habit ? 'Save changes' : 'Add'}
      </button>
    </form>
  )
}
