// -----------------------------------------------------------------------------
// DayView (Server Component): loads one day's data and renders the check-in
// -----------------------------------------------------------------------------
// Used by both "/" (today) and "/day/[date]" (backfill), so both screens are
// literally the same UI, just like the brief asks.
//
// Runs on the server: it reads the login cookie (via requireUser), so the
// pages render it inside <Suspense>. Only the loaded data is sent to the
// browser, as props for the client components.
// -----------------------------------------------------------------------------
import { notFound, redirect } from 'next/navigation'
import { requireUser } from '@/lib/auth'
import { getTimezone } from '@/lib/settings'
import { formatDayLabel, getLogicalToday, isDateString, relativeDayLabel } from '@/lib/dates'
import { getMedications } from '@/lib/meds-data'
import { isScheduledOn } from '@/lib/meds'
import { MedsTodayCard } from '@/components/meds/meds-today-card'
import { CheckInForm, EMPTY_DAY, type DayValues } from './check-in-form'
import { DayNav } from './day-nav'
import { ExerciseSection } from './exercise-section'
import { NewDayGuard } from './new-day-guard'

/** `date` omitted = today. */
export async function DayView({ date: requestedDate }: { date?: string }) {
  const { supabase } = await requireUser()
  const timeZone = await getTimezone(supabase)
  const today = getLogicalToday(timeZone) // with the 04:00 rule

  if (requestedDate !== undefined) {
    if (!isDateString(requestedDate)) notFound() // e.g. /day/banana -> 404
    // Future dates aren't fillable, and "/day/<today>" should just be "/".
    if (requestedDate >= today) redirect('/')
  }
  const date = requestedDate ?? today
  const isToday = date === today

  // Run all queries at the same time instead of one after the other.
  const [entryResult, exerciseResult, allMeds, doseResult] = await Promise.all([
    supabase
      .from('day_entries')
      .select(
        'mood, energy, sleep_hours, sleep_quality, food_groups, caffeine_count, alcohol_units, water_glasses, energizer_note, drainer_note, note',
      )
      .eq('date', date)
      .maybeSingle(), // 0 or 1 row; no row = nothing logged yet (not an error)
    supabase
      .from('exercises')
      .select('id, type, minutes, effort')
      .eq('date', date)
      .order('created_at'),
    getMedications(supabase),
    supabase.from('dose_logs').select('medication_id, slot, taken, dose').eq('date', date),
  ])

  // Meds to show for this day: scheduled on that date, PLUS any med that has
  // a log that day (so a past day still shows a med you've since stopped).
  const doseLogs = doseResult.data ?? []
  const loggedMedIds = new Set(doseLogs.map((d) => d.medication_id))
  const dayMeds = allMeds.filter((m) => isScheduledOn(m, date) || loggedMedIds.has(m.id))
  const initialTaken = Object.fromEntries(
    doseLogs.map((d) => [`${d.medication_id}:${d.slot}`, d.taken]),
  )
  const loggedDoses = Object.fromEntries(
    doseLogs.map((d) => [`${d.medication_id}:${d.slot}`, d.dose]),
  )

  // Postgres `numeric` can come back as a string in some setups: normalise.
  const entry = entryResult.data
  const initial: DayValues = entry
    ? { ...entry, sleep_hours: entry.sleep_hours === null ? null : Number(entry.sleep_hours) }
    : EMPTY_DAY

  // The guard loads the page again if you come back to it on a later day. Then
  // "Today" and "Yesterday" would point to the wrong day.
  return (
    <NewDayGuard today={today} timeZone={timeZone}>
      <header className="mb-4">
        <h1 className="text-2xl font-semibold">{relativeDayLabel(date, today)}</h1>
        <p className="mt-1 text-muted">
          {isToday ? `${formatDayLabel(date)} · Hey 👋 how was today?` : formatDayLabel(date)}
        </p>
      </header>

      <DayNav date={date} today={today} />

      {/* Why the keys below contain the date: a different day = a fresh component
          with fresh state. Without it, React would reuse the old state when you
          switch days. The prefix ("meds-", "form-") matters too: these two are
          siblings, and siblings must never share the same key. */}

      {/* Only shown once you've added meds; Today stays minimal otherwise. */}
      {dayMeds.length > 0 && (
        <MedsTodayCard
          key={`meds-${date}`}
          date={date}
          today={today}
          meds={dayMeds}
          initialTaken={initialTaken}
          loggedDoses={loggedDoses}
        />
      )}

      <CheckInForm key={`form-${date}`} date={date} isToday={isToday} initial={initial}>
        <ExerciseSection key={date} date={date} initial={exerciseResult.data ?? []} />
      </CheckInForm>
    </NewDayGuard>
  )
}
