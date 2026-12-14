-- Subscription plans, managed by the Paytoken team in the admin panel and shown on the website's pricing page.
-- A price left empty shows as "Price on request".
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  key text not null unique check (key ~ '^[a-z0-9][a-z0-9-]{0,39}$'),
  name text not null check (char_length(name) between 2 and 40),
  tagline text not null default '' check (char_length(tagline) <= 100),
  monthly_price integer check (monthly_price is null or monthly_price between 0 and 1000000),
  yearly_price integer check (yearly_price is null or yearly_price between 0 and 10000000),
  setup_fee integer check (setup_fee is null or setup_fee between 0 and 1000000),
  features text[] not null default '{}' check (cardinality(features) <= 15),
  badge text not null default '' check (char_length(badge) <= 30),
  highlight boolean not null default false,
  show_on_website boolean not null default true,
  active boolean not null default true,
  sort integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.plans enable row level security;
revoke all on public.plans from anon, authenticated;
grant select, insert, update, delete on public.plans to service_role;

-- Starting plans (no prices yet; set them in the admin panel).
insert into public.plans (key, name, tagline, features, badge, highlight, show_on_website, sort) values
  ('chai', 'Chai', 'For tea stalls and juice shops',
   array['QR menu in Telugu, Hindi and English', 'UPI and cash-at-counter orders', 'Token numbers and counter (KOT) screen', 'Daily sales report', 'Money straight to your bank'], '', false, true, 1),
  ('busy', 'Busy shop', 'For tiffin centres, bakeries and fast food',
   array['Everything in Chai', 'Item options (less sugar, no onion…)', 'Printed order slips', 'Daily WhatsApp summary', 'Busiest-hour and top-item reports'], 'Most popular', true, true, 2),
  ('founding', 'Founding shop', 'Special price for our first 10 shops',
   array['Everything in Busy shop', 'Price locked for life', 'First month free'], 'First 10 shops', false, false, 3)
on conflict (key) do nothing;

-- Which plan a shop picked on the website when booking a demo.
alter table public.leads add column if not exists plan_key text not null default '' check (char_length(plan_key) <= 40);
alter table public.leads add column if not exists billing_cycle text not null default '' check (billing_cycle in ('', 'monthly', 'yearly'));
