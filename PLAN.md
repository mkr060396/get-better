# Get Better: Plan & Progress

This file tracks **where we are** between sessions. The full spec is in [`docs/BRIEF.md`](docs/BRIEF.md).

---

## 👉 Start here (handover, last updated 30 Dec 2026)

### Where we are
- ✅ Milestones **1–7 done** (foundation, check-in, meds, dashboard, PWA + push, gentle messages, habit tracker).
- The habit tracker is on the branch `feat/habit-tracker`. It goes live when its pull request is merged into
  `main` and deployed.
- The new database tables are already in the real database, so there's nothing to push.
- **Next up: milestone 8, AI quick input.**

### What to do next
1. **You:** merge the habit tracker's pull request on GitHub, if you haven't yet.
2. **You:** once it's deployed, do phone tests 3 and 4 in milestone 7's
   [`verify.md`](docs/features/07-habit-tracker/verify.md).
3. **You:** some tests for milestones [5](docs/features/05-pwa-push/verify.md) and
   [6](docs/features/06-gentle-messages/verify.md) aren't ticked. Do them, or tick them if you already did.
4. **You:** start the next milestone in Claude Code with:
   > /spec 8

### Good to know for the next session
- The app is public now, but only you can log in. It uses the same real database as your computer.
- Small leftovers from milestones 5, 6 and 7 are in their `verify.md` ("Nice to have" or "Left as they are"). Bigger ones are in the
  Parking lot.
- Bugs with old text in a form can be hidden by `npm run dev`. Test those in a production build
  (`npm run build`, then `npx next start`).
- Milestone 8 is the first one with AI. It needs an `ANTHROPIC_API_KEY`, and it's a good one for `learn` mode.
- The habit tracker was added on 23 Dec 2026, so later milestones moved down one. The specs for 4–6 still use
  the old numbers (AI was 7 and 8, polish was 9).
- Never log a fake low mood to look at the support card: it would start the real 7-day cooldown.
- The dashboard hasn't been tried with a real screen reader yet.
- What you see when habits can't be loaded was only checked by reading the code, not with a real failure.

### The workflow (one milestone at a time)
| Step | Command | What happens |
|---|---|---|
| 1 | `/spec 8` | Claude writes a short spec. You approve it once. |
| 2 | `/implement` or `/implement learn` | Claude builds it, or you write the key parts with guidance. |
| 3 | `/verify` | All checks + an independent review + a short manual test list. |
| 4 | `/finish` | Updates this file, drafts commit + PR. You approve git. |

Extra: `/research <topic>` before something new · `/retro` every ~3 milestones.
Each milestone gets a folder in `docs/features/` with its spec and verify report.

### Daily commands (run in the project folder)
| What | Command |
|---|---|
| Start the app | `npm run dev` → http://localhost:3000 |
| Checks | `npm run typecheck` · `npm run lint` · `npm test` · `npm run build` |
| Apply a new migration to Supabase | `npm run db:push` (do this BEFORE testing new code) |
| Regenerate DB types | `npm run db:types` |
| What's applied in Supabase? | `npx supabase migration list --remote` |

### Milestone 7 documents (done)
- What we agreed to build, and why: [`spec.md`](docs/features/07-habit-tracker/spec.md)
- What was checked, fixed and left open: [`verify.md`](docs/features/07-habit-tracker/verify.md)

---

## Map of the code (where things live)

| Area | Files |
|---|---|
| Auth | `src/proxy.ts` + `src/lib/supabase/proxy.ts` (redirects, session refresh) · `src/lib/auth.ts` (`requireUser()`) · `src/app/login/` |
| Supabase clients | `src/lib/supabase/server.ts`, `client.ts` · `admin.ts` (secret key, skips RLS: **only** for the reminder route) · generated types `database.types.ts` |
| Dates / 04:00 rule | `src/lib/dates.ts` · user's time zone + today: `src/lib/settings.ts` |
| Check-in (Today + past days) | `src/components/check-in/` (`day-view.tsx` loads data, `check-in-form.tsx`, `use-autosave.ts`, `new-day-guard.tsx` reloads an old page, …) · actions `src/app/(app)/day/actions.ts` |
| Meds | `src/lib/meds.ts` (constants, helpers) · `src/lib/meds-data.ts` (queries) · `src/components/meds/` · actions `src/app/(app)/meds/actions.ts` · pages `src/app/(app)/meds/` |
| Dashboard | `src/lib/dashboard.ts` (the maths) · `dashboard-text.ts` (sentences) · `dashboard-data.ts` (query) · `src/components/dashboard/` (cards + charts) · page `src/app/(app)/dashboard/` |
| Habits | `src/lib/habits.ts` (schedule rules + texts) · `habits-data.ts` (queries) · `src/components/habits/` (form, card on Today, `fresh-on-return.tsx`) · `src/components/dashboard/habits-card.tsx` · actions `src/app/(app)/habits/actions.ts` · pages `src/app/(app)/habits/` |
| Gentle messages: which one | `src/lib/messages.ts` (rules, texts, limits, cooldowns) · `messages-data.ts` (query) · actions `src/app/(app)/messages-actions.ts` ("shown" and "hide") |
| Gentle messages: where on the page | `src/lib/message-slots.ts` (top, under "Done", or nowhere) · `src/components/messages/` |
| Support links (Livslinien, 112) | `src/components/support-links.tsx`, used in Settings and on the support card |
| Installable app | `src/app/manifest.ts` · `public/icons/` · `public/sw.js` (service worker: shows notifications) · `src/lib/install-prompt.ts` · `src/components/pwa/` |
| Reminder: on/off + test | `src/components/settings/reminder-card.tsx` · `src/lib/push-client.ts` (browser side) · `push.ts` (texts, helpers) · actions `src/app/(app)/settings/actions.ts` |
| Reminder: sending at 21:00 | `vercel.json` (the schedule) → `src/app/api/cron/reminder/route.ts` → `src/lib/reminder.ts` (the rule) → `push-send.ts` |
| Env variables | `src/lib/env.ts` (public) · `env-server.ts` (secrets, server only) |
| Mood/energy/sleep scales | `src/lib/scales.ts` (emoji + labels, shared by check-in and dashboard) |
| Validation (Zod) | `src/lib/validation/day.ts`, `habits.ts`, `meds.ts`, `messages.ts`, `push.ts` |
| Styles | `src/app/globals.css` (colour tokens, `.field` `.btn-primary` `.btn-secondary` `.card` `.chip`) |
| Database | `supabase/migrations/` (5 migrations, all pushed) |
| Tests | `*.test.ts` next to the code (`src/lib/`: dates, dashboard, dashboard-text, format, habits, message-slots, messages, push, reminder, scales, service-worker, validation/habits, validation/messages, validation/push) · `vitest.config.ts` |
| AI harness | `.claude/`: `skills/`, `agents/`, `hooks/check-on-stop.mjs`, `settings.json`, `harness.json` (branch + check commands; run `/add-harness` to update) |

## Gotchas (things that bit us)

- **Next.js 16 is newer than Claude's training.** Read `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`). `middleware.ts` is now `proxy.ts`.
- **Cache Components is on:** anything reading cookies, the session, `params` or `usePathname()` on a dynamic route must be inside `<Suspense>`, or the build fails.
- **Reading the clock (`new Date()`, `Date.now()`) in a Server Component:** only after `await requireUser()`. It creates the Supabase client (`src/lib/supabase/server.ts`), which first calls `await io()` = wait for a real request. That line must stay BEFORE `createServerClient()`, because Supabase reads the clock right away. Otherwise Next.js reports an "unstable value" when it prefetches the page.
- **New migration = `npm run db:push` before testing.** A missing column shows as a vague "Couldn't save" in the UI; the real error is in the dev-server terminal.
- **Never edit a migration that's already pushed.** Add a new file instead.
- **Supabase CLI 3.x defaults to a local DB (needs Docker).** Our npm scripts add `--remote`. Add it yourself for other `npx supabase db …` commands.
- **Tailwind scans every text file in the project** (code comments AND Markdown like this file). Never write a made-up arbitrary-value class (a utility name followed by square brackets with placeholder dots inside) anywhere, or Tailwind generates broken CSS and the build fails. Describe it in words instead.
- **Call `refresh()` after a successful save** (see `src/app/(app)/day/actions.ts`). Without it, the dashboard could miss a check-in you just made, and the Back button could show an old copy. The price: each autosave also reloads the data for the page you're on.
- **Don't import lists or constants from a `'use client'` file into a Server Component.** You get a reference, not the real value. Put them in a plain file, like `src/lib/scales.ts`.
- **Recharts needs `react-is` in the same version as React.** A mismatch can make charts render empty. Update them together.
- **The harness's last step is `/finish`, not `/ship`:** Claude Code reserves the name `/ship`, so a project skill with that name never loads.
- `.env*` files are blocked for Claude by your permission settings: you edit `.env.local` / `.env.example` yourself (template in README).
- **A phone keeps the app in memory for days.** A page can still show yesterday's form. `NewDayGuard` reloads it, so wrap every new page where you fill in something for "today".
- **A new public address needs two things:** the proxy must let it through (`PUBLIC_PATHS`, or the matcher in `src/proxy.ts`), and it needs its own protection. A redirect to the login quietly breaks `sw.js` and scheduled jobs.
- **Supabase filters become part of the web address,** and addresses end up in logs. Never filter on something that says anything about your health, like a message's key. Filter on dates or ids, and pick the rest in code. Data you save is not part of the address.
- **Next.js keeps a page in memory when you go to another tab in the app.** Its `useState` values are still old when you come back. A `useLayoutEffect` cleanup runs when the page is hidden, so that's the place to reset something (see `today-messages.tsx`). For a whole form, wrap it in `FreshOnReturn`.
- **An edit form can show old values after saving,** because the new ones arrive a moment later. Give the form a `key` made of the saved values, so it starts over (see `habits/[id]/edit/page.tsx`). It only shows in a production build.
- **`redirect()` works by throwing an error.** If you wrap a Server Action that redirects in `try/catch`, call `unstable_rethrow(error)` first in the `catch` (see `habit-manage.tsx`).
- **Supabase returns at most 1000 rows, without any error.** For "the newest logs of each habit", put the limit on the embedded table, so it counts per habit (see `habits-data.ts`).
- **"Exists on the page" is not "seen".** A card far below the screen has already run its effects. Use an `IntersectionObserver` when it matters (see `message-card.tsx`).
- **Vercel only runs schedules on the production deployment.** After changing an env variable, redeploy: running versions keep the old value.
- **The repo is public.** No personal health details, medicine names or keys in code, docs or commit messages.

## Decisions made

| Decision | Choice | Why |
|---|---|---|
| UI components | **Plain Tailwind** (no shadcn) | Your call. Shared styles are small `@apply` classes in `globals.css`. |
| Tests | **Vitest**, for pure logic in `src/lib/` | The harness needs tests; same tool as your workout planner. |
| Charts | **Recharts** (added in M4) | Simple, well documented. |
| Dashboard time range | **Fixed 30 days** | Matches "logged X of the last 30 days". A longer view has nothing to show yet. |
| A "logged" day | **At least one check-in field filled, or one exercise** | Tapping and then clearing a value leaves an empty row, which shouldn't count. |
| 7-day average | That day + the 6 before, **needs 3 logged days** | One single day shouldn't look like a trend. |
| Meds on the dashboard | **Not in v1** | Each med page already has a 30-day history. |
| Supabase | **Hosted, EU region** (no local Docker stack) | Docker isn't installed. Migrations are still SQL files in the repo. |
| Next.js caching | **Cache Components ON** (template default) | Becomes the default in the next major. |
| Auth check | `getClaims()` in proxy + `requireUser()` in every page/action + RLS | Proxy = fast redirect; `requireUser` = real check; RLS = last line of defence. |
| Enums in DB | `text` + `CHECK` constraints | Easier to change later than Postgres ENUMs. |
| Cross-user safety | Composite FKs `(x_id, user_id)` | A row can't link to another user's parent row. |
| Check-in saving | **Autosave + "Done" button** | Every tap saves itself; Done gives the "finished" moment. |
| Mood/energy input | **Emoji faces** with word labels | Quick to read when tired; labels for screen readers. |
| Sleep hours input | **− / + stepper**, 0.5 h steps from 7 h | Same pattern as the drink counters. |
| Food logging | **Tap chips for now**; typed foods + AI in M8 | You find chips abstract; changing later is cheap (same groups, additive column). |
| Doses per day | **Several per med** (`times_of_day` list + `slot` per log) | `as_needed` is a special slot, used alone. |
| Dose per time | **One dose field per chosen time** (`dose_by_slot` jsonb) | e.g. a higher dose in the morning than at midday. |
| Dose history | **Each tick saves a copy of the dose** (`dose_logs.dose`), looked up on the server | Old days keep showing what you took after a dose change. Older ticks are NULL = unknown. |
| Meds toggles | **Top of Today**, grouped by time of day | Easy to tick during the day. |
| Side effects | Meds tab + "+ Side effect" link on Today | Full history in Meds, quick capture on Today. |
| Unticked dose | Saved as `taken = false`, shown neutrally | Never shown as "missed" or in red. |
| Tab bar | Wrapped in `<Suspense>` | `usePathname()` is request-time on dynamic routes. |
| Food group values | snake_case keys in DB, labels in `src/lib/food-groups.ts` | Labels can change without a migration. Keep DB CHECK + TS list in sync. |
| Hosting | **Vercel, already in M5** | A phone needs an HTTPS address to install the app and get push. |
| Service worker | **Small and hand-written**, no Serwist | Serwist is mainly for offline caching, which v1 doesn't have. |
| 21:00 all year | **One Vercel Schedule in Danish time** (beta) | Vercel handles daylight saving. Backup plan in milestone 5's spec. |
| "Checked in" for the reminder | **Mood or energy filled in** | One coffee tapped at noon shouldn't cancel the evening reminder. |
| Reminder on/off | **Per device: a saved subscription = on** | One source of truth. `reminder_time` and `reminders_enabled` in the DB are unused for now. |
| Gentle messages | **At most one a day, and nothing else while mood is very low** | Several cards would be noise. A tip about water feels wrong on a very bad day. |
| When a message counts as shown | **After 1 second in view** | Too early, and the support card could be on cooldown for a week without being seen. |
| Meds message | **Only about ticking,** never about taking | No tick doesn't mean not taken, and the app never gives advice about doses. |
| Cards and tapping | **A card never appears or moves things while you tap** | Everything autosaves, so a jump could save a wrong answer. |
| Habit tracker | **In v1, before the AI milestones** | Quick input and the weekly summary can then be built with habits in mind. |
| Habit on set days | **First date + every N weeks** | The weekday follows from the date, so the two can never disagree. |
| Moving a habit to the next day | **A `moved` status on that day's log** | No third table, and the schedule itself doesn't change. |
| Habit not ticked | **It's gone the next day, and nothing says so** | No guilt. "Next: Sun 3 Jan" on the Habits page covers the remembering. |
| Habit ticks and check-ins | **A tick doesn't count as a check-in** | Same as meds: not for "Logged X of 30 days", nor for the 21:00 reminder. |
| AI cost | Haiku 5.5 for parsing/tagging, Sonnet 5.5 for weekly summary | Estimated under ~25 kr/year. Set a spend limit in the Claude Console. |

## Milestones

Sizes: **S** = up to a day · **M** = 2–3 days · **L** = longer, so split it. (Based on how long milestones 4–6 really took.)

- [x] **1. Foundation**: scaffold, Supabase schema + RLS, auth, tab layout, Settings support resources (Livslinien, 112) + not-medical-advice line. Sign-ups disabled.
- [x] **2. Today / check-in (taps)**: 04:00 day boundary, mood/energy/sleep/food/drinks/notes, autosave + local draft, exercise, backfill via `/day/YYYY-MM-DD`.
- [x] **3. Meds & supplements**
  - [x] Meds tab: list, add, edit, stop/reactivate, delete with confirm
  - [x] Several times a day, a dose per time, dose saved with each tick (migrations 2 + 3)
  - [x] "Meds today" toggles at the top of Today (and past days)
  - [x] Side-effect notes (Meds tab, med page, Today)
  - [x] Per-med page: details, 30-day history grid, its side effects
- [x] **4. Dashboard** (M): week overview, mood + 7-day average, sleep/energy/exercise, food variety, "Logged X of last 30 days"
- [x] **5. PWA + push** (M): manifest, service worker, install card, reminder switch + test button, reminder at 21:00, first deploy to Vercel
- [x] **6. Rule-based messages + low-mood safety net** (S): five gentle messages and a support card, with cooldowns
- [x] **7. Habit tracker** (M): your own habits with three kinds of schedules, tick them on Today, move one to the next day, one line each on the Dashboard, and a Habits tab
- [ ] **8. AI quick input** (M) ← **next**: Haiku parsing → preview → confirm, Zod validation, fallback to tap form
  - [ ] **Typed food logging**: "What did you eat?" → AI suggests food groups → chips stay editable. Add a `foods text[]` column. Same AI call as quick input.
  - Needs `ANTHROPIC_API_KEY` in `.env.local` (and later Vercel). Server-only secrets get their own `import 'server-only'` module, not `src/lib/env.ts`.
- [ ] **9. AI tagging + weekly summary + patterns + "That's not right"** (M)
- [ ] **10. Export, settings, polish, empty states, a11y pass** (M). Already deployed in M5.

## Parking lot (not now)

Ideas that come up mid-feature land here, one line each, and stay until you pick them.

- The v2 ideas (WHO-5, goals, life markers, Garmin, doctor report) are in [`docs/BRIEF.md`](docs/BRIEF.md) under "Nice-to-have".
- Open a past day from the Dashboard (it's in the brief, but wasn't in milestone 4's spec).
- Dashboard: with only one average value, the average line is invisible (`trend-chart.tsx`).
- Dashboard: at 320 px wide, the first two date labels almost touch.
- Pin `react-is` to exactly the same version as React (remove the `^` in `package.json`).
- Visual redesign of the whole app, maybe with the `frontend-design` skill. Suggested timing: after milestone 9, before the polish + a11y pass in 10.
- Habits: a calendar overview of what's due when. Not needed for now, "next due" covers the remembering.
- Habits: a phone reminder on the day a habit is due.
- Meds form: it's still filled in the next time you open "Add", and saving without a connection shows an error page. Same fix as in the habit form (`fresh-on-return.tsx`, a `key` with the saved values on the edit page, and the try/catch).
- Offline check-ins: answers saved without a connection are only sent when you open that same day again, although the app says "It'll sync when you're back online". Send leftover drafts from other days when the app opens.
- After "Hide" on a message, keyboard and screen reader users lose their place on the page. Fits the a11y pass in 10.
- Turn off `logging.serverFunctions` in `next.config.ts`: while developing, Next.js prints everything you save, notes included, in your own terminal.
