-- Run in Supabase SQL Editor. Uses Supabase Auth (auth.users) and RLS.
create extension if not exists pgcrypto;
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '', created_at timestamptz not null default now()
);
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.dinner_decisions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  meal_id text not null,
  payload jsonb not null,
  created_at timestamptz not null default now(),
  unique(user_id,local_date)
);
create table if not exists public.pantry_selections (
  user_id uuid primary key references auth.users(id) on delete cascade,
  suggestions text[] not null default '{}',
  last_confirmed jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create table if not exists public.saved_meals (
  user_id uuid not null references auth.users(id) on delete cascade,
  meal_id text not null,
  created_at timestamptz not null default now(),
  primary key(user_id,meal_id)
);
create table if not exists public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  guest_token_hash text,
  endpoint text not null unique,
  subscription jsonb not null,
  enabled boolean not null default true,
  timezone text not null default 'Africa/Lagos',
  workdays int[] not null default '{1,2,3,4,5}',
  local_time text not null default '17:00',
  last_decision_date date,
  last_notified_date date,
  created_at timestamptz not null default now(),
  unique(guest_token_hash),
  constraint push_has_ownership check (user_id is not null or guest_token_hash is not null),
  constraint push_valid_time check (local_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$')
);
create index if not exists idx_push_enabled on public.push_subscriptions(enabled);
create index if not exists idx_dinner_day on public.dinner_decisions(user_id,local_date);

alter table public.user_profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.dinner_decisions enable row level security;
alter table public.pantry_selections enable row level security;
alter table public.saved_meals enable row level security;
alter table public.push_subscriptions enable row level security;

-- Separate USING and WITH CHECK for owner-only reads/writes.
create policy "profile owner select" on public.user_profiles for select to authenticated using (id = (select auth.uid()));
create policy "profile owner insert" on public.user_profiles for insert to authenticated with check (id = (select auth.uid()));
create policy "profile owner update" on public.user_profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "prefs owner select" on public.user_preferences for select to authenticated using (user_id = (select auth.uid()));
create policy "prefs owner insert" on public.user_preferences for insert to authenticated with check (user_id = (select auth.uid()));
create policy "prefs owner update" on public.user_preferences for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dinners owner select" on public.dinner_decisions for select to authenticated using (user_id = (select auth.uid()));
create policy "dinners owner insert" on public.dinner_decisions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "dinners owner update" on public.dinner_decisions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "dinners owner delete" on public.dinner_decisions for delete to authenticated using (user_id = (select auth.uid()));
create policy "pantry owner select" on public.pantry_selections for select to authenticated using (user_id = (select auth.uid()));
create policy "pantry owner insert" on public.pantry_selections for insert to authenticated with check (user_id = (select auth.uid()));
create policy "pantry owner update" on public.pantry_selections for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "saved owner select" on public.saved_meals for select to authenticated using (user_id = (select auth.uid()));
create policy "saved owner insert" on public.saved_meals for insert to authenticated with check (user_id = (select auth.uid()));
create policy "saved owner delete" on public.saved_meals for delete to authenticated using (user_id = (select auth.uid()));
-- Push endpoints are secret; app routes exclusively use a service role after checking identity.
-- No public or authenticated push_subscriptions RLS policy intentionally.
revoke all on public.push_subscriptions from anon, authenticated;
