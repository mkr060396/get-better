@AGENTS.md

# Get Better: project notes

- Progress lives in `PLAN.md`: read its "Start here" section first. Update it at the end of every milestone.
- The full project spec is `docs/BRIEF.md`.
- The app stores **sensitive health data**. Never put any of it in a search query or a URL.
- Next.js 16 with **Cache Components**: anything that reads cookies/session (incl. `requireUser()`) or `params` must render inside `<Suspense>`. `proxy.ts` replaces `middleware.ts`.
- Every page/Server Action that touches data starts with `requireUser()` (`src/lib/auth.ts`). RLS is on for every table. Input is validated with Zod on the server (`src/lib/validation/`).
- Schema changes = new file in `supabase/migrations/`, then `npm run db:push` and `npm run db:types`. The user runs both, because they use the real database: stop and ask before testing code that needs them. Never edit a migration that's already pushed.
- DB `CHECK` constraints and the matching TypeScript lists (e.g. `src/lib/food-groups.ts`) must stay in sync.
- Dates: a day starts at **04:00** in the user's time zone. Use `src/lib/dates.ts` and `src/lib/settings.ts`. Any field on a day can be missing (partial days).
- Styling: plain Tailwind v4, tokens + shared classes in `src/app/globals.css`. No component library.
- Tone/safety hard rules: no guilt, no streaks, nothing shown as "missed" or in red, never recommend starting/stopping/changing meds or supplements.
- Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`. Claude's versions are in `.claude/harness.json`. They run `npx next typegen` before the type check, because types like `PageProps` are generated and missing in a fresh copy of the repo.
- Tests: Vitest, next to the code (`src/lib/dates.test.ts`). Keep logic in pure functions in `src/lib/` so it's easy to test. Files that import `server-only` can't be loaded in tests.
- Tailwind scans Markdown too, including `docs/features/`. Never write a made-up class with square brackets in any file: it breaks the build (see Gotchas in `PLAN.md`).

## Workflow

One feature (= milestone in `PLAN.md`) at a time, each on its own `feat/<slug>` branch off `main`. Skills in `.claude/skills/`, started by the user:

1. `/spec <milestone>`: spec + recommended mode, one approval
2. `/implement` or `/implement learn`: build it (`learn` = the user writes the key parts)
3. `/verify`: all checks, done-criteria with evidence, `reviewer` agent
4. `/finish`: update `PLAN.md`, draft commit + PR (the user approves git)

- Anytime: `/research <topic>` before a new library or pattern. Every ~3 features: `/retro`.
- A Stop hook runs the `quickChecks` from `.claude/harness.json` when `src/` has uncommitted changes.
- Good topics for `learn` mode here: RLS policies, push notifications, cron jobs, structured AI output.
- `/finish` also brings "Start here", the code map, Gotchas and Decisions in `PLAN.md` up to date.
- New ideas go in the Parking lot in `PLAN.md`, not into the current feature.
- Git: the user runs it, or approves it first.
