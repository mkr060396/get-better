'use client'
// -----------------------------------------------------------------------------
// HabitsTodayCard: tick the day's habits, or move one to the next day
// -----------------------------------------------------------------------------
// WHICH habits are here was already decided on the server (showsOn in habits.ts).
// This file only shows them and saves your taps.
//
// How a tap feels instant: useOptimistic. It shows a temporary version of the logs
// while the save is running, and then goes back to the real ones from the server.
//
//   tap ─► temporary logs, right away
//       ─► setHabitStatus() saves, and refresh() sends the new real logs
//       ─► temporary version is dropped. Saved: looks the same. Failed: the tap is undone
//
// Why not useState, like the meds card? useState only reads the server's values the
// first time. Here a tap on one day can change another day, and habits are edited on
// another page, so this card must always follow the server.
// -----------------------------------------------------------------------------
import Link from 'next/link'
import { useId, useOptimistic, useState, useTransition } from 'react'
import { setHabitStatus } from '@/app/(app)/habits/actions'
import {
  canMove,
  canUndoMove,
  countDoneInWeek,
  movedText,
  SAVE_FAILED,
  statusOn,
  weekCountText,
  withStatus,
  type Habit,
  type HabitWithLogs,
  type LogStatus,
} from '@/lib/habits'

type Props = { date: string; today: string; items: HabitWithLogs[] }

type Change = { habitId: string; status: LogStatus | null }

export function HabitsTodayCard({ date, today, items }: Props) {
  // Today and a past day can be in memory at the same time, so a fixed id would be
  // there twice, and a screen reader could read out the wrong heading.
  const headingId = useId()
  const [error, setError] = useState<string | null>(null)
  const [, startTransition] = useTransition()

  // The second argument says how one tap changes the list, before the server has answered.
  const [shownItems, applyChange] = useOptimistic(items, (current, change: Change) =>
    current.map((item) =>
      item.habit.id === change.habitId
        ? { ...item, logs: withStatus(item.logs, date, change.status) }
        : item,
    ),
  )

  function save(habitId: string, status: LogStatus | null) {
    setError(null)
    startTransition(async () => {
      applyChange({ habitId, status })
      try {
        const result = await setHabitStatus({ habit_id: habitId, date, status })
        if (!result.ok) setError(result.error)
      } catch {
        // No connection. Without this catch, the whole page would be replaced by an error.
        setError(SAVE_FAILED)
      }
    })
  }

  // Habits on set days get a line of their own, because they have a second button.
  const chips = shownItems.filter(({ habit }) => habit.schedule.kind !== 'set_days')
  const rows = shownItems.filter(({ habit }) => habit.schedule.kind === 'set_days')

  return (
    <section aria-labelledby={headingId} className="card mb-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 id={headingId} className="text-lg font-semibold">
          {date === today ? 'Habits today' : 'Habits'}
        </h2>
        <Link href="/habits" className="inline-flex min-h-11 items-center text-sm text-accent">
          Manage
        </Link>
      </div>

      {chips.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {chips.map(({ habit, logs }) => (
            <li key={habit.id} className="max-w-full">
              <HabitChip
                habit={habit}
                isDone={statusOn(logs, date) === 'done'}
                detail={
                  habit.schedule.kind === 'weekly_count'
                    ? weekCountText(countDoneInWeek(logs, date), habit.schedule.timesPerWeek)
                    : null
                }
                onSave={(status) => save(habit.id, status)}
              />
            </li>
          ))}
        </ul>
      )}

      {rows.length > 0 && (
        <ul className="flex flex-col gap-2">
          {rows.map(({ habit, logs }) => {
            const status = statusOn(logs, date)
            return (
              <li key={habit.id} className="flex items-center justify-between gap-2">
                <HabitChip
                  habit={habit}
                  isDone={status === 'done'}
                  detail={status === 'moved' ? movedText(date, today) : null}
                  onSave={(next) => save(habit.id, next)}
                />
                {(canMove(habit, date, today) || canUndoMove(logs, date, today)) && (
                  <MoveButton
                    name={habit.name}
                    isHidden={status === 'done'}
                    isMoved={status === 'moved'}
                    isToday={date === today}
                    onSave={(next) => save(habit.id, next)}
                  />
                )}
              </li>
            )
          })}
        </ul>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-warn-soft px-4 py-2 text-sm text-warn">
          {error}
        </p>
      )}
    </section>
  )
}

function HabitChip({
  habit,
  isDone,
  detail,
  onSave,
}: {
  habit: Habit
  isDone: boolean
  detail: string | null
  onSave: (status: LogStatus | null) => void
}) {
  return (
    <button
      type="button"
      aria-pressed={isDone}
      onClick={() => onSave(isDone ? null : 'done')}
      className="chip max-w-full min-w-0 py-1.5 text-left"
    >
      {/* Fixed width, so the chip doesn't change size when you tick it */}
      <span aria-hidden="true" className="inline-block w-4 shrink-0 text-center">
        {isDone ? '✓' : '○'}
      </span>
      {habit.emoji && <span aria-hidden="true">{habit.emoji}</span>}
      <span className="min-w-0 break-words">
        {habit.name}
        {detail && <span className="font-normal text-muted"> · {detail}</span>}
      </span>
    </button>
  )
}

/** "Tomorrow" (or "Move to today" on yesterday's page), and "Undo" once it's moved. */
function MoveButton({
  name,
  isHidden,
  isMoved,
  isToday,
  onSave,
}: {
  name: string
  /** Already ticked, so there's nothing to move. */
  isHidden: boolean
  isMoved: boolean
  isToday: boolean
  onSave: (status: LogStatus | null) => void
}) {
  const label = isToday ? 'Tomorrow' : 'Move to today'
  return (
    <button
      type="button"
      onClick={() => onSave(isMoved ? null : 'moved')}
      // "Tomorrow" says too little when a screen reader reads it on its own. The label
      // starts with the visible word, so voice control ("tap Tomorrow") works too.
      aria-label={isMoved ? `Undo moving ${name}` : `${label}: ${name}`}
      // "invisible" hides it for everyone, screen readers too, but it still takes up its
      // space. So the name next to it doesn't get a new width when you tick the habit.
      className={`min-h-11 shrink-0 rounded-lg px-2 text-sm text-accent focus-visible:ring-2 focus-visible:ring-accent focus-visible:outline-none ${isHidden ? 'invisible' : ''}`}
    >
      {isMoved ? 'Undo' : label}
    </button>
  )
}
