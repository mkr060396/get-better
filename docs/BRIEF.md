# Project Brief: "Get Better" — a personal health & wellbeing tracker

You are building the following project. Treat this file as the complete
specification — everything needed to build it correctly is below.
Do not re-ask the questions that produced this brief unless something
here is genuinely ambiguous or missing.

> **About the person you're building for:** a frontend developer (~4 years,
> strong on React/frontend, learning full-stack and app architecture). They
> prefer short, clear text. Follow their global CLAUDE.md: teach as you go, explain the *why*,
> comment code generously, keep explanations short and scannable, ask before
> making ambiguous architecture/library decisions, suggest (don't run) git
> commits, and keep a `PLAN.md` progress file updated between sessions.
> They are on Windows / PowerShell.

---

## Overview

A **phone-first, installable web app (PWA)** for one person to track and plan
the things that affect how they feel: mood, energy, sleep, medication and
supplements, side effects, food variety, exercise, and caffeine/alcohol/water.
It should also work on low-energy days, when everything takes effort — so the
app must be **extremely low-friction and never guilt-inducing**. One evening
check-in (~30 seconds, mostly taps, or one typed sentence parsed by AI) is the
heart of it. The app reflects progress back with simple graphs and **warm,
friend-like messages**, and over time uses AI to spot personal patterns
("you seem to feel best on days you're outside").

**Success after one month:** the user has logged most evenings without it
feeling like a chore, and can look at the dashboard and see whether they're
feeling better.

---

## Core Features (prioritized)

### Must-have (v1)

1. **Evening check-in** (one screen, mostly taps)
   - Mood 1–5, energy 1–5, sleep hours, sleep quality 1–5
   - Food groups eaten today (tap chips)
   - Caffeine / alcohol / water counters (+ / − buttons)
   - Meds & supplements "taken" toggles for today
   - Optional: ⚡ **"Gave me energy"** note, 🪫 **"Drained me"** note, free note
   - Optional: quick exercise entry
   - Every field is optional. Saving a partial check-in is fine.
2. **AI quick input** — a single text box ("slept badly, oatmeal, 20 min walk,
   2 coffees") that the AI parses into structured entries. The app shows a
   **preview of what it understood**; the user confirms with one tap (or edits)
   before anything is saved. Danish and English input must both work.
3. **Medications & supplements**
   - Set up once: name, dose, type (`medication` | `supplement`), time of day,
     start date, optional end date, active flag.
   - Daily "taken / not taken" log.
   - **Side-effect notes**: date, optional linked med, severity 1–3, text.
   - Information only — the app **never recommends** starting, stopping or
     choosing supplements or medication (see Non-Functional → Safety).
4. **Exercise log** — type, minutes, perceived effort (easy / medium / hard).
   Multiple per day.
5. **Dashboard**
   - "This week" overview (mood, sleep, food variety, exercise, drinks).
   - **Mood trend line**: daily mood plus a smoothed **7-day rolling average**.
   - Sleep, energy and exercise trends.
   - Food variety: groups per day + weekly coverage of groups.
   - Consistency shown as **"Logged X of the last 30 days"** — never streaks.
6. **Gentle rule-based messages** (warm-friend tone) shown on the Today screen,
   e.g. short sleep several nights in a row, low water, missed meds two days
   in a row, and *positive* ones (mood trending up, moved 3× this week).
   Each rule fires at most once per cooldown period so messages don't repeat.
7. **Energizer / drainer pattern insights (AI)**
   - Each ⚡ / 🪫 note is tagged by AI with themes (e.g. `social`, `nature`,
     `work`, `screen time`, `exercise`, `sleep`, `food`, `alone time`).
   - After **≥ 21 days** of notes, the weekly summary includes patterns,
     always stating certainty honestly ("early pattern, based on 12 days").
   - User can mark a pattern **"That's not right"** — stored and fed back to
     the AI so it isn't repeated.
8. **Weekly AI summary** — a short, warm recap of the past week, generated
   lazily the first time the app is opened in a new week (no cron needed).
9. **Daily reminder push notification at 21:00 (Europe/Copenhagen)** —
   skipped if today's check-in already exists.
10. **Low-mood safety net** (see Edge Cases).
11. **Backfill** — any past day can be opened and filled in or edited.
12. **Data export** — Settings → download all data as JSON.
13. **PWA** — installable on Android home screen, app-like (standalone display,
    icon, splash).

### Nice-to-have (v2 roadmap — design v1 so these slot in easily)

- **WHO-5 Well-Being Index** every 2 weeks (5 questions, score 0–100, trend over months).
- **"My plan" goals** — e.g. "walk 3×/week", "in bed by 23:00", progress
  calculated automatically from logged data.
- **Life markers** — events ("started new medication", "started therapy")
  shown as flags on graphs.
- **Garmin data** (sleep, steps, activities). The likely route is Garmin →
  Android Health Connect → a small native Android companion app → this
  backend, since the official Garmin API is business-only and a web app can't
  read Health Connect. Don't build in v1.
- **Doctor report** — printable summary of meds, side effects and trends.
- Smarter cross-metric insights ("mood dips after nights under 6h").

---

## User Flows

### 1. First run
1. User opens the URL on their Android phone, logs in (email + password).
2. Short onboarding (skippable): add current meds/supplements, allow
   notifications, prompt to "Install app" (add to home screen).
3. Lands on **Today**.

### 2. Evening check-in (the main flow)
1. 21:00 notification: warm wording, e.g. "Hey 👋 how was today?" → tap opens Today.
2. **Option A — quick input:** type one sentence → AI preview shows chips
   ("Mood 2 · Slept 5h · Oatmeal → Whole grains ✓ · Walk 20 min ✓ · Coffee ×2")
   → tap **Save** (or tap a chip to fix it).
3. **Option B — taps:** mood, energy, sleep, food chips, counters, med toggles.
4. Optional ⚡ / 🪫 notes.
5. Save → short warm confirmation, plus any relevant gentle message.

### 3. During the day (optional)
- Tap +1 water/coffee from Today, mark a med taken, log exercise. All of it
  lands on the same day record that the evening check-in completes.

### 4. Looking at progress
- **Dashboard** tab: week overview, trend graphs, "logged X of 30 days",
  latest weekly summary and patterns.

### 5. Backfill
- From Today or Dashboard, pick a past date → same check-in screen for that date.

### 6. Meds management
- **Meds** tab: list, add/edit/deactivate, side-effect notes, per-med history.

### Suggested navigation
Bottom tab bar: **Today · Dashboard · Meds · Settings**.

---

## Data Model

All tables have `user_id` (FK to Supabase `auth.users`) and **Row Level
Security** so only the owner can read/write — even though there is one user.
Timestamps: `created_at`, `updated_at`.

| Table | Key fields | Notes |
|---|---|---|
| `day_entries` | `date` (unique per user), `mood` 1–5, `energy` 1–5, `sleep_hours` numeric, `sleep_quality` 1–5, `food_groups` text[], `caffeine_count` int, `alcohol_units` int, `water_glasses` int, `energizer_note`, `drainer_note`, `note` | One row per local day. All fields nullable (partial days are fine). |
| `note_tags` | `day_entry_id`, `kind` (`energizer` \| `drainer`), `tag` text | Produced by AI from the ⚡ / 🪫 notes. |
| `medications` | `name`, `dose`, `kind` (`medication` \| `supplement`), `time_of_day` (`morning` \| `midday` \| `evening` \| `night` \| `as_needed`), `start_date`, `end_date`, `active` | |
| `dose_logs` | `medication_id`, `date`, `taken` bool | Unique per (medication, date). |
| `side_effects` | `date`, `medication_id` (nullable), `severity` 1–3, `text` | |
| `exercises` | `date`, `type`, `minutes`, `effort` (`easy` \| `medium` \| `hard`) | Many per day. |
| `messages` | `rule_key`, `text`, `shown_at`, `dismissed_at` | Used for cooldowns so nudges don't repeat. |
| `weekly_summaries` | `week_start` (Monday), `summary_text`, `patterns` jsonb, `days_of_data` int | |
| `pattern_feedback` | `pattern_key`, `rejected` bool, `created_at` | "That's not right" feedback. |
| `push_subscriptions` | `endpoint`, `keys` jsonb | Web Push subscription(s). |
| `settings` | `timezone` (default `Europe/Copenhagen`), `reminder_time` (default `21:00`), `reminders_enabled` | One row. |

**Food groups (fixed list, v1):** Vegetables, Fruit, Whole grains, Legumes,
Nuts & seeds, Fish, Meat & eggs, Dairy / alternatives. Neutral only — no
"junk food" category and no calorie counting.

**Persistence:** everything is permanent; history kept forever. Use Supabase
CLI SQL migrations checked into the repo. Generate TypeScript types from the
schema.

---

## Tech Stack & Environment

- **Next.js** (latest stable, App Router) + **TypeScript** (strict) + **Tailwind CSS** (v4).
- **UI components:** shadcn/ui (default — explain the trade-off and confirm with the user before installing).
- **Charts:** Recharts (default — same: brief trade-off, confirm).
- **Database & auth:** **Supabase** (Postgres + Auth), project in an **EU region**.
- **Hosting:** **Vercel**.
- **PWA:** web app manifest + service worker (e.g. Serwist), installable on Android.
- **Push:** Web Push API with VAPID keys (`web-push` package), server-side send.
- **AI:** Anthropic Claude API, called **server-side only** (Route Handlers /
  Server Actions), key in env vars. Use structured output (tool use / JSON
  schema) for parsing and tagging.
  - Quick-input parsing and note tagging: `claude-haiku-5-5` (fast, cheap).
  - Weekly summary and patterns: `claude-sonnet-5-5`.
  - Consult the claude-api reference/skill when implementing.
- **Validation:** Zod for all form input and all AI output (never trust raw AI JSON).
- Fresh repo. Developed on Windows/PowerShell. Provide `.env.example`.

---

## Integrations & Auth

- **Auth:** Supabase email + password, long-lived session (magic links behave
  badly inside an installed Android PWA). Single user: after the owner's
  account exists, **disable public sign-ups** in Supabase. All routes except
  login require auth (middleware).
- **Anthropic API:** quick-input parsing, note tagging, weekly summary + patterns.
- **Web Push:** daily reminder.
- **Scheduler for the 21:00 reminder:** must respect daylight saving time.
  Default approach: two Vercel Cron jobs (19:00 and 20:00 UTC); the handler
  only sends when the current Europe/Copenhagen hour equals the reminder hour,
  and skips if today's check-in exists. Protect the cron route with `CRON_SECRET`.
- **No Garmin in v1.**

---

## Non-Functional Requirements

- **Scale:** one user. No performance heroics; keep it simple.
- **Sensitive data (health, mental health, medication):**
  - RLS on every table; service-role key only on the server; never exposed to the client.
  - Send the AI **only what each task needs** — never the user's name/email.
    Parsing gets the sentence; tagging gets the note; weekly summary gets
    aggregated stats + that week's notes.
  - Secrets only in env vars; nothing sensitive in URLs or query strings.
- **Safety & tone (hard rules, enforce in every AI system prompt too):**
  - Warm-friend tone. **No guilt, no shame, no streaks**, never mention missed
    days negatively.
  - Not medical advice. The app and AI must **never** recommend starting,
    stopping or changing medication or supplements, and never diagnose.
    A small "not medical advice" line in Settings/About.
  - Pattern statements must state the number of days they're based on.
- **Mobile-first & ADHD-friendly UI:** big tap targets, minimal text, few
  decisions per screen, check-in doable in ~30 seconds. Follow system light/dark mode.
- **Day boundary:** entries made before **04:00** local time count as the
  previous day (late-night check-ins).
- **Accessibility:** semantic HTML, labels on all controls, sufficient contrast.

---

## Edge Cases & Error Handling

- **Empty states:** friendly, encouraging copy ("Your first check-in will show
  up here 🌱"). Graphs explain they need a few days of data.
- **AI parsing:** always preview before save; if AI fails or returns invalid
  JSON (Zod fails), keep the user's text and fall back to the tap form with a
  friendly message. Never auto-save AI output.
- **No connection:** friendly message; typed text and unsaved form state are
  kept (e.g. local draft) so nothing is lost. (Full offline sync is out of scope.)
- **Delete actions** (meds, entries, side effects): always confirm first.
  Deactivating a med is preferred over deleting it (keeps history).
- **Partial check-ins:** valid; dashboard handles missing values without breaking.
- **Insufficient data:** patterns only after ≥ 21 days of notes; otherwise the
  weekly summary skips patterns.
- **Low-mood safety net:** if mood is **1 on 3 consecutive logged days**, or the
  **average is ≤ 1.5 over the last 5 logged days**, show a gentle, non-pushy
  card suggesting talking to someone, with **Livslinien** (phone 70 201 201,
  livslinien.dk) and **112** for emergencies. The same resources are always
  reachable from Settings → "Need someone to talk to?". Cooldown so it doesn't nag.
- **Push permission denied:** app works normally; Settings explains how to re-enable.

---

## Assumptions & Defaults Used

- Single user only; no sign-up flow after the owner account exists.
- Phone-first PWA on Android; the desktop browser works but isn't the focus.
- Hosting: Vercel + Supabase (EU region). Free tiers expected to suffice.
- Auth: email + password (not magic link) because of PWA behavior.
- App UI language: English. AI accepts Danish and English input.
- AI: Anthropic Claude; Haiku for parsing/tagging, Sonnet for summaries.
- Data minimization when calling AI (only the data each task needs).
- AI output is always previewed and confirmed before saving.
- No streaks; consistency shown as "logged X of the last 30 days".
- Reminder at 21:00 Europe/Copenhagen, skipped if already checked in.
- Weekly summary generated lazily on first app open of a new week.
- Patterns need ≥ 21 days of notes; certainty always stated.
- Food groups: fixed neutral list of 8; no calories, no "junk" category.
- Caffeine/alcohol/water as simple daily integer counters.
- Entries before 04:00 count as the previous day.
- Low-mood thresholds as defined above; Livslinien + 112 as resources.
- Supplements: tracking + info only, no recommendations (medication interaction risk).
- Backup: JSON export of all data.
- shadcn/ui and Recharts as defaults, to be confirmed with the user.
- No offline sync in v1, only local draft preservation.

---

## Definition of Done (v1)

A tester can, on an Android phone:

- [ ] Install the app to the home screen and log in.
- [ ] Add a medication and a supplement; mark them taken; add a side-effect note.
- [ ] Complete an evening check-in with taps in ~30 seconds.
- [ ] Type "slept 5 hours, oatmeal and an apple, walked 20 min, 2 coffees, felt ok"
      → see a correct preview → save → data appears correctly on Today and Dashboard.
- [ ] Type a Danish sentence and get a correct parse.
- [ ] Add ⚡ / 🪫 notes and see them tagged.
- [ ] Backfill a day from last week.
- [ ] See the mood trend line with a 7-day average, plus sleep/exercise/food-variety views.
- [ ] See "Logged X of the last 30 days" and no streak anywhere.
- [ ] Receive the 21:00 reminder, and not receive it when already checked in.
- [ ] Trigger a rule-based message (e.g. three short-sleep nights) and see it once, not repeated.
- [ ] Open the app in a new week and see a weekly AI summary.
- [ ] Trigger the low-mood safety card with seeded data.
- [ ] Export all data as JSON.
- [ ] Confirm another account cannot read the data (RLS) and sign-up is disabled.
- [ ] Confirm the AI never suggests starting/stopping meds or supplements.

**Explicitly out of scope for v1:** Garmin / Health Connect, native Android
app, WHO-5, "My plan" goals, life markers, doctor report, multiple users,
full offline sync, calorie counting, supplement recommendations, streaks.

---

## Suggested Build Order

1. **Foundation:** Next.js + TS + Tailwind scaffold, Supabase project,
   migrations for all tables + RLS, auth + protected routes, bottom tab layout,
   `PLAN.md`.
2. **Today / check-in (taps only):** day entry form, food chips, counters,
   exercise entry, backfill by date.
3. **Meds & supplements:** CRUD, daily taken toggles, side-effect notes.
4. **Dashboard:** week overview, mood trend + 7-day average, other trends,
   "logged X of 30 days".
5. **PWA + push reminder:** manifest, service worker, install prompt, push
   subscription, DST-safe cron.
6. **Rule-based messages + low-mood safety net.**
7. **AI quick input:** parsing with preview/confirm, Zod validation, fallbacks.
8. **AI tagging + weekly summary + patterns + "That's not right" feedback.**
9. **Export, settings, polish, empty states, accessibility pass, deploy to Vercel.**

Pause after each milestone, explain what was built and why, update `PLAN.md`,
and suggest a commit message before moving on.
