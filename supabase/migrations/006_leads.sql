-- Sales leads from the Paytoken website's "Book a free demo" form.
-- Only the server (service role) can read or write them; nobody else can.
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  phone text not null check (phone ~ '^[6-9][0-9]{9}$'),
  shop_name text not null check (char_length(shop_name) between 2 and 100),
  shop_type text not null default 'Other' check (char_length(shop_type) <= 40),
  area text not null default '' check (char_length(area) <= 100),
  message text not null default '' check (char_length(message) <= 500),
  status text not null default 'new' check (status in ('new', 'contacted', 'demo_done', 'won', 'lost')),
  client_hash text,
  created_at timestamptz not null default now()
);
create index if not exists leads_created_idx on public.leads (created_at desc);
create index if not exists leads_client_idx on public.leads (client_hash, created_at);

alter table public.leads enable row level security;
revoke all on public.leads from anon, authenticated;
grant select, insert, update, delete on public.leads to service_role;
