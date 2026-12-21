# Milestone 4: Dashboard (size M)

Branch: `feat/dashboard` · Status: **approved 19 Dec 2026**

## Goal

Open `/dashboard` and see, within a few seconds, how the last week went and whether things
are slowly moving in a better direction. No guilt, no streaks.

## Done when

1. A **"Last 7 days"** card shows mood, sleep, food variety, movement and drinks. Anything not
   logged shows "–", never 0.
2. The **mood chart** shows a dot per logged day and a smoothed 7-day average line over 30 days.
   Days without a mood are gaps: no zero, no crash.
3. **Energy, sleep and movement** each have a 30-day chart that handles missing days the same way.
4. **Food variety** shows groups per day (30 days), plus which of the 8 groups came up in the
   last 7 days.
5. **"Logged X of the last 30 days"** is shown, counted by the rule in Decisions. No streaks, and
   nothing is called "missed".
6. With no data, or fewer than 3 logged days for a chart, a friendly text replaces that chart.

## Decisions

| Question | Choice | Why |
|---|---|---|
| Time range | **Fixed 30 days**, no control | Matches "X of the last 30 days". A 90-day view has nothing to show yet. |
| What is a "logged" day? | **At least one check-in field filled, or one exercise** | A row alone isn't enough: tapping and then clearing a value leaves an empty row behind. |
| Meds on the dashboard | **Not in v1** | Each med page already has a 30-day history. |
| "This week" | **Last 7 days including today** | A Monday-based week would be nearly empty every Monday. |
| 7-day average | The day itself + the 6 days before. Averages only logged days, and needs **at least 3** of them, otherwise a gap | One single day shouldn't look like a trend. |
| Drinks | Water and coffee/tea: average per logged day. Alcohol: total | "0.4 alcohol a day" says very little. |

## Not doing

- Time range control, 90-day view, zoom
- Meds, side effects or ⚡/🪫 notes on the dashboard
- Weekly AI summary and patterns (milestone 8), gentle messages and low-mood card (milestone 6)
- v2 ideas: WHO-5, goals, life markers, Garmin, doctor report
- Comparisons such as "worse than last week"
- Any database change: the existing tables already have everything

## Constraints

- `requireUser()` first, and everything that reads data sits inside `<Suspense>`.
- Days come from `getUserToday()` and `addDays()` (the 04:00 rule), never from `new Date()`.
- `null` = not logged, `0` = logged as zero. Keep them apart everywhere.
- Calculations are pure functions in `src/lib/`, with tests.
- Plain Tailwind with the existing colour tokens. Nothing in red.
- No health data in URLs or search queries.
- Each chart gets a short text summary, so it also works with a screen reader.

## Plan

Each step leaves the `quickChecks` (type check + tests) green.

- [x] **1. Day list + logged count.** Turn database rows into one item per day, with gaps, and
  count logged days.
  - Files: `src/lib/dashboard.ts`
  - Tests (`src/lib/dashboard.test.ts`): missing days, all-empty row, exercise-only day, 0 vs null
- [x] **2. 7-day average.**
  - Files: `src/lib/dashboard.ts`
  - Tests: gaps, fewer than 3 values, the first day of the chart uses the 6 days before it
- [x] **3. Last-7-days numbers + food coverage.**
  - Files: `src/lib/dashboard.ts`
  - Tests: no data, partial days, exercise without minutes, duplicate groups across days
- [x] **4. Load data + first cards.** One loader for 36 days (30 + 6 for the average). Show
  "Logged X of the last 30 days", the "Last 7 days" card and the empty state.
  - Files: `src/lib/dashboard-data.ts`, `src/app/(app)/dashboard/page.tsx`,
    `src/components/dashboard/week-card.tsx`
  - Also move the mood/energy/sleep labels from `scale-picker.tsx` to `src/lib/scales.ts`
    (see Risks)
- [x] **5. Mood chart.** Install `recharts`, and `react-is` in the same version as React. Run the
  full build right away.
  - Files: `package.json`, `src/components/dashboard/trend-chart.tsx`, `dashboard/page.tsx`
- [x] **6. Energy, sleep and movement charts.** Reuse the trend chart for energy and sleep, and
  add a bar chart for movement minutes.
  - Files: `src/components/dashboard/bar-chart.tsx`, `trend-chart.tsx`, `dashboard/page.tsx`
- [x] **7. Food variety.** Bars for groups per day, plus the 8 groups as neutral chips.
  - Files: `src/components/dashboard/food-card.tsx`, `dashboard/page.tsx`
- [x] **8. Polish.** Texts for "not enough days yet", text summaries, dark mode, narrow phone.
  - Files: `src/components/dashboard/*`

## Risks

- **Recharts + React 19:** an npm dry run keeps the old `react-is` 16 (ESLint's tools brought it
  in). A mismatch with React 19 can make charts render empty, so step 5 installs the matching one.
- **Recharts + Cache Components:** new combination in this project. That's why step 5 starts with
  one chart and a full build.
- **Labels in a client file:** `MOOD_OPTIONS` lives in a `'use client'` file. A Server Component
  importing it gets a reference, not the actual list. Hence `src/lib/scales.ts`.
- **Next.js keeps visited pages hidden in the background:** check that the dashboard shows a mood
  you just tapped on Today, and that charts have the right width when you come back.
- **Exercise without minutes** is allowed. Count the session, and say under the chart that
  sessions without minutes have no bar.
- **Little real data:** the database is the real one, so no fake rows in it. Charts are checked
  with made-up data on a temporary local page, deleted before `/verify`.

## Recommended mode

`normal`: mostly UI and charts, which you already know. The new part is the 7-day average, and it
gets commented code, tests and a walkthrough.
