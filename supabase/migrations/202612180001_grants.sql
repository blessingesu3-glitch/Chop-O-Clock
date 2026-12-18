-- Run in Supabase SQL Editor AFTER 202610300001_initial.sql.
-- Newer Supabase projects no longer grant table privileges to the API roles
-- automatically. Without these grants, signed-in sync and the reminder cron
-- fail with "permission denied" (42501) even though the tables exist.
-- Row Level Security from the initial migration still limits each signed-in
-- user to their own rows. The anonymous role is deliberately NOT granted.

grant usage on schema public to authenticated, service_role;

-- Signed-in users: their own profile, preferences, history, pantry and saved meals (RLS-enforced).
grant select, insert, update, delete on table
  public.user_profiles,
  public.user_preferences,
  public.dinner_decisions,
  public.pantry_selections,
  public.saved_meals
to authenticated;

-- Server-only key (used by the push/reminder API routes). Never exposed to browsers.
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- push_subscriptions is intentionally not granted to anon or authenticated:
-- browsers reach it only through the guarded /api/push/* server routes.
