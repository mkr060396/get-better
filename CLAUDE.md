@AGENTS.md

# Get Better: project notes

- Progress lives in `PLAN.md`: read its "Start here" section first. Update it at the end of every milestone.
- The full project spec is `docs/BRIEF.md`.
- Next.js 16 with **Cache Components**: anything that reads cookies/session (incl. `requireUser()`) must render inside `<Suspense>`. `proxy.ts` replaces `middleware.ts`.
- Every page/Server Action that touches data starts with `requireUser()` (`src/lib/auth.ts`). RLS is on for every table.
- Schema changes = new file in `supabase/migrations/`, then `npm run db:push` and `npm run db:types`.
- Styling: plain Tailwind v4, tokens + shared classes in `src/app/globals.css`. No component library.
- Tone/safety hard rules: no guilt, no streaks, never recommend starting/stopping/changing meds or supplements.
- Checks: `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`.
- Tests: Vitest, next to the code (`src/lib/dates.test.ts`). Keep logic in pure functions in `src/lib/` so it's easy to test. Files that import `server-only` can't be loaded in tests.
- Tailwind scans Markdown too, including `docs/features/`. Never write a made-up class with square brackets in any file: it breaks the build (see Gotchas in `PLAN.md`).

## Workflow

One feature (= milestone in `PLAN.md`) at a time, each on its own `feat/<slug>` branch off `main`. Skills in `.claude/skills/`, started by the user:

1. `/spec <milestone>`: spec + recommended mode, one approval
2. `/implement` or `/implement learn`: build it (`learn` = the user writes the key parts)
3. `/verify`: all checks, done-criteria with evidence, `reviewer` agent
4. `/finish`: update `PLAN.md`, draft commit + PR (the user approves git)

- Anytime: `/research <topic>` before a new library or pattern. Every ~3 features: `/retro`.
- A Stop hook runs the type check and tests when `src/` has uncommitted changes.
- New ideas go in the Parking lot in `PLAN.md`, not into the current feature.
- Git: the user runs it, or approves it first.
