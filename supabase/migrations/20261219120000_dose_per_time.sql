-- =============================================================================
-- A dose per time of day + remember the dose on each "taken" tick
-- =============================================================================
-- 1. medications.dose (one text for the whole med) becomes
--    medications.dose_by_slot, a JSON object keyed by time of day:
--      { "morning": "40 mg", "midday": "20 mg" }
--    jsonb = binary JSON stored in Postgres; good for small, flexible shapes
--    like this, where a separate table would be overkill.
--
-- 2. dose_logs.dose: a COPY of the dose at the moment you ticked it.
--    Why copy instead of looking it up later? If the dose changes next month,
--    old days must still show what you actually took. History shouldn't
--    rewrite itself. (Same reason receipts print the price, not a product id.)
-- =============================================================================

-- 1a. New column. The CHECK makes sure it's always a JSON object, not a list/number.
alter table public.medications
  add column dose_by_slot jsonb not null default '{}'::jsonb
  check (jsonb_typeof(dose_by_slot) = 'object');

-- 1b. Copy the old single dose to every time the med is taken.
--     unnest() turns the array ['morning','midday'] into rows; jsonb_object_agg
--     builds { "morning": <dose>, "midday": <dose> } from those rows.
update public.medications m
  set dose_by_slot = (
    select jsonb_object_agg(slot, m.dose)
    from unnest(m.times_of_day) as slot
  )
  where m.dose is not null and m.dose <> '';

-- 1c. The old column is now redundant.
alter table public.medications drop column dose;

-- 2. The dose snapshot. Existing ticks stay NULL = "unknown", which is more
--    honest than guessing which dose they were.
alter table public.dose_logs add column dose text check (length(dose) <= 40);
