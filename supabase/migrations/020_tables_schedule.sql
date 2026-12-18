-- Table service and order-for-later.
-- shops.table_count: how many tables have their own QR (0 = counter only). Owners set it themselves.
alter table public.shops add column if not exists table_count integer not null default 0 check (table_count between 0 and 100);

-- orders.table_no: the table whose QR the customer scanned (null = counter / takeaway).
-- orders.pickup_at: when the customer wants the order ready (null = now).
alter table public.orders add column if not exists table_no integer check (table_no between 1 and 100);
alter table public.orders add column if not exists pickup_at timestamptz;

-- "Call waiter" from a table. Customers never write here directly: the server inserts after checks.
create table if not exists public.waiter_calls (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  table_no integer not null check (table_no between 1 and 100),
  reason text not null default 'waiter' check (reason in ('waiter', 'water', 'bill')),
  client_hash text not null default '' check (char_length(client_hash) <= 80),
  created_at timestamptz not null default now(),
  attended_at timestamptz
);
create index if not exists waiter_calls_shop_open_idx on public.waiter_calls (shop_id, created_at desc) where attended_at is null;
alter table public.waiter_calls enable row level security;

drop policy if exists "owner reads waiter calls" on public.waiter_calls;
create policy "owner reads waiter calls" on public.waiter_calls
  for select to authenticated
  using (exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())));

revoke all on public.waiter_calls from anon, authenticated;
grant select on public.waiter_calls to authenticated;
grant select, insert, update on public.waiter_calls to service_role;

-- Staff tap "Done" on a call. Only the shop's owner login can, and only for open calls.
create or replace function public.attend_waiter_call(p_call_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare c public.waiter_calls;
begin
  select * into c from public.waiter_calls where id = p_call_id;
  if c.id is null or not exists (select 1 from public.shops s where s.id = c.shop_id and s.owner_id = auth.uid()) then
    raise exception 'not your shop';
  end if;
  update public.waiter_calls set attended_at = coalesce(attended_at, now()) where id = p_call_id;
  return json_build_object('ok', true);
end $$;
revoke all on function public.attend_waiter_call(uuid) from public, anon;
grant execute on function public.attend_waiter_call(uuid) to authenticated;

-- Live "Table 5 is calling" on the KOT screen.
do $$
begin
  alter publication supabase_realtime add table public.waiter_calls;
exception when duplicate_object or undefined_object then null;
end $$;
