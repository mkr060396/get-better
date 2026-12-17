@AGENTS.md

# Get Better: project notes

- Progress lives in `PLAN.md`: read its "Start here" section first. Update it at the end of every milestone.
- The full project spec is `docs/BRIEF.md`.
- Next.js 16 with **Cache Components**: anything that reads cookies/session (incl. `requireUser()`) must render inside `<Suspense>`. `proxy.ts` replaces `middleware.ts`.
- Every page/Server Action that touches data starts with `requireUser()` (`src/lib/auth.ts`). RLS is on for every table.
- Schema changes = new file in `supabase/migrations/`, then `npm run db:push` and `npm run db:types`.
- Styling: plain Tailwind v4, tokens + shared classes in `src/app/globals.css`. No component library.
- Tone/safety hard rules: no guilt, no streaks, never recommend starting/stopping/changing meds or supplements.
- Checks: `npm run typecheck`, `npm run lint`, `npm run build`.
