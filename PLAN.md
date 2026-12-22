# Get Better: Plan & Progress

This file tracks **where we are** between sessions. The full spec is in [`docs/BRIEF.md`](docs/BRIEF.md).

---

## 👉 Start here (handover, last updated 21 Dec 2026)

### Where we are
- ✅ Milestones **1–4 done and tested** (foundation, check-in, meds, dashboard).
- The dashboard is on the branch `feat/dashboard`. It needs to be merged into `main`.
- ⏭️ **Next: Milestone 5, PWA + push** (install the app on your phone, and get reminders).

### What to do next
1. **You:** merge `feat/dashboard` into `main`, if you haven't yet.
2. **You:** open the project folder in Claude Code and type:
   > /spec 5

### Good to know for the next session
- Push notifications and cron jobs are good topics for `/implement learn`.
- The dashboard hasn't been tried on a real phone or with a real screen reader. Milestone 5 needs a real phone
  anyway, so check the charts then.
- The `reviewer` agent didn't see the 5 fixes made during milestone 4's `/verify`. They were checked in the
  browser and with tests.
- Small leftovers from milestone 4 are in the Parking lot.

### The workflow (one milestone at a time)
| Step | Command | What happens |
|---|---|---|
| 1 | `/spec 5` | Claude writes a short spec. You approve it once. |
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

### Milestone 4 documents (done)
- What we agreed to build, and why: [`spec.md`](docs/features/04-dashboard/spec.md)
- What was checked, fixed and left open: [`verify.md`](docs/features/04-dashboard/verify.md)

---

## Map of the code (where things live)

| Area | Files |
|---|---|
| Auth | `src/proxy.ts` + `src/lib/supabase/proxy.ts` (redirects, session refresh) · `src/lib/auth.ts` (`requireUser()`) · `src/app/login/` |
| Supabase clients | `src/lib/supabase/server.ts`, `client.ts` · generated types `database.types.ts` |
| Dates / 04:00 rule | `src/lib/dates.ts` · user's time zone + today: `src/lib/settings.ts` |
| Check-in (Today + past days) | `src/components/check-in/` (`day-view.tsx` loads data, `check-in-form.tsx`, `use-autosave.ts`, …) · actions `src/app/(app)/day/actions.ts` |
| Meds | `src/lib/meds.ts` (constants, helpers) · `src/lib/meds-data.ts` (queries) · `src/components/meds/` · actions `src/app/(app)/meds/actions.ts` · pages `src/app/(app)/meds/` |
| Dashboard | `src/lib/dashboard.ts` (the maths) · `dashboard-text.ts` (sentences) · `dashboard-data.ts` (query) · `src/components/dashboard/` (cards + charts) · page `src/app/(app)/dashboard/` |
| Mood/energy/sleep scales | `src/lib/scales.ts` (emoji + labels, shared by check-in and dashboard) |
| Validation (Zod) | `src/lib/validation/day.ts`, `meds.ts` |
| Styles | `src/app/globals.css` (colour tokens, `.field` `.btn-primary` `.btn-secondary` `.card` `.chip`) |
| Database | `supabase/migrations/` (3 migrations, all pushed) |
| Tests | `*.test.ts` next to the code (`src/lib/`: dates, dashboard, dashboard-text, format, scales) · `vitest.config.ts` |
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
| Food logging | **Tap chips for now**; typed foods + AI in M7 | You find chips abstract; changing later is cheap (same groups, additive column). |
| Doses per day | **Several per med** (`times_of_day` list + `slot` per log) | `as_needed` is a special slot, used alone. |
| Dose per time | **One dose field per chosen time** (`dose_by_slot` jsonb) | e.g. a higher dose in the morning than at midday. |
| Dose history | **Each tick saves a copy of the dose** (`dose_logs.dose`), looked up on the server | Old days keep showing what you took after a dose change. Older ticks are NULL = unknown. |
| Meds toggles | **Top of Today**, grouped by time of day | Easy to tick during the day. |
| Side effects | Meds tab + "+ Side effect" link on Today | Full history in Meds, quick capture on Today. |
| Unticked dose | Saved as `taken = false`, shown neutrally | Never shown as "missed" or in red. |
| Tab bar | Wrapped in `<Suspense>` | `usePathname()` is request-time on dynamic routes. |
| Food group values | snake_case keys in DB, labels in `src/lib/food-groups.ts` | Labels can change without a migration. Keep DB CHECK + TS list in sync. |
| AI cost | Haiku 5.5 for parsing/tagging, Sonnet 5.5 for weekly summary | Estimated under ~25 kr/year. Set a spend limit in the Claude Console. |

## Milestones

Sizes: **S** = 1–2 evenings · **M** = 1–2 weeks of evenings · **L** = several weeks. (Claude's first guesses: change them freely.)

- [x] **1. Foundation**: scaffold, Supabase schema + RLS, auth, tab layout, Settings support resources (Livslinien, 112) + not-medical-advice line. Sign-ups disabled.
- [x] **2. Today / check-in (taps)**: 04:00 day boundary, mood/energy/sleep/food/drinks/notes, autosave + local draft, exercise, backfill via `/day/YYYY-MM-DD`.
- [x] **3. Meds & supplements**
  - [x] Meds tab: list, add, edit, stop/reactivate, delete with confirm
  - [x] Several times a day, a dose per time, dose saved with each tick (migrations 2 + 3)
  - [x] "Meds today" toggles at the top of Today (and past days)
  - [x] Side-effect notes (Meds tab, med page, Today)
  - [x] Per-med page: details, 30-day history grid, its side effects
- [x] **4. Dashboard** (M): week overview, mood + 7-day average, sleep/energy/exercise, food variety, "Logged X of last 30 days"
- [ ] **5. PWA + push** (M): manifest, service worker (Serwist), install prompt, push subscription, DST-safe cron ← **next**
  - Add `/api/cron` to `PUBLIC_PATHS` in `src/lib/supabase/proxy.ts` (protected by `CRON_SECRET` instead), and exclude PWA files from the proxy matcher.
- [ ] **6. Rule-based messages + low-mood safety net** (S): with cooldowns
- [ ] **7. AI quick input** (M): Haiku parsing → preview → confirm, Zod validation, fallback to tap form
  - [ ] **Typed food logging**: "What did you eat?" → AI suggests food groups → chips stay editable. Add a `foods text[]` column. Same AI call as quick input.
  - Needs `ANTHROPIC_API_KEY` in `.env.local` (and later Vercel). Server-only secrets get their own `import 'server-only'` module, not `src/lib/env.ts`.
- [ ] **8. AI tagging + weekly summary + patterns + "That's not right"** (M)
- [ ] **9. Export, settings, polish, empty states, a11y pass, deploy to Vercel** (M)

## Parking lot (not now)

Ideas that come up mid-feature land here, one line each, and stay until you pick them.

- The v2 ideas (WHO-5, goals, life markers, Garmin, doctor report) are in [`docs/BRIEF.md`](docs/BRIEF.md) under "Nice-to-have".
- Open a past day from the Dashboard (it's in the brief, but wasn't in milestone 4's spec).
- Dashboard: with only one average value, the average line is invisible (`trend-chart.tsx`).
- Dashboard: at 320 px wide, the first two date labels almost touch.
- Pin `react-is` to exactly the same version as React (remove the `^` in `package.json`).
- Visual redesign of the whole app, maybe with the `frontend-design` skill. Suggested timing: after milestone 8, before the polish + a11y pass in 9.
- Offline check-ins: answers saved without a connection are only sent when you open that same day again, although the app says "It'll sync when you're back online". Send leftover drafts from other days when the app opens.
