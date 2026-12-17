-- =============================================================================
-- Multiple doses per day
-- =============================================================================
-- Before: medications.time_of_day   = ONE time ('morning')
--         dose_logs unique per (medication, date) = one "taken" per day
-- After:  medications.times_of_day  = a LIST of times (['morning', 'evening'])
--         dose_logs.slot            = which of those times this log is for
--         dose_logs unique per (medication, date, slot)
--
-- 'as_needed' is a special "time": it must be the only value, and means
-- "not on a schedule, tap when you take it" (one toggle per day).
--
-- Why a new migration instead of editing the first one? The first file has
-- already been applied to the live database. Migrations are a history: each
-- one runs exactly once, in order. Editing an applied file would make the repo
-- and the database disagree. So: always add a new file.
-- =============================================================================

-- 1. New list column on medications ------------------------------------------
alter table public.medications
  add column times_of_day text[] not null default array['morning']::text[];

-- Copy over any existing single value (there may be none yet).
update public.medications
  set times_of_day = array[time_of_day]
  where time_of_day is not null;

alter table public.medications
  add constraint medications_times_of_day_check check (
    cardinality(times_of_day) >= 1
    and times_of_day <@ array['morning', 'midday', 'evening', 'night', 'as_needed']::text[]
    -- 'as_needed' can't be combined with scheduled times
    and (not ('as_needed' = any (times_of_day)) or cardinality(times_of_day) = 1)
  );

alter table public.medications drop column time_of_day;


-- 2. Slot on dose_logs ---------------------------------------------------------
alter table public.dose_logs add column slot text;

-- Give any existing logs the medication's first time (there may be none yet).
update public.dose_logs d
  set slot = m.times_of_day[1]   -- Postgres arrays are 1-indexed!
  from public.medications m
  where m.id = d.medication_id;

alter table public.dose_logs
  alter column slot set not null,
  add constraint dose_logs_slot_check
    check (slot in ('morning', 'midday', 'evening', 'night', 'as_needed'));

-- Swap the uniqueness rule: one log per med per day PER SLOT.
-- (Postgres auto-named the old constraint <table>_<columns>_key.)
alter table public.dose_logs drop constraint dose_logs_medication_id_date_key;
alter table public.dose_logs
  add constraint dose_logs_medication_id_date_slot_key unique (medication_id, date, slot);
