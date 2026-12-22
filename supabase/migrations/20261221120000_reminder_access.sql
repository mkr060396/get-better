-- =============================================================================
-- Let the reminder job read what it needs
-- =============================================================================
-- The reminder at 21:00 runs without a logged-in user. It uses Supabase's secret
-- key, and to Postgres that means the role `service_role`.
--
-- Two different locks protect a table:
--   1. GRANT: may this role touch the table at all?
--   2. RLS:   which rows may it see?
-- service_role skips lock 2, but it still needs a key to lock 1. Our first
-- migration only gave one to `authenticated` (logged-in users).
--
-- Some Supabase projects give service_role access to everything from the start.
-- In that case this file changes nothing. Written here, it works either way.
-- =============================================================================

-- Which devices to send to, and removing devices that no longer exist.
grant select, delete on public.push_subscriptions to service_role;

-- The time zone, to know which day it is for the user.
grant select (user_id, timezone) on public.settings to service_role;

-- Has the user checked in? Only these columns: the job has no use for notes,
-- sleep or anything else.
grant select (user_id, date, mood, energy) on public.day_entries to service_role;
