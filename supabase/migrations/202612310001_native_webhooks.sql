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
