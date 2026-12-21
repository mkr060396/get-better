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

# --- Evening reminder ---
# "Secret" key (sb_secret_...). Bypasses RLS! Server only, never NEXT_PUBLIC_.
SUPABASE_SECRET_KEY=
# Generate with: npx web-push generate-vapid-keys
NEXT_PUBLIC_VAPID_PUBLIC_KEY=
VAPID_PRIVATE_KEY=
VAPID_SUBJECT=mailto:you@example.com
# Any long random string; protects the reminder route (/api/cron/reminder).
CRON_SECRET=

# --- Needed in later milestones ---
ANTHROPIC_API_KEY=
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

### 5. Deploy to Vercel

1. Check that sign-ups are off (step 3.6): from now on the login page is public.
2. On [vercel.com](https://vercel.com): **Add New → Project**, and import this repo.
3. Add the variables from step 2 under **Environment Variables**, then deploy.
   After changing one later, redeploy: running versions keep the old value.
4. Open the address on your phone, log in, and install the app from **Settings**.

[`vercel.json`](vercel.json) holds the rest: servers in Frankfurt, and the reminder at
21:00 Danish time (it can arrive up to 15 minutes later on the free plan). The schedule
only runs on the production deployment.

## Scripts

| Script | What it does |
|---|---|
| `npm run dev` | Dev server |
| `npm run build` | Production build (also catches Cache Components errors) |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript checks |
| `npm test` | Unit tests (Vitest) |
| `npm run db:push` | Apply `supabase/migrations/*.sql` to the linked project |
| `npm run db:types` | Regenerate `src/lib/supabase/database.types.ts` |
