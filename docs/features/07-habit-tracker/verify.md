# Verify: Milestone 7, habit tracker

Round 2, checked 23 Dec 2026 on `feat/habit-tracker` (nothing committed yet), compared with `main`.

**Result: ready for `/finish`.** Manual tests 1 and 2 worked, and all checks were run again (30 Dec 2026). All checks are green, and every "must
fix" and "should fix" is fixed. The reviewer hasn't read the last small fixes (end of round 2), but I tried
them in a production build.

## Checks

| Check | Result |
|---|---|
| Type check | ✅ |
| Tests | ✅ 330 passed, 14 files |
| Lint | ✅ |
| Build | ✅ |

## Done when

"Real app" = tried logged in, against the real database, with a habit called "Test" (now deleted).

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | Add with three schedules, edit, pause, resume, delete | ✅ | `validation/habits.test.ts`. Real app: all of it, also adding, editing and deleting twice in a row |
| 2 | Today and past days show only that day's habits, one tap ticks, week count | ✅ | `habits.test.ts` (`showsOn`, `countDoneInWeek`). Real app: tick, untick, two quick taps, "1 of 2 this week" |
| 3 | Move to the next day, undo, move again, yesterday to today | ✅ | `habits.test.ts` (moved once, twice, onto its own next date). Real app: all but moving twice |
| 4 | Unticked is gone the next day, and the page says when it's next due | ✅ | `habits.test.ts` (`nextDue`). Real app: "Next: today", "tomorrow" and "Wed 30 Dec" |
| 5 | One Dashboard line per active habit | ✅ | `habits.test.ts` (`habitSummary`). Real app: "Last done today", "1 of the last 7 days", and gone when paused |
| 6 | No "missed", red or streaks. If habits fail to load, the check-in works | ⚠️ | Test with forbidden words. Loading failure: only from the code, not tried with a real failure |

## Review findings

From the `reviewer` agent, which only read the code.

### Round 1: all fixed, except two choices

- **Must fix:** the "Add habit" form was still filled in the next time you opened it.
- **Should fix:** the Back button could show a deleted habit, and saving without a connection replaced the page
  with an error.
- **Nice to have:** a failed query is now logged, a paused habit can undo a move, two functions moved to
  `habits.ts` with tests, a comment, and headings that shared an id.

### Round 2: all fixed

- **Must fix:** after saving an edit, the form could show the old values when you opened it again. Saving then
  would have put them back. Caused by the first fix. It only showed in a production build, not with `npm run dev`.
- **Nice to have:** Today and past days shared a heading id, a habit deleted on another device stayed on Today,
  and an inaccurate comment.

### Left as they are

- Unticking a habit that's only on the page because of its tick makes it disappear, so you can't tick it again
  there. Happens after pausing it or changing its schedule.
- Today can say "0 of 3 this week". "3 times a week" might feel softer.
- The medicine form has the same old-values and no-connection problems. In the Parking lot.

## Manual test list

**Now**, on the computer (`npm run dev`, logged in):

1. [x] **Add a habit you really want, then tap "+ Add habit" again.** The form is empty.
2. [x] **Tick it on Today, then reload.** It's still ticked, and the Dashboard shows it.

**After deploying**, on the phone:

3. [ ] **Open the app.** All five tabs fit, and nothing jumps when you tick a habit.
4. [ ] **The next day:** yesterday's tick is gone from Today, and an "every day" habit is ready to tick again.
