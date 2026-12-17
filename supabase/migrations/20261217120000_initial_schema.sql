-- =============================================================================
-- Get Better — initial schema
-- =============================================================================
-- This migration creates every v1 table, plus Row Level Security (RLS).
--
-- Key ideas (read these once, they apply to every table below):
--
-- 1. `user_id uuid not null default auth.uid()`
--    `auth.uid()` is a Supabase function that returns the id of the logged-in
--    user making the request. Using it as a DEFAULT means the app never has to
--    send `user_id` on insert; Postgres fills it in from the login token.
--
-- 2. Row Level Security (RLS)
--    Normally anyone with table access can read every row. With RLS enabled,
--    Postgres checks a "policy" for EVERY row on EVERY query. Our policy says:
--    "you may only see/change rows where user_id = your own id".
--    Even with only one user, this is the safety net that stops anyone else
--    from reading health data if they ever get an account or a key.
--
-- 3. `(select auth.uid())` instead of `auth.uid()` in policies
--    Wrapping it in a sub-select lets Postgres compute it ONCE per query
--    instead of once per row. A recommended Supabase performance trick.
--
-- 4. Text + CHECK constraints instead of Postgres ENUM types
--    e.g. `kind text check (kind in ('medication','supplement'))`.
--    ENUMs are awkward to change later (you can't easily remove a value);
--    a CHECK constraint is just dropped and re-added. Easier to evolve for v2.
--
-- 5. Composite foreign keys `(child_id, user_id) -> parent(id, user_id)`
--    A normal FK only checks "the parent row exists". It does NOT check that
--    the parent belongs to the same user (FK checks bypass RLS). Including
--    user_id in the FK guarantees you can never link your dose log to someone
--    else's medication. Cheap insurance.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- Helper: keep `updated_at` current automatically
-- -----------------------------------------------------------------------------
-- A trigger is a function Postgres runs automatically on certain events.
-- This one runs BEFORE every UPDATE and stamps the row with the current time,
-- so the app never has to remember to set updated_at itself.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''   -- security best practice: don't resolve names via a mutable search_path
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;


-- -----------------------------------------------------------------------------
-- day_entries — one row per local day (the evening check-in)
-- -----------------------------------------------------------------------------
-- Every metric column is nullable on purpose: a partial check-in is valid,
-- and NULL means "not logged" (which is different from 0).
create table public.day_entries (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date           date not null,
  mood           smallint check (mood between 1 and 5),
  energy         smallint check (energy between 1 and 5),
  sleep_hours    numeric(3, 1) check (sleep_hours between 0 and 24),  -- e.g. 7.5
  sleep_quality  smallint check (sleep_quality between 1 and 5),
  -- Fixed, neutral list of food groups. `<@` means "is contained by":
  -- every element of food_groups must be one of these values.
  food_groups    text[] check (
    food_groups <@ array[
      'vegetables', 'fruit', 'whole_grains', 'legumes',
      'nuts_seeds', 'fish', 'meat_eggs', 'dairy_alternatives'
    ]::text[]
  ),
  caffeine_count integer check (caffeine_count >= 0),
  alcohol_units  integer check (alcohol_units >= 0),
  water_glasses  integer check (water_glasses >= 0),
  energizer_note text,   -- ⚡ "Gave me energy"
  drainer_note   text,   -- 🪫 "Drained me"
  note           text,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  -- One entry per user per day. Also lets us "upsert" (insert-or-update) by date.
  unique (user_id, date),
  -- Needed so child tables can use a composite FK (see idea #5 above).
  unique (id, user_id)
);


-- -----------------------------------------------------------------------------
-- note_tags — AI-generated themes for the ⚡ / 🪫 notes
-- -----------------------------------------------------------------------------
create table public.note_tags (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day_entry_id  uuid not null,
  kind          text not null check (kind in ('energizer', 'drainer')),
  tag           text not null,   -- e.g. 'nature', 'social', 'work'
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  -- Deleting a day entry removes its tags too (cascade).
  foreign key (day_entry_id, user_id) references public.day_entries (id, user_id) on delete cascade,
  -- Don't store the same tag twice for the same note.
  unique (day_entry_id, kind, tag)
);


-- -----------------------------------------------------------------------------
-- medications — meds AND supplements (told apart by `kind`)
-- -----------------------------------------------------------------------------
create table public.medications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name        text not null check (length(trim(name)) > 0),
  dose        text,   -- free text on purpose: "50 mg", "2 capsules", "1 tsp"
  kind        text not null default 'medication' check (kind in ('medication', 'supplement')),
  time_of_day text check (time_of_day in ('morning', 'midday', 'evening', 'night', 'as_needed')),
  start_date  date,
  end_date    date,
  -- Deactivating is preferred over deleting: it keeps the history.
  active      boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  check (end_date is null or start_date is null or end_date >= start_date),
  unique (id, user_id)
);


-- -----------------------------------------------------------------------------
-- dose_logs — "taken / not taken" per medication per day
-- -----------------------------------------------------------------------------
create table public.dose_logs (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  medication_id  uuid not null,
  date           date not null,
  taken          boolean not null default true,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  foreign key (medication_id, user_id) references public.medications (id, user_id) on delete cascade,
  unique (medication_id, date)
);


-- -----------------------------------------------------------------------------
-- side_effects — notes, optionally linked to a medication
-- -----------------------------------------------------------------------------
create table public.side_effects (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date           date not null,
  medication_id  uuid,   -- nullable: "felt dizzy" might not be linked to anything
  severity       smallint not null check (severity between 1 and 3),
  text           text not null check (length(trim(text)) > 0),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now(),

  -- If the medication is deleted, keep the side-effect note but unlink it.
  -- `set null (medication_id)` only nulls that one column (Postgres 15+),
  -- otherwise it would also try to null user_id, which isn't allowed.
  foreign key (medication_id, user_id)
    references public.medications (id, user_id)
    on delete set null (medication_id)
);


-- -----------------------------------------------------------------------------
-- exercises — many per day
-- -----------------------------------------------------------------------------
create table public.exercises (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null,
  type        text not null check (length(trim(type)) > 0),   -- "walk", "yoga", ...
  minutes     integer check (minutes > 0 and minutes <= 1440),
  effort      text check (effort in ('easy', 'medium', 'hard')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- messages — gentle rule-based nudges; used for cooldowns
-- -----------------------------------------------------------------------------
-- When a rule fires (e.g. 'short_sleep_3_nights') we store a row. Before firing
-- again we check "was this rule_key shown within its cooldown period?".
create table public.messages (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  rule_key      text not null,
  text          text not null,
  shown_at      timestamptz not null default now(),
  dismissed_at  timestamptz,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- weekly_summaries — AI recap, one per week (Monday = week_start)
-- -----------------------------------------------------------------------------
create table public.weekly_summaries (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  week_start    date not null check (extract(isodow from week_start) = 1),  -- 1 = Monday
  summary_text  text not null,
  patterns      jsonb not null default '[]'::jsonb,
  days_of_data  integer not null default 0 check (days_of_data >= 0),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),

  -- Also prevents generating two summaries for the same week by accident.
  unique (user_id, week_start)
);


-- -----------------------------------------------------------------------------
-- pattern_feedback — "That's not right" on an AI pattern
-- -----------------------------------------------------------------------------
create table public.pattern_feedback (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  pattern_key  text not null,
  rejected     boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),

  unique (user_id, pattern_key)
);


-- -----------------------------------------------------------------------------
-- push_subscriptions — Web Push endpoints (one per installed device/browser)
-- -----------------------------------------------------------------------------
create table public.push_subscriptions (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  endpoint    text not null unique,
  keys        jsonb not null,   -- { p256dh, auth } from the browser
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- settings — exactly one row per user (user_id is the primary key)
-- -----------------------------------------------------------------------------
create table public.settings (
  user_id            uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  timezone           text not null default 'Europe/Copenhagen',
  reminder_time      time not null default '21:00',
  reminders_enabled  boolean not null default true,
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now()
);


-- -----------------------------------------------------------------------------
-- Indexes for the queries we'll actually run (lookups by user + date)
-- -----------------------------------------------------------------------------
-- day_entries already has an index from unique (user_id, date).
create index note_tags_user_idx        on public.note_tags (user_id);
create index note_tags_day_entry_idx   on public.note_tags (day_entry_id);
create index medications_user_idx      on public.medications (user_id, active);
create index dose_logs_user_date_idx   on public.dose_logs (user_id, date);
create index side_effects_user_date_idx on public.side_effects (user_id, date desc);
create index side_effects_med_idx      on public.side_effects (medication_id);
create index exercises_user_date_idx   on public.exercises (user_id, date);
create index messages_user_rule_idx    on public.messages (user_id, rule_key, shown_at desc);
create index push_subscriptions_user_idx on public.push_subscriptions (user_id);


-- -----------------------------------------------------------------------------
-- updated_at triggers + RLS + grants for every table
-- -----------------------------------------------------------------------------
-- Instead of copy-pasting the same 10 lines for 11 tables, this loop does it.
-- `format('%I', ...)` safely quotes the table name as an identifier.
do $$
declare
  t text;
begin
  foreach t in array array[
    'day_entries', 'note_tags', 'medications', 'dose_logs', 'side_effects',
    'exercises', 'messages', 'weekly_summaries', 'pattern_feedback',
    'push_subscriptions', 'settings'
  ]
  loop
    -- Auto-update updated_at on every UPDATE.
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);

    -- Turn RLS on. From now on, no policy = no access.
    execute format('alter table public.%I enable row level security', t);

    -- One policy covering select/insert/update/delete:
    --   USING       -> which existing rows you can see/update/delete
    --   WITH CHECK  -> what new/updated rows are allowed to look like
    -- Both say: only rows that belong to you.
    execute format(
      'create policy "Owner has full access" on public.%I
         for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);

    -- Explicit privileges: logged-in users may use the table (RLS still
    -- filters rows); anonymous (logged-out) requests get nothing at all.
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;


-- -----------------------------------------------------------------------------
-- Create the settings row automatically when the user account is created
-- -----------------------------------------------------------------------------
-- `security definer` runs the function with the owner's rights instead of the
-- caller's, because the auth system (not a logged-in user) creates accounts.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.settings (user_id) values (new.id)
  on conflict (user_id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
