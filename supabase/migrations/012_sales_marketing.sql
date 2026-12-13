-- Team sales tools: shops to visit (field visits pipeline), marketing activities, and targets.
-- Only the server (service role) can read or write these.

create table if not exists public.prospects (
  id uuid primary key default gen_random_uuid(),
  shop_name text not null check (char_length(shop_name) between 2 and 100),
  owner_name text not null default '' check (char_length(owner_name) <= 80),
  phone text not null default '' check (phone = '' or phone ~ '^[6-9][0-9]{9}$'),
  area text not null default '' check (char_length(area) <= 100),
  business_type text not null default 'tea' check (business_type in ('tea', 'bakery', 'tiffin', 'juice', 'other')),
  status text not null default 'to_visit' check (status in ('to_visit', 'visited', 'interested', 'demo_done', 'won', 'lost')),
  source text not null default 'walk_in' check (source in ('walk_in', 'referral', 'website', 'call', 'marketing', 'other')),
  expected_value integer not null default 0 check (expected_value between 0 and 10000000),
  visit_count integer not null default 0 check (visit_count >= 0),
  last_visited_on date,
  next_follow_up date,
  notes text not null default '' check (char_length(notes) <= 4000),
  lost_reason text not null default '' check (char_length(lost_reason) <= 200),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists prospects_status_idx on public.prospects (status, next_follow_up);

-- Every visit to a prospect, so "visits this week" counts repeat visits too.
create table if not exists public.prospect_visits (
  id uuid primary key default gen_random_uuid(),
  prospect_id uuid not null references public.prospects(id) on delete cascade,
  visited_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
create index if not exists prospect_visits_day_idx on public.prospect_visits (visited_on desc);

create table if not exists public.marketing_activities (
  id uuid primary key default gen_random_uuid(),
  done_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  channel text not null check (channel in ('flyer', 'poster', 'whatsapp', 'instagram', 'facebook', 'google', 'youtube', 'referral', 'event', 'visit', 'other')),
  title text not null check (char_length(title) between 2 and 120),
  area text not null default '' check (char_length(area) <= 100),
  cost integer not null default 0 check (cost between 0 and 10000000),
  reach integer not null default 0 check (reach between 0 and 100000000),
  leads integer not null default 0 check (leads between 0 and 1000000),
  notes text not null default '' check (char_length(notes) <= 1000),
  created_at timestamptz not null default now()
);
create index if not exists marketing_done_idx on public.marketing_activities (done_on desc);

-- Simple team settings, e.g. the weekly visit target.
create table if not exists public.admin_settings (
  key text primary key check (key ~ '^[a-z_]{2,40}$'),
  value text not null default '' check (char_length(value) <= 200),
  updated_at timestamptz not null default now()
);
insert into public.admin_settings (key, value) values ('visits_per_week', '20'), ('clients_target', '10') on conflict (key) do nothing;

alter table public.prospects enable row level security;
alter table public.prospect_visits enable row level security;
alter table public.marketing_activities enable row level security;
alter table public.admin_settings enable row level security;
revoke all on public.prospects, public.prospect_visits, public.marketing_activities, public.admin_settings from anon, authenticated;
grant select, insert, update, delete on public.prospects, public.prospect_visits, public.marketing_activities, public.admin_settings to service_role;
