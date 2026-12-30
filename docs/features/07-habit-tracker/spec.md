# Milestone 7: Habit tracker (size M)

Branch: `feat/habit-tracker` · Status: **approved 23 Dec 2026**

## Goal

You create your own habits, tick them on Today, and see on the Dashboard how it's been going.
Rare ones, like every second Sunday, show up by themselves on the right day.

## Done when

1. You can add a habit with a name, an optional emoji, and one of three schedules: every day, X times a
   week, or set days (a first date + every 1, 2, 3… weeks). You can edit, pause, resume and delete it.
2. Today and past days show a "Habits" card under Meds with only the habits that belong to that day. One
   tap ticks or unticks. "X times a week" shows its count, like "1 of 3 this week".
3. A habit on set days can be moved to the next day with one tap, and undone. Moving again works, and so
   does moving it from yesterday to today. The schedule itself doesn't change.
4. A habit on set days that isn't ticked is gone the next day and comes back on its next date.
   The Habits page says when that is, like "Next: Sun 3 Jan".
5. The Dashboard has one card with one line per active habit: "4 of the last 7 days", "Last done 20 Dec",
   or "No ticks yet".
6. Nothing says "missed", nothing is red, there are no streaks. If habits can't be loaded, the check-in
   works exactly as before.

## Decisions

| Question | Choice | Why |
|---|---|---|
| How are set days saved? | **First date + every N weeks** | The weekday follows from the date, so the two can never disagree. |
| How is a move saved? | **As a status on the day's log row: `done` or `moved`** | No third table. "Moved" on Sunday means "also show it on Monday". One row per day, so a day can't be both. |
| When does a habit show on a day? | **The schedule says so, or the day before is `moved`, or the day has a log** | The last part keeps old days correct after you pause a habit or change its schedule. |
| Unticking, or undoing a move | **Deletes the row** | No row = nothing to say about that day. |
| Where can you move from? | **Today and yesterday** | From older days it would land on another past day. You can still tick those. |
| After tapping "Tomorrow" | **It stays in place as "moved to tomorrow", with an "Undo" button** | Nothing jumps while you tap. |
| "This week" | **Monday to Sunday**, the week of the day you're looking at | Same as the weekly summary table. |
| More ticks than planned | "4 this week" instead of "4 of 3" | Reads better, and the habit stays tickable. |
| Dashboard line | **Every day / X a week:** "4 of the last 7 days". With none in 7 days, and for set days: "Last done 20 Dec" | Never shows a zero. |
| Do ticks count as a check-in? | **No.** Not for "Logged X of 30 days", nor the 21:00 reminder | Same as meds. |
| No habits for the day | **No card on Today** | Same as meds. |
| Where do you manage habits? | **A tab of its own**, between Meds and Settings | Your call while building: easier to find than a link in Settings. |

## Database (one new migration)

- **`habits`**: `name`, `emoji`, `schedule` (`daily`, `weekly_count`, `set_days`), `times_per_week` (1–6),
  `first_date`, `every_weeks` (1–12), `active`. A `CHECK` makes sure each schedule has exactly its own fields.
- **`habit_logs`**: `habit_id`, `date`, `status` (`done`, `moved`). Unique per habit and date.
- Both: RLS policy, grants, `updated_at` trigger, and the `(habit_id, user_id)` foreign key, as in the first
  migration.

## Not doing

- Calendar overview or phone reminders per habit (Parking lot)
- Typing a number, like a step count
- Several weekdays in one habit, "the first Sunday of the month", or a time of day
- A history page per habit, charts, or sorting by hand (they show in the order you made them)
- Habits in gentle messages or AI. Milestones 8 and 9 can build on this

## Constraints

- `requireUser()` first in every page and action, Zod on all input, RLS on both tables.
- "Today" comes from `src/lib/settings.ts` (04:00 rule). Date maths uses `addDays`, never local time.
- Habit names can be private: never in a URL or a log. Supabase filters end up in the URL too, so filter
  only on ids and dates, and pick by status in code.
- The schedule and status lists in TypeScript match the `CHECK` constraints.
- Tone: no guilt, no streaks, never "missed", no red.
- Plain Tailwind, the existing shared classes, tap targets at least 44 px high.

## Plan

Each step leaves the `quickChecks` (type check + tests) green.

- [x] **1. The schedule logic.** Pure functions: does this habit show on this day, can it be moved,
  when is it next due, how many this week.
  - Files: `src/lib/habits.ts`, `src/lib/dates.ts` (start of the week, and a "Sun 3 Jan" label)
  - Tests (`habits.test.ts`, `dates.test.ts`): every 1, 2 and 3 weeks, before the first date, across New Year
    and the clock change, moved once and twice, moved onto its own next date, moved then ticked, paused with
    and without a log, week count on a Monday and a Sunday
- [x] **2. The database.** Two tables, with constraints and RLS.
  - Files: a new file in `supabase/migrations/`, then `src/lib/supabase/database.types.ts` (generated)
  - **Stop here:** you run `npm run db:push` and `npm run db:types` before step 3 starts
- [x] **3. Load and save.** Row → habit, the queries, and the actions: create, update, pause, delete, set status.
  - Files: `src/lib/habits.ts`, `src/lib/habits-data.ts`, `src/lib/validation/habits.ts`,
    `src/app/(app)/habits/actions.ts`
  - Tests (`validation/habits.test.ts`): each schedule needs its own fields and drops the others, emoji is one
    symbol (also flags and skin tones), unknown status is rejected
- [x] **4. The Habits page.** List with "Next: …", a paused section, add and edit form, pause, delete with confirm.
  - Files: `src/app/(app)/habits/` (list, new, edit), `src/components/habits/habit-form.tsx`,
    `habit-manage.tsx`, the tab in `src/components/bottom-nav.tsx`
- [x] **5. The card on Today.** Chips to tick, the week count, "Tomorrow" / "Move to today", and "Undo".
  - Files: `src/components/habits/habits-today-card.tsx`, `src/components/check-in/day-view.tsx`
- [x] **6. The card on the Dashboard.** Also visible when there are no check-ins yet.
  - Files: `src/lib/habits.ts` (the sentence), `src/components/dashboard/habits-card.tsx`,
    `src/app/(app)/dashboard/page.tsx`
  - Tests (`habits.test.ts`): each sentence, day 7 and day 8 back, moved doesn't count as done, no forbidden words
- [x] **7. Look at it.** *(Looks: with made-up habits. Behaviour: in the real app, with a "Test" habit, now deleted. Not tried: habits that fail to load.)* Phone size, light and dark mode, keyboard, long names, and habits that fail to load.

## Risks

- **There's only the real database.** Test with a habit called "Test" and delete it afterwards. Its ticks go
  with it.
- **A pushed migration can't be edited.** That's why the logic comes first: it shows whether the columns fit.
- **Supabase returns at most 1000 rows by default.** A year of daily ticks would push out the rare habits, and
  "Last done" would be wrong without any error. So load the newest 30 logs *per habit*, not all logs.
- **Undoing yesterday's move after also moving it today** leaves today's move in place. You can undo that one too.
- **Changing a schedule** also changes which unticked past days show the habit. Ticked days always keep it.
- **Every autosave reloads Today's data,** so the habit query runs each time. Run it alongside the others, and
  load only the days it needs.

## Mode

`normal`. `learn` was recommended for steps 1 and 2, but you chose speed, with a reading guide at the end.
