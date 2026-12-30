-- =============================================================================
-- Habit tracker: your own habits, and what happened on each day
-- =============================================================================
-- Two tables:
--
--   habits      the plan:       "water the plants, every second Sunday"
--   habit_logs  what happened:  "3 January: done"
--
-- Which day a habit shows up on is NOT stored. The app works it out from these
-- two tables (src/lib/habits.ts), so there's nothing that can get out of date.
--
-- The ideas behind user_id, RLS and composite foreign keys are explained at the
-- top of the first migration (initial_schema).
-- =============================================================================


-- -----------------------------------------------------------------------------
-- habits
-- -----------------------------------------------------------------------------
create table public.habits (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name            text not null check (length(trim(name)) between 1 and 80),
  -- One emoji can be several characters behind the scenes (a flag, a family, a
  -- skin tone), so this limit is wider than 1. The app checks that it's one symbol.
  emoji           text check (length(emoji) between 1 and 16),

  -- How often. Keep these values and limits in sync with src/lib/habits.ts.
  schedule        text not null check (schedule in ('daily', 'weekly_count', 'set_days')),
  times_per_week  smallint check (times_per_week between 1 and 6),   -- only 'weekly_count'
  first_date      date,                                              -- only 'set_days'
  every_weeks     smallint check (every_weeks between 1 and 12),     -- only 'set_days'

  -- false = paused. Preferred over deleting: it keeps the history.
  active          boolean not null default true,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  -- Each kind of schedule has exactly its own fields: no missing ones, no leftovers.
  -- Why "is null" / "is not null" everywhere? A CHECK only fails on FALSE. Comparing
  -- with NULL gives "unknown" instead, and that would slip through.
  constraint habits_schedule_fields check (
    (schedule = 'daily'
      and times_per_week is null and first_date is null and every_weeks is null)
    or (schedule = 'weekly_count'
      and times_per_week is not null and first_date is null and every_weeks is null)
    or (schedule = 'set_days'
      and times_per_week is null and first_date is not null and every_weeks is not null)
  ),

  -- Needed for the composite foreign key below.
  unique (id, user_id)
);


-- -----------------------------------------------------------------------------
-- habit_logs: at most one row per habit per day
-- -----------------------------------------------------------------------------
--   done   = ticked that day
--   moved  = not that day, show it on the next day instead
--   no row = nothing to say (never "missed")
create table public.habit_logs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  habit_id    uuid not null,
  date        date not null,
  status      text not null check (status in ('done', 'moved')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  -- Deleting a habit deletes its logs too. Including user_id means a log can never
  -- point to someone else's habit.
  foreign key (habit_id, user_id) references public.habits (id, user_id) on delete cascade,
  -- One row per day, so a day can't be both done and moved. It also makes "upsert"
  -- possible: tapping again changes the same row.
  unique (habit_id, date)
);

create index habits_user_idx          on public.habits (user_id);
create index habit_logs_user_date_idx on public.habit_logs (user_id, date);


-- -----------------------------------------------------------------------------
-- updated_at + RLS + grants, the same as for every other table
-- -----------------------------------------------------------------------------
do $$
declare
  t text;
begin
  foreach t in array array['habits', 'habit_logs']
  loop
    execute format(
      'create trigger set_updated_at before update on public.%I
         for each row execute function public.set_updated_at()', t);

    -- RLS on. From now on, no policy = no access.
    execute format('alter table public.%I enable row level security', t);

    -- USING = which rows you can see and change. WITH CHECK = what you may save.
    execute format(
      'create policy "Owner has full access" on public.%I
         for all to authenticated
         using ((select auth.uid()) = user_id)
         with check ((select auth.uid()) = user_id)', t);

    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
  end loop;
end;
$$;
