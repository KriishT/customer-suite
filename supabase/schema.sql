-- Tideline schema. Run once in the Supabase SQL editor on an empty project.
-- The app reads and writes with the service role from the server only, so row
-- level security is enabled with no policies: the public anon key can read nothing.

create table workspaces (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  support_email text not null,
  timezone text not null default 'America/New_York',
  reply_targets jsonb not null default '{"chat":15,"email":60,"sms":30,"voice":120}',
  greeting text not null default 'Hi. How can we help?',
  monthly_budget numeric not null default 100,
  plan_fee numeric not null default 0,
  phone_number text unique,
  created_at timestamptz not null default now()
);

-- A person's membership of a workspace (team + role)
create table users (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  user_id text not null,
  email text not null,
  full_name text not null,
  role text not null check (role in ('admin','member')),
  status text not null default 'active' check (status in ('active','invited')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

create table contacts (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  full_name text not null,
  email text,
  phone text,
  tags text[] not null default '{}',
  source text not null check (source in ('chat','email','sms','voice','manual')),
  unsubscribed boolean not null default false,
  created_at timestamptz not null default now(),
  last_contact_at timestamptz not null default now()
);
create unique index contacts_email on contacts (workspace_id, email) where email is not null;
create unique index contacts_phone on contacts (workspace_id, phone) where phone is not null;

create table conversations (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  contact_id text not null references contacts on delete cascade,
  channel text not null check (channel in ('chat','email','sms','voice')),
  status text not null default 'open' check (status in ('open','pending','resolved')),
  subject text,
  tags text[] not null default '{}',
  assigned_to text,
  needs_human text,
  waiting_since timestamptz,
  first_reply_seconds integer,
  ai_replied boolean not null default false,
  visitor_token text unique,
  external_id text,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index conversations_ws on conversations (workspace_id, status, last_message_at desc);

create table messages (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  conversation_id text not null references conversations on delete cascade,
  sender text not null check (sender in ('customer','agent','ai','note','system')),
  author text,
  body text not null,
  delivery text not null default 'sent' check (delivery in ('sent','failed','simulated','received')),
  raw text,
  created_at timestamptz not null default now()
);
create index messages_conv on messages (workspace_id, conversation_id, created_at);

create table tags (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  name text not null,
  unique (workspace_id, name)
);

create table ai_configs (
  id text primary key,
  workspace_id text not null unique references workspaces on delete cascade,
  business text not null default '',
  policies text not null default '',
  tone text not null default 'Warm and brief.',
  rules text not null default '',
  channels jsonb not null default '{"chat":true,"email":false,"sms":false,"voice":false}',
  handoff jsonb not null default '{"asks_human":true,"money":true,"missed_promise":true}'
);

create table broadcasts (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  subject text not null,
  body text not null,
  tags text[] not null default '{}',
  status text not null check (status in ('sending','complete','failed')),
  created_by text not null,
  created_at timestamptz not null default now()
);

create table broadcast_recipients (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  broadcast_id text not null references broadcasts on delete cascade,
  contact_id text not null,
  email text not null,
  status text not null check (status in ('queued','sent','failed')),
  opened_at timestamptz,
  error text,
  created_at timestamptz not null default now()
);

create table usage_logs (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  type text not null,
  units numeric not null default 1,
  cost_usd numeric not null default 0,
  created_at timestamptz not null default now()
);

create table billing_records (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  period text not null,
  amount_usd numeric not null,
  status text not null check (status in ('paid','due')),
  created_at timestamptz not null default now()
);

create table api_sync_logs (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  service text not null,
  event text not null,
  ok boolean not null,
  detail text,
  created_at timestamptz not null default now()
);

create table notifications (
  id text primary key,
  workspace_id text not null references workspaces on delete cascade,
  user_id text,
  text text not null,
  href text not null,
  read boolean not null default false,
  created_at timestamptz not null default now()
);

do $$
declare t text;
begin
  foreach t in array array['workspaces','users','contacts','conversations','messages','tags','ai_configs','broadcasts','broadcast_recipients','usage_logs','billing_records','api_sync_logs','notifications']
  loop execute format('alter table %I enable row level security', t); end loop;
end $$;
