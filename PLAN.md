# Get Better: Plan & Progress

Source of truth for the spec: the original project brief (`prompt.md`).
This file tracks **where we are** between sessions.

## Status

**Current:** ✅ Milestone 1 (Foundation) built. ⏳ Waiting on Supabase project setup (see README → Setup).
**Next:** Milestone 2 (Today / check-in, taps only).

## Decisions made

| Decision | Choice | Why |
|---|---|---|
| UI components | **Plain Tailwind** (no shadcn) | Your call. Shared styles live as small `@apply` classes in `globals.css` (`.field`, `.btn-primary`, `.btn-secondary`, `.card`). |
| Charts | **Recharts** (install in M4) | Simple, well documented. |
| Supabase | **Hosted, EU region** (no local Docker stack) | Docker isn't installed. Migrations are still SQL files in the repo. |
| Next.js caching | **Cache Components ON** (template default) | Becomes the default in the next major. Rule: anything reading cookies/session goes inside `<Suspense>`. |
| Auth check | `getClaims()` in proxy + `requireUser()` in every page/action + RLS | Proxy = fast redirect; `requireUser` = real check; RLS = last line of defence. |
| Enums in DB | `text` + `CHECK` constraints | Easier to change later than Postgres ENUMs. |
| Cross-user safety | Composite FKs `(x_id, user_id)` | A row can't link to another user's parent row. |
| Food group values | snake_case keys in DB, labels in `src/lib/food-groups.ts` | Labels can change without a migration. Keep DB CHECK + TS list in sync. |

## Milestones

- [x] **1. Foundation**
  - [x] Next.js 16 + TS strict + Tailwind v4 scaffold
  - [x] Supabase CLI + migration for all 11 tables + RLS (`supabase/migrations/`)
  - [x] DB types generated from the real schema (`npm run db:types`)
  - [x] Supabase project linked, migration pushed, app running locally
  - [x] Auth: email/password login, logout, proxy redirect, `requireUser()`
  - [x] Bottom tab layout: Today · Dashboard · Meds · Settings (placeholders)
  - [x] Settings: "Need someone to talk to?" (Livslinien, 112) + not-medical-advice line
  - [ ] **You:** create Supabase project, `.env.local`, `.env.example`, push migrations, create user, disable sign-ups
  - [ ] Verify login end-to-end against the real project
- [ ] **2. Today / check-in (taps):** day entry form, food chips, counters, exercise entry, backfill by date, 04:00 day boundary, local draft
- [ ] **3. Meds & supplements:** CRUD, deactivate, daily taken toggles, side-effect notes
- [ ] **4. Dashboard:** week overview, mood + 7-day average, sleep/energy/exercise, food variety, "Logged X of last 30 days"
- [ ] **5. PWA + push:** manifest, service worker (Serwist), install prompt, push subscription, DST-safe cron (exclude cron + PWA files from proxy matcher)
- [ ] **6. Rule-based messages + low-mood safety net** (with cooldowns)
- [ ] **7. AI quick input:** Haiku parsing → preview → confirm, Zod validation, fallback to tap form
- [ ] **8. AI tagging + weekly summary + patterns + "That's not right"**
- [ ] **9. Export, settings, polish, empty states, a11y pass, deploy to Vercel**

## Notes for later

- Supabase CLI 3.x targets a LOCAL database by default (needs Docker). Our npm scripts pass `--remote` to use the hosted project instead. Add `--remote` yourself when running other `npx supabase db ...` commands.

- `.env*` files are blocked for Claude by your permission settings, so you create `.env.local` / `.env.example` yourself (template in README).
- When the cron route is added (M5), add `/api/cron` to `PUBLIC_PATHS` in `src/lib/supabase/proxy.ts`. It's protected by `CRON_SECRET` instead.
- Server-only secrets (`SUPABASE_SECRET_KEY`, `ANTHROPIC_API_KEY`, …) get their own `import 'server-only'` module, not `src/lib/env.ts`.
