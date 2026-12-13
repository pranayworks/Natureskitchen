-- Paytoken as a platform: business types, client plans, pause/resume, per-shop payouts, short links.

alter table public.shops add column if not exists business_type text not null default 'tea'
  check (business_type in ('tea', 'bakery', 'tiffin', 'juice', 'other'));
alter table public.shops add column if not exists slug text
  check (slug is null or (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$' and slug !~ '--'));
create unique index if not exists shops_slug_key on public.shops (slug) where slug is not null;

-- Client plan (set by the Paytoken team only)
alter table public.shops add column if not exists plan_name text not null default '' check (char_length(plan_name) <= 60);
alter table public.shops add column if not exists plan_amount integer not null default 0 check (plan_amount between 0 and 10000000);
alter table public.shops add column if not exists paid_until date;
alter table public.shops add column if not exists suspended boolean not null default false;
alter table public.shops add column if not exists owner_phone text not null default '' check (owner_phone = '' or owner_phone ~ '^[6-9][0-9]{9}$');
alter table public.shops add column if not exists admin_note text not null default '' check (char_length(admin_note) <= 500);

-- Cashfree Easy Split: customer payments for this shop settle to the shop's own bank account.
-- Only the vendor id, its status and the last 4 digits of the account are kept here, never the full number.
alter table public.shops add column if not exists cf_vendor_id text check (cf_vendor_id is null or cf_vendor_id ~ '^[A-Za-z0-9_]{3,50}$');
alter table public.shops add column if not exists cf_vendor_status text not null default '';
alter table public.shops add column if not exists payout_last4 text not null default '' check (payout_last4 ~ '^[0-9A-Za-z@._-]{0,12}$');
alter table public.shops add column if not exists split_percent numeric(5,2) not null default 100 check (split_percent > 0 and split_percent <= 100);

-- Owners may edit their shop, but never these team-only fields (and never payment mode).
create or replace function public.protect_payment_mode() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.payment_mode := 'test';
      new.slug := null; new.plan_name := ''; new.plan_amount := 0; new.paid_until := null;
      new.suspended := false; new.admin_note := ''; new.cf_vendor_id := null; new.cf_vendor_status := '';
      new.payout_last4 := ''; new.split_percent := 100;
    else
      new.payment_mode := old.payment_mode; new.slug := old.slug; new.plan_name := old.plan_name;
      new.plan_amount := old.plan_amount; new.paid_until := old.paid_until; new.suspended := old.suspended;
      new.admin_note := old.admin_note; new.cf_vendor_id := old.cf_vendor_id; new.cf_vendor_status := old.cf_vendor_status;
      new.payout_last4 := old.payout_last4; new.split_percent := old.split_percent; new.owner_id := old.owner_id;
    end if;
  end if;
  return new;
end $$;

-- Money received from each client for their Paytoken plan.
create table if not exists public.client_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  amount integer not null check (amount > 0 and amount <= 10000000),
  paid_on date not null default (now() at time zone 'Asia/Kolkata')::date,
  method text not null default 'UPI' check (char_length(method) <= 30),
  note text not null default '' check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists client_payments_shop_idx on public.client_payments (shop_id, paid_on desc);
alter table public.client_payments enable row level security;
revoke all on public.client_payments from anon, authenticated;
grant select, insert, update, delete on public.client_payments to service_role;
