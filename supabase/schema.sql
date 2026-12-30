-- FlowKit Database Schema for Supabase (PostgreSQL)
-- Run this script in your Supabase SQL Editor to provision tables, indexes, and RLS policies.

create extension if not exists "pgcrypto";

-- 1. Profiles (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  role text not null default 'Owner',
  avatar_url text,
  timezone text not null default 'UTC',
  notification_preferences jsonb not null default '{"executionFailures": true, "dailyDigest": true, "integrationAlerts": true, "productUpdates": false}'::jsonb,
  theme_preference text not null default 'dark' check (theme_preference in ('dark', 'light', 'system')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Workspaces
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles (id) on delete cascade,
  name text not null,
  slug text not null unique,
  plan text not null default 'starter' check (plan in ('starter', 'pro', 'agency')),
  default_timezone text not null default 'UTC',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 3. Integrations
create table if not exists public.integrations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  provider text not null check (provider in ('gmail', 'google_sheets', 'google_calendar', 'slack', 'webhooks', 'telegram')),
  display_name text not null,
  auth_type text not null check (auth_type in ('oauth', 'api_key', 'webhook')),
  status text not null default 'not_connected' check (status in ('not_connected', 'pending_verification', 'connected', 'error')),
  account_label text,
  config jsonb not null default '{}'::jsonb,
  last_checked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, provider)
);

-- 4. Automations
create table if not exists public.automations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  created_by uuid references public.profiles (id) on delete set null,
  name text not null,
  description text not null default '',
  category text not null default 'Productivity',
  status text not null default 'draft' check (status in ('active', 'paused', 'draft', 'connection_required')),
  trigger_type text not null,
  trigger_label text not null,
  trigger_config jsonb not null default '{}'::jsonb,
  required_integrations text[] not null default '{}',
  estimated_minutes_saved integer not null default 5,
  last_executed_at timestamptz,
  total_runs integer not null default 0,
  successful_runs integer not null default 0,
  failed_runs integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 5. Workflow Steps
create table if not exists public.workflow_steps (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null references public.automations (id) on delete cascade,
  step_order integer not null,
  step_type text not null check (step_type in ('trigger', 'action', 'condition')),
  integration_provider text,
  title text not null,
  action_key text not null,
  config jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (automation_id, step_order)
);

-- 6. Executions
create table if not exists public.executions (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces (id) on delete cascade,
  automation_id uuid not null references public.automations (id) on delete cascade,
  automation_name text not null,
  status text not null check (status in ('successful', 'failed', 'running', 'blocked')),
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  duration_ms integer,
  trigger_payload jsonb not null default '{}'::jsonb,
  error_message text,
  error_details text,
  step_logs jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- Helpful Indexes
create index if not exists idx_workspaces_owner_id on public.workspaces (owner_id);
create index if not exists idx_integrations_workspace_id on public.integrations (workspace_id);
create index if not exists idx_automations_workspace_id on public.automations (workspace_id);
create index if not exists idx_automations_status on public.automations (status);
create index if not exists idx_workflow_steps_automation_id on public.workflow_steps (automation_id);
create index if not exists idx_executions_workspace_id on public.executions (workspace_id);
create index if not exists idx_executions_automation_id on public.executions (automation_id);
create index if not exists idx_executions_started_at on public.executions (started_at desc);

-- Updated_at trigger helper
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_profiles_updated_at on public.profiles;
create trigger trg_profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

drop trigger if exists trg_workspaces_updated_at on public.workspaces;
create trigger trg_workspaces_updated_at before update on public.workspaces
  for each row execute function public.set_updated_at();

drop trigger if exists trg_integrations_updated_at on public.integrations;
create trigger trg_integrations_updated_at before update on public.integrations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_automations_updated_at on public.automations;
create trigger trg_automations_updated_at before update on public.automations
  for each row execute function public.set_updated_at();

drop trigger if exists trg_workflow_steps_updated_at on public.workflow_steps;
create trigger trg_workflow_steps_updated_at before update on public.workflow_steps
  for each row execute function public.set_updated_at();

-- Auto-create profile and default workspace on user signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  base_slug text;
begin
  insert into public.profiles (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))
  )
  on conflict (id) do nothing;

  base_slug := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substr(new.id::text, 1, 6);

  insert into public.workspaces (owner_id, name, slug)
  values (new.id, 'My Workspace', base_slug)
  on conflict (slug) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Row Level Security (RLS)
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.integrations enable row level security;
alter table public.automations enable row level security;
alter table public.workflow_steps enable row level security;
alter table public.executions enable row level security;

create policy "Users can view and edit own profile"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can manage own workspaces"
  on public.workspaces for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Users can manage workspace integrations"
  on public.integrations for all
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = integrations.workspace_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = integrations.workspace_id and w.owner_id = auth.uid()
    )
  );

create policy "Users can manage workspace automations"
  on public.automations for all
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = automations.workspace_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = automations.workspace_id and w.owner_id = auth.uid()
    )
  );

create policy "Users can manage workflow steps"
  on public.workflow_steps for all
  using (
    exists (
      select 1 from public.automations a
      join public.workspaces w on w.id = a.workspace_id
      where a.id = workflow_steps.automation_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.automations a
      join public.workspaces w on w.id = a.workspace_id
      where a.id = workflow_steps.automation_id and w.owner_id = auth.uid()
    )
  );

create policy "Users can view and create workspace executions"
  on public.executions for all
  using (
    exists (
      select 1 from public.workspaces w
      where w.id = executions.workspace_id and w.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.workspaces w
      where w.id = executions.workspace_id and w.owner_id = auth.uid()
    )
  );
