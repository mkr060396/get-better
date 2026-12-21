# Milestone 5: PWA + push (size M)

Branch: `feat/pwa` · Status: **approved 21 Dec 2026**

## Goal

Get Better sits on your phone's home screen like a normal app, and gives you one friendly nudge
around 21:00 on evenings when you haven't checked in yet.

## Done when

1. On your Android phone, you can install the app from its real web address. It opens without the
   browser bar, with its own icon, and you stay logged in after closing it.
2. Settings has a **reminder switch** for this device. Turning it on asks for permission. If
   permission is blocked, a calm text explains how to allow it again, and the rest of the app works
   as before.
3. **"Send a test"** in Settings makes a notification appear on the phone. Tapping it opens Today.
4. On an evening without a check-in, one reminder arrives between 21:00 and 21:15 Danish time. On an
   evening with a check-in, none arrives.
5. The reminder address answers 401 without the right secret, and also when the secret isn't set.
6. The notification text contains no health data and no guilt.

## Decisions

| Question | Choice | Why |
|---|---|---|
| Deploy now or in milestone 9? | **Now, a basic Vercel deploy** | A phone needs an HTTPS address to install the app and get push, and scheduled jobs only run in production. |
| What counts as "already checked in"? | **Mood or energy is filled in for today** | Everything autosaves, so one coffee tapped at noon would otherwise cancel the evening reminder. |
| Service worker | **A small hand-written file, not Serwist** (PLAN.md said Serwist) | Serwist is mainly for offline caching, which v1 doesn't have. It also means no health pages stored in an extra cache. |
| 21:00 all year | **One Vercel Schedule with time zone Europe/Copenhagen** (the brief said two UTC cron jobs) | Vercel handles daylight saving. Cron Jobs are now labelled legacy. |
| Reminder time | **Fixed at 21:00** | The time lives in `vercel.json`. The `reminder_time` column stays unused for now. |
| On/off | **Per device: a saved subscription = on** | One source of truth. `reminders_enabled` stays unused for now. |
| Duplicate runs | **The notification has a fixed `tag`** | Vercel may run a job twice. The same tag replaces the old notification instead of adding one. |

## Not doing

- Offline support or caching pages
- Choosing your own reminder time, snooze, or medication reminders
- Gentle messages and the low-mood card (milestone 6)
- The first-run onboarding from the brief, custom domain, final polish (milestone 9)
- iPhone-specific install help
- The visual redesign from the Parking lot: the icon is simple and easy to replace

## Constraints

- `requireUser()` first in every Server Action, Zod on all input, `<Suspense>` around anything that
  reads the session.
- The reminder route has no logged-in user, so it uses the Supabase **secret key**, which skips RLS.
  Only that route may use it, it reads only the columns it needs, and every query filters on
  `user_id`.
- Secrets live in their own `server-only` file, never in `src/lib/env.ts`.
- "Today" comes from `getLogicalToday()` with the user's time zone.
- No health data in notifications, URLs or logs. Never log a push endpoint: it works like an address
  anyone with the keys can send to.
- You run `db:push`, edit `.env.local`, and do the Vercel and git steps.

## Plan

Each step leaves the `quickChecks` (type check + tests) green.

A tick means the code is written and the checks pass.

Tested for real on the computer (21 Dec 2026): keys and migration in place, "Send a test" shows a
notification. The reminder route sends one without a check-in, and skips it with one.

Tested for real on Vercel and the phone (21 Dec 2026): `feat/pwa` was promoted to production, and "Send
a test" shows a notification on the phone. The installed app and the dashboard charts look right there
too. Still open: the reminder arriving by itself at 21:00, and no reminder on an evening with a
check-in.

- [x] **1. Installable app.** Manifest, icons, and let the proxy pass the manifest and service worker
  through without a login. Add a few basic security headers, since the app is going public.
  - Files: `src/app/manifest.ts`, `public/icons/`, `src/proxy.ts`, `next.config.ts`
  - Check: both files load when logged out, and every other page still redirects to login
- [x] **2. First deploy.** Put it on Vercel in the Frankfurt region.
  - Files: `vercel.json` (region only), `README.md` (deploy steps)
  - **You:** check that sign-ups are off in Supabase, create the Vercel project, add the env vars
  - Check: install it and log in on your phone. Look at the dashboard charts there too
- [x] **3. Service worker.** Show a notification when a push arrives, and open Today when it's tapped.
  - Files: `public/sw.js`, `src/components/pwa/pwa-setup.tsx`, `src/app/(app)/layout.tsx`
- [x] **4. Turn reminders on and off.** Ask for permission, save or delete this device's subscription.
  - Files: `src/lib/push.ts`, `src/lib/push-client.ts`, `src/lib/validation/push.ts`, `src/lib/env.ts`,
    `src/app/(app)/settings/actions.ts`, `src/components/settings/reminder-card.tsx`,
    `settings/page.tsx`
  - Tests (`push.test.ts`, `validation/push.test.ts`): key conversion, only https endpoints,
    missing keys rejected
  - **You:** make the VAPID keys (the pair that proves a push comes from your server)
- [x] **5. Send a push + "Send a test".** Remove subscriptions the push service says are gone.
  - Files: `package.json` (`web-push`), `src/lib/env-server.ts`, `src/lib/push-send.ts`,
    `settings/actions.ts`, `reminder-card.tsx`
  - Tests: 404 and 410 mean "gone", other errors keep the subscription
- [x] **6. The reminder rule and route.** Check the secret, find who hasn't checked in, send.
  - Files: `src/lib/reminder.ts`, `src/lib/supabase/admin.ts`,
    `src/app/api/cron/reminder/route.ts`, `src/lib/supabase/proxy.ts` (`PUBLIC_PATHS`), a new
    migration that gives the secret key's role access to just the tables it needs
  - Tests (`reminder.test.ts`): no row, only coffee logged, mood logged, only energy logged, wrong
    secret, empty secret
  - **You:** `npm run db:push`
- [x] **7. Schedule it.** Daily at 21:00 Europe/Copenhagen, calling the route with GET.
  - Files: `vercel.json`
- [x] **8. Install button + polish.** An "Install app" card in Settings, hidden once installed, with
  a "use the browser menu" text as backup. Blocked and unsupported states, dark mode.
  - Files: `src/components/pwa/install-card.tsx`, `src/lib/install-prompt.ts`, `settings/page.tsx`
- [ ] **9. Test on the phone.** Deploy the branch to production, then try one evening with a check-in
  and one without.

## Risks

- **Vercel Schedules is in beta.** Backup plan: two old-style cron jobs (19:00 and 20:00 UTC) and an
  hour check in the route. The rest of the code stays the same.
- **A failed reminder isn't retried.** Fine here: worst case is one quiet evening.
- **The login proxy can break things quietly.** A redirect on `sw.js` stops it from installing, and
  Vercel doesn't follow redirects, so the reminder would just never run.
- **Caching the reminder route:** Vercel's docs suggest a `dynamic` setting that Next.js doesn't allow
  with Cache Components. The route must read the request headers first; check it in the build output.
- **`web-push` 4.0.0 is new,** and its separate types package is still at 3.6.4. I found no release
  notes. If they don't match, use the latest 3.x. (Checked while building: the parts we use match.)
- **Secret key access:** the first migration only gives access to logged-in users. Whether the secret
  key's role already has access depends on the Supabase project, hence the small migration.
- **Installing without offline support** should work in current Chrome, but the page I checked didn't
  say it outright. Step 2 proves it early on the real phone.
- **Android battery saving** can delay notifications. Check the phone's settings before the code.
- **The real database is used everywhere,** also from the deployed app. No fake rows.

## Mode

`normal`, your choice (the spec recommended `learn`). Claude writes the code, with comments and a
walkthrough.

## Sources

- Next.js PWA guide: `node_modules/next/dist/docs/app/guides/progressive-web-apps.md`
- [Vercel Schedules](https://vercel.com/docs/schedules) and its
  [limits](https://vercel.com/docs/schedules/limits)
- [Vercel function regions](https://vercel.com/docs/functions/configuring-functions/region)
- [Chrome's install criteria](https://web.dev/articles/install-criteria)
