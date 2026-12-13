-- Natures Kitchen Tea Stall database schema for Supabase (Postgres).
-- Run this once in Supabase: SQL Editor -> New query -> paste -> Run.

create extension if not exists pgcrypto;

-- India business day. Tokens restart from 1 every day.
create or replace function public.india_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Kolkata')::date
$$;

-- ---------- Tables ----------

create table if not exists public.shops (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  area text not null default '',
  payment_mode text not null default 'test' check (payment_mode in ('test', 'phonepe')),
  accepting_orders boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null default 'Other',
  price integer not null default 0 check (price >= 0 and price <= 100000), -- rupees
  available boolean not null default true,
  counter_only boolean not null default false, -- shown but paid at the counter (e.g. cigarettes)
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists menu_items_shop_idx on public.menu_items (shop_id, sort_order);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  day date not null default public.india_today(),
  token integer,
  items jsonb not null,               -- [{item_id, name, qty, price}]
  amount integer not null check (amount > 0), -- rupees
  status text not null default 'awaiting_payment'
    check (status in ('awaiting_payment', 'paid', 'handed_over', 'cancelled')),
  payment_mode text not null default 'test' check (payment_mode in ('test', 'phonepe')),
  payment_ref text,
  access_code text not null default encode(extensions.gen_random_bytes(18), 'hex'),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  handed_over_at timestamptz,
  unique (shop_id, day, token)
);
create index if not exists orders_shop_day_idx on public.orders (shop_id, day, status);

create table if not exists public.token_counters (
  shop_id uuid not null references public.shops(id) on delete cascade,
  day date not null,
  last_token integer not null default 0,
  primary key (shop_id, day)
);

-- ---------- Row level security ----------
-- Shop owners manage their own data from the dashboard.
-- Customers never touch tables directly: the server uses the service role key.

alter table public.shops enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.token_counters enable row level security;

drop policy if exists "owner manages shop" on public.shops;
create policy "owner manages shop" on public.shops
  for all to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

drop policy if exists "owner manages menu" on public.menu_items;
create policy "owner manages menu" on public.menu_items
  for all to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())));

-- Owners can see their orders. Changes go through hand_over() below.
drop policy if exists "owner reads orders" on public.orders;
create policy "owner reads orders" on public.orders
  for select to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())));

-- Owners may not switch a shop to live payments themselves from the browser;
-- payment_mode is changed by the operator in the Supabase table editor.
create or replace function public.protect_payment_mode() returns trigger
language plpgsql set search_path = public as $$
begin
  if auth.role() = 'authenticated' then
    if tg_op = 'INSERT' then
      new.payment_mode := 'test';
    elsif new.payment_mode is distinct from old.payment_mode then
      new.payment_mode := old.payment_mode;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists shops_protect_payment_mode on public.shops;
create trigger shops_protect_payment_mode before insert or update on public.shops
  for each row execute function public.protect_payment_mode();

-- ---------- Payment: mark paid and give the next token (server only) ----------

create or replace function public.mark_order_paid(p_order_id uuid, p_mode text, p_ref text)
returns integer
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
  t integer;
begin
  select * into o from public.orders where id = p_order_id for update;
  if not found then
    raise exception 'order not found';
  end if;
  if o.status <> 'awaiting_payment' then
    return o.token; -- already paid: do nothing, return the existing token
  end if;

  insert into public.token_counters (shop_id, day, last_token)
  values (o.shop_id, o.day, 1)
  on conflict (shop_id, day) do update set last_token = token_counters.last_token + 1
  returning last_token into t;

  update public.orders
     set status = 'paid', token = t, payment_mode = p_mode, payment_ref = p_ref, paid_at = now()
   where id = p_order_id;
  return t;
end $$;

revoke all on function public.mark_order_paid(uuid, text, text) from public, anon, authenticated;
grant execute on function public.mark_order_paid(uuid, text, text) to service_role;

-- ---------- Counter: match a token and hand over (shop owner) ----------

create or replace function public.hand_over(p_shop_id uuid, p_token integer)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not exists (select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()) then
    raise exception 'not your shop';
  end if;

  select * into o from public.orders
   where shop_id = p_shop_id and day = public.india_today() and token = p_token
   for update;

  if not found then
    return json_build_object('ok', false, 'message', format('Token #%s has no paid order today. Do not hand over.', p_token));
  end if;
  if o.status = 'handed_over' then
    return json_build_object('ok', false, 'message', format('Token #%s was already handed over.', p_token));
  end if;
  if o.status <> 'paid' then
    return json_build_object('ok', false, 'message', format('Token #%s is not paid.', p_token));
  end if;

  update public.orders set status = 'handed_over', handed_over_at = now() where id = o.id;
  return json_build_object('ok', true, 'message', format('Matched. Token #%s handed over.', p_token), 'items', o.items);
end $$;

revoke all on function public.hand_over(uuid, integer) from public, anon;
grant execute on function public.hand_over(uuid, integer) to authenticated;

-- ---------- Live updates for the KOT screen ----------
do $$
begin
  alter publication supabase_realtime add table public.orders;
exception when duplicate_object then null;
end $$;

-- ---------- Table access ----------
-- Some Supabase projects don't expose new tables automatically, so grant exactly what each role needs.
grant select, insert, update, delete on public.shops, public.menu_items, public.orders, public.token_counters to service_role;
grant select, insert, update, delete on public.shops, public.menu_items to authenticated;
grant select on public.orders to authenticated;
revoke truncate, trigger, references on public.shops, public.menu_items, public.orders, public.token_counters from anon, authenticated;
revoke all on public.token_counters from anon, authenticated;
revoke all on public.shops, public.menu_items, public.orders from anon;

-- ---------- Order ready (staff tap "Ready", customer's phone buzzes) ----------
alter table public.orders add column if not exists ready_at timestamptz;

create or replace function public.mark_ready(p_shop_id uuid, p_token integer)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not exists (select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()) then
    raise exception 'not your shop';
  end if;
  select * into o from public.orders
   where shop_id = p_shop_id and day = public.india_today() and token = p_token
   for update;
  if not found or o.status <> 'paid' then
    return json_build_object('ok', false, 'message', format('Token #%s is not a pending paid order.', p_token));
  end if;
  update public.orders set ready_at = coalesce(ready_at, now()) where id = o.id;
  return json_build_object('ok', true, 'message', format('Token #%s marked ready.', p_token));
end $$;
revoke all on function public.mark_ready(uuid, integer) from public, anon;
grant execute on function public.mark_ready(uuid, integer) to authenticated;

-- ---------- Cashfree as a payment option ----------
alter table public.shops drop constraint if exists shops_payment_mode_check;
alter table public.shops add constraint shops_payment_mode_check check (payment_mode in ('test', 'phonepe', 'cashfree'));
alter table public.orders drop constraint if exists orders_payment_mode_check;
alter table public.orders add constraint orders_payment_mode_check check (payment_mode in ('test', 'phonepe', 'cashfree'));
