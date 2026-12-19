# Get Better 🌱

A phone-first PWA for gently tracking mood, energy, sleep, meds, food variety,
exercise and drinks, with one ~30-second evening check-in.

- **Progress & roadmap:** see [`PLAN.md`](PLAN.md)
- **Stack:** Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind v4 · Supabase (Postgres + Auth, EU) · Vercel

> Not medical advice. The app never recommends starting, stopping or changing medication or supplements.

---

## Setup (Windows / PowerShell)

### 1. Install dependencies

```powershell
npm install
```

### 2. Environment variables

Create `.env.local` in the project root (it's git-ignored) with:

```dotenv
# Supabase dashboard -> Project Settings -> API Keys
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
# "Publishable" key (sb_publishable_...). Safe in the browser; RLS protects data.
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_xxx

# --- Needed in later milestones ---
# "Secret" key (sb_secret_...). Bypasses RLS! Server only, never NEXT_PUBLIC_.
SUPABASE_SECRET_KEY=
ANTHROPIC_API_KEY=
# Generate with: npx web-push generate-vapid-keys
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:you@example.com
# Any long random string; protects the cron reminder route.
CRON_SECRET=
```

The same block should also live in `.env.example` (committed, no real values).

### 3. Supabase project (one-time)

1. Create a project on [supabase.com](https://supabase.com) in an **EU region** (e.g. Frankfurt).
2. Log the CLI in and link it (find the ref in the project URL):

   ```powershell
   npx supabase login
   ```

   ```powershell
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```

3. Apply the migrations (creates all tables + RLS):

   ```powershell
   npm run db:push
   ```

4. Regenerate TypeScript types from the real schema:

   ```powershell
   npm run db:types
   ```

5. Create your user: Dashboard → **Authentication → Users → Add user** (email + password, auto-confirm).
6. **Disable sign-ups:** Dashboard → **Authentication → Sign In / Providers** → turn off **Allow new users to sign up**.

### 4. Run

```powershell
npm run dev
```

Open <http://localhost:3000>.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (also catches Cache Components errors) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm test` | Unit tests (Vitest) |
| `npm run db:push` | Apply `supabase/migrations/*.sql` to the linked project |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` |
