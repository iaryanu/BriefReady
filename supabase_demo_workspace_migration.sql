-- Run once in Supabase SQL Editor AFTER the existing initial schema.
-- Stores the current legacy demo workspace snapshot per demo profile so the
-- recruiter/freelancer demo and individual access-code accounts sync across devices.
create table if not exists public.demo_workspace_state (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  workspace_state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
create index if not exists demo_workspace_state_updated_idx on public.demo_workspace_state(updated_at desc);
alter table public.demo_workspace_state enable row level security;
-- Intentionally no anon/authenticated policies or grants. Only server routes
-- using SUPABASE_SERVICE_ROLE_KEY may read/write this table.
