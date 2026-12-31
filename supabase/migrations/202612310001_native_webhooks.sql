-- Native inbound webhook endpoints. Secrets are never stored in plaintext.
create table if not exists public.webhook_endpoints (
  id uuid primary key default gen_random_uuid(),
  automation_id uuid not null unique references public.automations(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  token text not null unique,
  secret_hash text not null,
  active boolean not null default true,
  last_received_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_webhook_endpoints_token_active
  on public.webhook_endpoints(token) where active = true;
create index if not exists idx_webhook_endpoints_workspace
  on public.webhook_endpoints(workspace_id);

alter table public.webhook_endpoints enable row level security;
-- No browser policies: endpoint management and delivery are service-role only.
-- Public requests are accepted only by the Edge Function after HMAC verification.


-- Store authenticated inbound requests for audit and future execution dispatch.
create table if not exists public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  endpoint_id uuid not null references public.webhook_endpoints(id) on delete cascade,
  automation_id uuid not null references public.automations(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  request_id text not null,
  payload jsonb not null,
  status text not null default 'received' check (status in ('received', 'processing', 'completed', 'failed')),
  received_at timestamptz not null default now(),
  processed_at timestamptz,
  error_message text,
  unique (endpoint_id, request_id)
);
create index if not exists idx_webhook_events_automation_received
  on public.webhook_events(automation_id, received_at desc);
alter table public.webhook_events enable row level security;
-- Service-role-only writes are performed by webhook-receiver. Workspace reads can
-- be exposed later through an authenticated UI policy when the event log is added.
