# Get Better: Plan & Progress

This file tracks **where we are** between sessions. The full spec is in [`docs/BRIEF.md`](docs/BRIEF.md).

---

## 👉 Start here (handover, last updated 17 Dec 2026)

### Where we are
- ✅ Milestones **1–3 done and tested** (foundation, check-in, meds incl. a dose per time of day).
- ⏭️ **Next: Milestone 4, the Dashboard.**

### Do first, before any new work
1. **Commit Milestone 3** (it isn't committed yet; M1 and M2 are):
   ```powershell
   git add .
   ```
   ```powershell
   git commit -m "Milestone 3: meds & supplements, multi-dose toggles, dose per time, side effects"
   ```
2. **Check the Next.js "Issues" badge** (bottom/top corner in dev, showed "7 Issues"). Paste them into the new session so they get looked at. They were never investigated.

### How to start the new session
Paste something like this to Claude:
> Continue the Get Better project in `C:\Users\mkr06\projects\get-better`. Read `PLAN.md` (start with the "Start here" section) and `docs/BRIEF.md`, then start Milestone 4 (Dashboard). Here are the Next.js dev issues: …

### Daily commands (run in the project folder)
| What | Command |
|---|---|
| Start the app | `npm run dev` → http://localhost:3000 |
| Checks | `npm run typecheck` · `npm run lint` · `npm run build` |
| Apply a new migration to Supabase | `npm run db:push` (do this BEFORE testing new code) |
| Regenerate DB types | `npm run db:types` |
| What's applied in Supabase? | `npx supabase migration list --remote` |

### Milestone 4 plan (not started)
Install **Recharts** (already approved). Build on `/dashboard`:
- "This week" overview: mood, sleep, food variety, exercise, drinks
- Mood trend: daily dots + smoothed **7-day rolling average** line
- Sleep, energy and exercise trends
- Food variety: groups per day + weekly coverage of the 8 groups
- **"Logged X of the last 30 days"**, never streaks
- Empty states: graphs explain they need a few days of data
- Must handle missing values (partial days) without breaking

Open questions to ask before building (UX choices):
- Time range control (7 / 30 / 90 days?) or fixed views?
- What counts as a "logged" day: any `day_entries` row, or only rows with a mood?
- How to show meds on the dashboard (if at all) in v1?

---

## Map of the code (where things live)

| Area | Files |
|---|---|
| Auth | `src/proxy.ts` + `src/lib/supabase/proxy.ts` (redirects, session refresh) · `src/lib/auth.ts` (`requireUser()`) · `src/app/login/` |
| Supabase clients | `src/lib/supabase/server.ts`, `client.ts` · generated types `database.types.ts` |
| Dates / 04:00 rule | `src/lib/dates.ts` · user's time zone + today: `src/lib/settings.ts` |
| Check-in (Today + past days) | `src/components/check-in/` (`day-view.tsx` loads data, `check-in-form.tsx`, `use-autosave.ts`, …) · actions `src/app/(app)/day/actions.ts` |
| Meds | `src/lib/meds.ts` (constants, helpers) · `src/lib/meds-data.ts` (queries) · `src/components/meds/` · actions `src/app/(app)/meds/actions.ts` · pages `src/app/(app)/meds/` |
| Validation (Zod) | `src/lib/validation/day.ts`, `meds.ts` |
| Styles | `src/app/globals.css` (colour tokens, `.field` `.btn-primary` `.btn-secondary` `.card` `.chip`) |
| Database | `supabase/migrations/` (3 migrations, all pushed) |

## Gotchas (things that bit us)

- **Next.js 16 is newer than Claude's training.** Read `node_modules/next/dist/docs/` before using an API (see `AGENTS.md`). `middleware.ts` is now `proxy.ts`.
- **Cache Components is on:** anything reading cookies, the session, `params` or `usePathname()` on a dynamic route must be inside `<Suspense>`, or the build fails.
- **New migration = `npm run db:push` before testing.** A missing column shows as a vague "Couldn't save" in the UI; the real error is in the dev-server terminal.
- **Never edit a migration that's already pushed.** Add a new file instead.
- **Supabase CLI 3.x defaults to a local DB (needs Docker).** Our npm scripts add `--remote`. Add it yourself for other `npx supabase db …` commands.
- **Tailwind scans every text file in the project** (code comments AND Markdown like this file). Never write a made-up arbitrary-value class (a utility name followed by square brackets with placeholder dots inside) anywhere, or Tailwind generates broken CSS and the build fails. Describe it in words instead.
- `.env*` files are blocked for Claude by your permission settings: you edit `.env.local` / `.env.example` yourself (template in README).

## Decisions made

| Decision | Choice | Why |
|---|---|---|
| UI components | **Plain Tailwind** (no shadcn) | Your call. Shared styles are small `@apply` classes in `globals.css`. |
| Charts | **Recharts** (install in M4) | Simple, well documented. |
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
| Dose per time | **One dose field per chosen time** (`dose_by_slot` jsonb) | e.g. Elvanse morning 40 mg / midday 20 mg. |
| Dose history | **Each tick saves a copy of the dose** (`dose_logs.dose`), looked up on the server | Old days keep showing what you took after a dose change. Older ticks are NULL = unknown. |
| Meds toggles | **Top of Today**, grouped by time of day | Easy to tick during the day. |
| Side effects | Meds tab + "+ Side effect" link on Today | Full history in Meds, quick capture on Today. |
| Unticked dose | Saved as `taken = false`, shown neutrally | Never shown as "missed" or in red. |
| Tab bar | Wrapped in `<Suspense>` | `usePathname()` is request-time on dynamic routes. |
| Food group values | snake_case keys in DB, labels in `src/lib/food-groups.ts` | Labels can change without a migration. Keep DB CHECK + TS list in sync. |
| AI cost | Haiku 5.5 for parsing/tagging, Sonnet 5.5 for weekly summary | Estimated under ~25 kr/year. Set a spend limit in the Claude Console. |

## Milestones

- [x] **1. Foundation**: scaffold, Supabase schema + RLS, auth, tab layout, Settings support resources (Livslinien, 112) + not-medical-advice line. Sign-ups disabled.
- [x] **2. Today / check-in (taps)**: 04:00 day boundary, mood/energy/sleep/food/drinks/notes, autosave + local draft, exercise, backfill via `/day/YYYY-MM-DD`.
- [x] **3. Meds & supplements**
  - [x] Meds tab: list, add, edit, stop/reactivate, delete with confirm
  - [x] Several times a day, a dose per time, dose saved with each tick (migrations 2 + 3)
  - [x] "Meds today" toggles at the top of Today (and past days)
  - [x] Side-effect notes (Meds tab, med page, Today)
  - [x] Per-med page: details, 30-day history grid, its side effects
  - [ ] ⚠️ Not committed yet (see "Do first")
- [ ] **4. Dashboard**: week overview, mood + 7-day average, sleep/energy/exercise, food variety, "Logged X of last 30 days" ← **next**
- [ ] **5. PWA + push**: manifest, service worker (Serwist), install prompt, push subscription, DST-safe cron
  - Add `/api/cron` to `PUBLIC_PATHS` in `src/lib/supabase/proxy.ts` (protected by `CRON_SECRET` instead), and exclude PWA files from the proxy matcher.
- [ ] **6. Rule-based messages + low-mood safety net** (with cooldowns)
- [ ] **7. AI quick input**: Haiku parsing → preview → confirm, Zod validation, fallback to tap form
  - [ ] **Typed food logging**: "What did you eat?" → AI suggests food groups → chips stay editable. Add a `foods text[]` column. Same AI call as quick input.
  - Needs `ANTHROPIC_API_KEY` in `.env.local` (and later Vercel). Server-only secrets get their own `import 'server-only'` module, not `src/lib/env.ts`.
- [ ] **8. AI tagging + weekly summary + patterns + "That's not right"**
- [ ] **9. Export, settings, polish, empty states, a11y pass, deploy to Vercel**
