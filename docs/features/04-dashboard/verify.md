# Verify: Milestone 4, Dashboard

20 Dec 2026 · branch `feat/dashboard` (nothing committed yet) · compared with `main`

## Result: green, manual test list passed ✅

The first round (19 Dec) found 1 must-fix and 4 should-fixes. All five are fixed, and all checks pass.
The manual test list below passed on 20 Dec 2026. Next step: `/finish`.

The `reviewer` agent looked at the code **before** the fixes. It has not reviewed the fixes themselves.

## Checks

Run again after the fixes.

| Check | Result |
|---|---|
| Type check | ✅ |
| Tests | ✅ 74 of 74 (17 new) |
| Lint | ✅ |
| Build | ✅ `/dashboard` is partially prerendered, as intended |

## Done when

| # | Criterion | Verdict | Evidence |
|---|---|---|---|
| 1 | "Last 7 days" card, "–" when not logged | ✅ | `summariseWeek` and `formatNumber` tests. Drawn with one mood only: the 6 other rows show "–". Logged zeros show as 0. |
| 2 | Mood chart: dots, average line, gaps | ✅ | `rollingAverage` and `buildTrend` tests. Drawn with 15 moods and a 12-day gap: 15 dots, and the line breaks at the gap. |
| 3 | Energy, sleep and movement charts | ✅ | All three draw and handle gaps. Movement without minutes is now counted and explained. |
| 4 | Food variety: per day + the 8 groups | ✅ | Tests for unique groups and order. Bars and all 8 chips drawn correctly. |
| 5 | "Logged X of the last 30 days" | ✅ | `countLoggedDays` tests follow the rule in Decisions. No "missed" or "streak" in the text. |
| 6 | Friendly text with little or no data | ✅ | Drawn with 0, 1, 2 and 3 logged moods: the mood chart appears at 3. |

**How this was checked**
- The real components with made-up days, in light and dark mode, at 375 and 320 px wide.
- The real app, logged in, against a fake in-memory database.
- Both were temporary and lived outside the project. They are not saved tests.

**Not checked:** a real phone and a real screen reader. (Real data was checked in the manual test list.)

## Findings

### Fixed

| # | What was wrong | Fix | How it was confirmed |
|---|---|---|---|
| 1 | **Must fix.** The dashboard could miss a check-in you just made, and the Back button could show an old copy. | `refresh()` after every successful save in `src/app/(app)/day/actions.ts` | Both cases failed in the browser before the fix and work after it. Typing a note during a refresh keeps the text and the focus. |
| 2 | Movement without minutes looked as if it wasn't logged. | Its own card with the count and an explanation | Added 2 walks without minutes in the browser, plus tests |
| 3 | Screen readers didn't hear the day's value in a chart. | `role="status"` and `aria-live` on the tooltip | Both are there when stepping with the arrow keys. Not heard with a real screen reader. |
| 4 | "Your first check-in" was wrong after a long break. | "Your next check-in will show up here 🌱" | Drawn with no data, and with only a 32-day-old entry |
| 5 | Some small functions had no tests. | New `src/lib/dashboard-text.ts`, `weeklyTicks` moved to `src/lib/dashboard.ts` | 17 new tests |

**Good to know about fix 1:** each autosave now also reloads the data for the page you're on. That's a
few small extra queries per save.

### Open nits

- With only one average value, the average line is invisible (`trend-chart.tsx`).
- `react-is` can drift from React: pin it to `19.3.1` without the `^`.
- `docs/BRIEF.md:130` mentions opening a past day from the Dashboard. It isn't in the spec: add it to the
  Parking lot.
- At 320 px wide, the first two date labels almost touch.

## Manual test list

**All 5 passed** on 20 Dec 2026, done by Maria, logged in with real data, in the desktop app's browser pane.

1. **Fresh data:** tap a mood on Today, then open Dashboard right away. The new mood is there within a
   couple of seconds.
2. **Movement:** add one on Today, check the Dashboard, then remove it again. The Dashboard follows.
3. **Reload:** reload `/dashboard`. The numbers stay the same and match what you logged.
4. **Phone size:** at 375 px wide, scroll through all the cards and tap a day in a chart. The little box
   fits on the screen.
5. **Hidden page:** open Dashboard, go to Meds, then come back. The charts still fill the card.
