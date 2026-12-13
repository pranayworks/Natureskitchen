-- Website trust features: real testimonials, opt-in "shops on Paytoken" list,
-- live public numbers, and "refer a shop" leads.

-- 1. Testimonials. Added only by the Paytoken team from /admin/testimonials,
--    and shown only when approved (use real words from real owners, with their permission).
create table if not exists public.testimonials (
  id uuid primary key default gen_random_uuid(),
  person_name text not null check (char_length(person_name) between 2 and 60),
  shop_name text not null check (char_length(shop_name) between 2 and 80),
  area text not null default '' check (char_length(area) <= 60),
  quote text not null check (char_length(quote) between 10 and 400),
  approved boolean not null default false,
  sort int not null default 0,
  created_at timestamptz not null default now()
);
alter table public.testimonials enable row level security;
revoke all on public.testimonials from anon, authenticated;
grant select, insert, update, delete on public.testimonials to service_role;

-- 2. A shop appears in "Shops using Paytoken" only if its owner turns this on.
alter table public.shops add column if not exists show_on_website boolean not null default false;

-- 3. Real numbers for the website. Test-mode shops and test orders are not counted.
create or replace function public.public_stats()
returns table (orders_served bigint, live_shops bigint, orders_today bigint)
language sql stable security definer set search_path = public as $$
  select
    count(*) filter (where o.status in ('paid', 'handed_over')),
    count(distinct o.shop_id) filter (where o.status in ('paid', 'handed_over') and o.paid_at > now() - interval '30 days'),
    count(*) filter (where o.status in ('paid', 'handed_over') and (o.paid_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date)
  from public.orders o
  where o.payment_mode <> 'test';
$$;
revoke all on function public.public_stats() from public, anon, authenticated;
grant execute on function public.public_stats() to service_role;

-- 4. "Refer a shop": same leads table, marked with where it came from.
alter table public.leads add column if not exists source text not null default 'demo' check (source in ('demo', 'referral'));
alter table public.leads add column if not exists referrer_name text not null default '' check (char_length(referrer_name) <= 80);
alter table public.leads add column if not exists referrer_phone text not null default '' check (referrer_phone = '' or referrer_phone ~ '^[6-9][0-9]{9}$');
