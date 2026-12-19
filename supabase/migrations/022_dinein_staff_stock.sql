-- Dine-in (tables with one running bill, GST bill, reservations), staff logins, menu details and daily stock.
-- Safe to run more than once.

-- ---------- Plan features ----------
alter table public.plans drop constraint if exists plans_unlocks_check;
alter table public.plans add constraint plans_unlocks_check
  check (unlocks <@ array['options', 'print', 'wa_summary', 'insights', 'tables', 'schedule', 'staff', 'stock']::text[]);
alter table public.shops drop constraint if exists shops_features_check;
alter table public.shops add constraint shops_features_check
  check (features <@ array['options', 'print', 'wa_summary', 'insights', 'tables', 'schedule', 'staff', 'stock']::text[]);

-- ---------- Bill details (GST) ----------
alter table public.shops add column if not exists gstin text not null default '' check (gstin = '' or gstin ~ '^[0-9]{2}[A-Z0-9]{13}$');
alter table public.shops add column if not exists gst_percent numeric(4,2) not null default 0 check (gst_percent in (0, 5, 12, 18));
alter table public.shops add column if not exists prices_include_gst boolean not null default true;
alter table public.shops add column if not exists bill_name text not null default '' check (char_length(bill_name) <= 80);
alter table public.shops add column if not exists bill_address text not null default '' check (char_length(bill_address) <= 200);
alter table public.shops add column if not exists bill_phone text not null default '' check (char_length(bill_phone) <= 20);
alter table public.shops add column if not exists bill_footer text not null default '' check (char_length(bill_footer) <= 120);
alter table public.shops add column if not exists bill_seq integer not null default 0 check (bill_seq >= 0);

-- ---------- Menu details ----------
alter table public.menu_items add column if not exists diet text check (diet in ('veg', 'nonveg', 'egg'));
alter table public.menu_items add column if not exists spice boolean not null default false;
alter table public.menu_items add column if not exists description text not null default '' check (char_length(description) <= 140);
alter table public.menu_items add column if not exists stock integer check (stock between 0 and 100000);

-- ---------- Dine-in table sessions ----------
create table if not exists public.table_sessions (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  table_no integer not null check (table_no between 1 and 100),
  status text not null default 'open' check (status in ('open', 'billed', 'paid', 'closed')),
  guest_name text not null default '' check (char_length(guest_name) <= 60),
  guests smallint check (guests between 1 and 50),
  opened_at timestamptz not null default now(),
  billed_at timestamptz,
  paid_at timestamptz,
  closed_at timestamptz,
  bill_no integer,
  pay_method text check (pay_method in ('cash', 'upi', 'card')),
  subtotal numeric(10,2),
  cgst numeric(10,2),
  sgst numeric(10,2),
  round_off numeric(6,2),
  total integer
);
create unique index if not exists table_sessions_one_live on public.table_sessions (shop_id, table_no) where status in ('open', 'billed', 'paid');
create index if not exists table_sessions_shop_idx on public.table_sessions (shop_id, opened_at desc);

alter table public.orders add column if not exists session_id uuid references public.table_sessions(id) on delete set null;
alter table public.orders add column if not exists settled_by text check (settled_by in ('cash', 'upi', 'card'));
create index if not exists orders_session_idx on public.orders (session_id) where session_id is not null;
alter table public.orders drop constraint if exists orders_payment_mode_check;
alter table public.orders add constraint orders_payment_mode_check check (payment_mode in ('test', 'phonepe', 'cashfree', 'cash', 'table'));

-- ---------- Reservations ----------
create table if not exists public.table_reservations (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  table_no integer check (table_no between 1 and 100),
  name text not null check (char_length(name) between 1 and 60),
  phone text not null default '' check (phone = '' or phone ~ '^[0-9]{10}$'),
  guests smallint not null default 2 check (guests between 1 and 50),
  reserve_at timestamptz not null,
  note text not null default '' check (char_length(note) <= 200),
  status text not null default 'booked' check (status in ('booked', 'seated', 'cancelled', 'no_show')),
  created_at timestamptz not null default now()
);
create index if not exists table_reservations_shop_idx on public.table_reservations (shop_id, reserve_at);

-- ---------- Staff ----------
create table if not exists public.shop_members (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null,
  email text not null default '' check (char_length(email) <= 200),
  name text not null default '' check (char_length(name) <= 60),
  role text not null check (role in ('manager', 'cashier', 'waiter', 'kitchen')),
  created_at timestamptz not null default now(),
  unique (shop_id, user_id)
);

-- The shop's owner, or a staff member (optionally only these roles).
create or replace function public.is_shop_staff(p_shop uuid, p_roles text[] default null)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.shops where id = p_shop and owner_id = auth.uid())
      or exists (select 1 from public.shop_members where shop_id = p_shop and user_id = auth.uid()
                  and (p_roles is null or role = any(p_roles)));
$$;
revoke all on function public.is_shop_staff(uuid, text[]) from public, anon;
grant execute on function public.is_shop_staff(uuid, text[]) to authenticated;

alter table public.shop_members enable row level security;
alter table public.table_sessions enable row level security;
alter table public.table_reservations enable row level security;

drop policy if exists "staff see their team" on public.shop_members;
create policy "staff see their team" on public.shop_members for select to authenticated
  using (user_id = (select auth.uid()) or exists (select 1 from public.shops s where s.id = shop_id and s.owner_id = (select auth.uid())));
drop policy if exists "staff read shop" on public.shops;
create policy "staff read shop" on public.shops for select to authenticated using (public.is_shop_staff(id));
drop policy if exists "staff read orders" on public.orders;
create policy "staff read orders" on public.orders for select to authenticated using (public.is_shop_staff(shop_id));
drop policy if exists "staff update menu" on public.menu_items;
create policy "staff update menu" on public.menu_items for update to authenticated
  using (public.is_shop_staff(shop_id, array['manager', 'cashier', 'kitchen'])) with check (public.is_shop_staff(shop_id, array['manager', 'cashier', 'kitchen']));
drop policy if exists "owner reads waiter calls" on public.waiter_calls;
create policy "owner reads waiter calls" on public.waiter_calls for select to authenticated using (public.is_shop_staff(shop_id));
drop policy if exists "staff read table sessions" on public.table_sessions;
create policy "staff read table sessions" on public.table_sessions for select to authenticated using (public.is_shop_staff(shop_id));
drop policy if exists "staff manage reservations" on public.table_reservations;
create policy "staff manage reservations" on public.table_reservations for all to authenticated
  using (public.is_shop_staff(shop_id, array['manager', 'cashier', 'waiter'])) with check (public.is_shop_staff(shop_id, array['manager', 'cashier', 'waiter']));

revoke all on public.shop_members, public.table_sessions from anon, authenticated;
grant select on public.shop_members, public.table_sessions to authenticated;
revoke all on public.table_reservations from anon;
grant select, insert, update, delete on public.table_reservations to authenticated;
grant select, insert, update, delete on public.shop_members, public.table_sessions, public.table_reservations to service_role;

-- ---------- Staff can work the counter (same checks, owner or staff) ----------
create or replace function public.hand_over(p_shop_id uuid, p_token integer, p_pin text default null)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not your shop';
  end if;
  select * into o from public.orders
   where shop_id = p_shop_id and day = public.india_today() and token = p_token
   for update;
  if not found then
    return json_build_object('ok', false, 'message', format('Token #%s has no order today. Do not hand over.', p_token));
  end if;
  if o.status = 'handed_over' then
    return json_build_object('ok', false, 'message', format('Token #%s was already handed over at %s. Do not hand over again.',
      p_token, to_char(o.handed_over_at at time zone 'Asia/Kolkata', 'HH12:MI AM')));
  end if;
  if o.status <> 'paid' then
    return json_build_object('ok', false, 'message', format('Token #%s is not paid.', p_token));
  end if;
  if o.payment_mode = 'cash' and o.cash_received_at is null then
    return json_build_object('ok', false, 'cash_due', true, 'message',
      format('Token #%s is a CASH order. Collect Rs %s first, tap "Cash received", then hand over.', p_token, o.amount));
  end if;
  if p_pin is not null and o.pickup_pin is not null and p_pin <> o.pickup_pin then
    return json_build_object('ok', false, 'message', format('PIN does not match token #%s. Do not hand over.', p_token));
  end if;
  update public.orders set status = 'handed_over', handed_over_at = now() where id = o.id;
  return json_build_object('ok', true, 'message', format('Matched. Token #%s handed over.', p_token), 'items', o.items);
end $$;
revoke all on function public.hand_over(uuid, integer, text) from public, anon;
grant execute on function public.hand_over(uuid, integer, text) to authenticated;

create or replace function public.mark_ready(p_shop_id uuid, p_token integer)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not public.is_shop_staff(p_shop_id) then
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

create or replace function public.mark_cash_received(p_shop_id uuid, p_token integer)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not your shop';
  end if;
  select * into o from public.orders
   where shop_id = p_shop_id and day = public.india_today() and token = p_token
   for update;
  if not found or o.status <> 'paid' or o.payment_mode <> 'cash' then
    return json_build_object('ok', false, 'message', format('Token #%s is not an open cash order.', p_token));
  end if;
  update public.orders set cash_received_at = coalesce(cash_received_at, now()) where id = o.id;
  return json_build_object('ok', true, 'message', format('Cash Rs %s received for token #%s. You can hand it over now.', o.amount, p_token));
end $$;
revoke all on function public.mark_cash_received(uuid, integer) from public, anon;
grant execute on function public.mark_cash_received(uuid, integer) to authenticated;

create or replace function public.cancel_cash_order(p_shop_id uuid, p_token integer)
returns json
language plpgsql security definer set search_path = public as $$
declare
  o public.orders;
begin
  if not public.is_shop_staff(p_shop_id) then
    raise exception 'not your shop';
  end if;
  select * into o from public.orders
   where shop_id = p_shop_id and day = public.india_today() and token = p_token
   for update;
  if not found or o.status not in ('paid', 'handed_over') or o.payment_mode not in ('cash', 'table') or o.cash_received_at is not null
     or (o.payment_mode = 'cash' and o.status <> 'paid') then
    return json_build_object('ok', false, 'message', format('Token #%s can''t be cancelled here.', p_token));
  end if;
  update public.orders set status = 'cancelled' where id = o.id;
  return json_build_object('ok', true, 'message', case when o.payment_mode = 'table'
    then format('Token #%s cancelled and removed from Table %s''s bill.', p_token, o.table_no)
    else format('Token #%s cancelled (cash not paid).', p_token) end);
end $$;
revoke all on function public.cancel_cash_order(uuid, integer) from public, anon;
grant execute on function public.cancel_cash_order(uuid, integer) to authenticated;

create or replace function public.sales_report(p_shop_id uuid, p_day date)
returns json
language plpgsql stable security definer set search_path = public as $$
declare
  result json;
begin
  if not public.is_shop_staff(p_shop_id, array['manager']) then
    raise exception 'not your shop';
  end if;

  with sold as (
    select * from public.orders
     where shop_id = p_shop_id and status in ('paid', 'handed_over')
       and (payment_mode not in ('cash', 'table') or cash_received_at is not null)
       and day in (p_day, p_day - 1, p_day - 7)
  ),
  totals as (
    select day, count(*) as orders, coalesce(sum(amount), 0) as revenue
      from sold group by day
  ),
  items as (
    select i->>'name' as name, sum((i->>'qty')::int) as qty, sum((i->>'qty')::int * (i->>'price')::int) as revenue
      from sold, jsonb_array_elements(sold.items) i
     where sold.day = p_day
     group by 1 order by 2 desc, 1
  ),
  hours as (
    select extract(hour from paid_at at time zone 'Asia/Kolkata')::int as hour, count(*) as orders, sum(amount) as revenue
      from sold where day = p_day group by 1 order by 1
  ),
  fb as (
    select count(*) filter (where feedback = 'up') as up, count(*) filter (where feedback = 'down') as down
      from sold where day = p_day
  ),
  notes as (
    select token, feedback_note as note from sold
     where day = p_day and feedback = 'down' and coalesce(feedback_note, '') <> ''
     order by paid_at desc limit 10
  )
  select json_build_object(
    'day', p_day,
    'today', (select json_build_object('orders', coalesce(orders, 0), 'revenue', coalesce(revenue, 0)) from (select 1) x left join totals on totals.day = p_day),
    'yesterday', (select json_build_object('orders', coalesce(orders, 0), 'revenue', coalesce(revenue, 0)) from (select 1) x left join totals on totals.day = p_day - 1),
    'last_week', (select json_build_object('orders', coalesce(orders, 0), 'revenue', coalesce(revenue, 0)) from (select 1) x left join totals on totals.day = p_day - 7),
    'split', (select json_build_object(
        'cash', coalesce(sum(amount) filter (where payment_mode = 'cash' or settled_by = 'cash'), 0),
        'online', coalesce(sum(amount) filter (where payment_mode <> 'cash' and coalesce(settled_by, '') <> 'cash'), 0)) from sold where day = p_day),
    'open_tables', (select json_build_object('tables', count(distinct session_id), 'amount', coalesce(sum(amount), 0)) from public.orders
        where shop_id = p_shop_id and day = p_day and status in ('paid', 'handed_over') and payment_mode = 'table' and cash_received_at is null),
    'cash_pending', (select json_build_object('orders', count(*), 'amount', coalesce(sum(amount), 0)) from public.orders
        where shop_id = p_shop_id and day = p_day and status = 'paid' and payment_mode = 'cash' and cash_received_at is null),
    'items', coalesce((select json_agg(items) from items), '[]'::json),
    'hours', coalesce((select json_agg(hours) from hours), '[]'::json),
    'feedback', (select row_to_json(fb) from fb),
    'complaints', coalesce((select json_agg(notes) from notes), '[]'::json)
  ) into result;
  return result;
end $$;
revoke all on function public.sales_report(uuid, date) from public, anon;
grant execute on function public.sales_report(uuid, date) to authenticated;

create or replace function public.attend_waiter_call(p_call_id uuid)
returns json language plpgsql security definer set search_path = public as $$
declare c public.waiter_calls;
begin
  select * into c from public.waiter_calls where id = p_call_id;
  if c.id is null or not public.is_shop_staff(c.shop_id) then raise exception 'not your shop'; end if;
  update public.waiter_calls set attended_at = coalesce(attended_at, now()) where id = p_call_id;
  return json_build_object('ok', true);
end $$;

-- ---------- Table bill ----------
-- Works out the bill from every order at the table (cancelled ones left out), with CGST and SGST.
create or replace function public.table_bill_data(p_session uuid)
returns json language plpgsql stable security definer set search_path = public as $$
declare
  s public.table_sessions;
  sh public.shops;
  amt integer;
  r numeric;
  taxable numeric; c numeric; g numeric; exact numeric; grand integer;
begin
  select * into s from public.table_sessions where id = p_session;
  if s.id is null or not public.is_shop_staff(s.shop_id) then raise exception 'not your shop'; end if;
  select * into sh from public.shops where id = s.shop_id;
  select coalesce(sum(amount), 0) into amt from public.orders where session_id = s.id and status in ('paid', 'handed_over');
  r := sh.gst_percent;
  if r = 0 then
    taxable := amt; c := 0; g := 0; grand := amt;
  elsif sh.prices_include_gst then
    taxable := round(amt / (1 + r / 100), 2);
    c := round((amt - taxable) / 2, 2); g := (amt - taxable) - c; grand := amt;
  else
    taxable := amt; c := round(amt * r / 200, 2); g := c;
    grand := round(amt + c + g);
  end if;
  exact := taxable + c + g;
  return json_build_object(
    'session', s.id, 'table', s.table_no, 'status', s.status, 'bill_no', s.bill_no, 'guest_name', s.guest_name, 'guests', s.guests,
    'opened_at', s.opened_at, 'billed_at', s.billed_at, 'paid_at', s.paid_at, 'pay_method', s.pay_method,
    'shop', json_build_object('name', coalesce(nullif(sh.bill_name, ''), sh.name), 'address', coalesce(nullif(sh.bill_address, ''), sh.area, ''),
        'phone', coalesce(nullif(sh.bill_phone, ''), sh.owner_phone, ''), 'gstin', sh.gstin, 'footer', sh.bill_footer),
    'gst_percent', r, 'prices_include_gst', sh.prices_include_gst,
    'items', coalesce((select json_agg(x order by x.first_at, x.name) from (
        select i->>'name' as name, (i->>'price')::int as price, sum((i->>'qty')::int) as qty,
               sum((i->>'qty')::int * (i->>'price')::int) as amount, min(o.paid_at) as first_at
          from public.orders o, jsonb_array_elements(o.items) i
         where o.session_id = s.id and o.status in ('paid', 'handed_over')
         group by 1, 2) x), '[]'::json),
    'orders', (select count(*) from public.orders where session_id = s.id and status in ('paid', 'handed_over')),
    'item_total', amt, 'taxable', taxable, 'cgst', c, 'sgst', g, 'round_off', grand - exact, 'total', grand);
end $$;
revoke all on function public.table_bill_data(uuid) from public, anon;
grant execute on function public.table_bill_data(uuid) to authenticated, service_role;

-- "Print bill": gives the bill its number (once) and locks in the totals. More orders later reopen the table.
create or replace function public.table_bill(p_session uuid)
returns json language plpgsql security definer set search_path = public as $$
declare s public.table_sessions; b json; n integer;
begin
  select * into s from public.table_sessions where id = p_session for update;
  if s.id is null or not public.is_shop_staff(s.shop_id, array['manager', 'cashier', 'waiter']) then raise exception 'not your shop'; end if;
  if s.status not in ('open', 'billed') then return public.table_bill_data(p_session); end if;
  if not exists (select 1 from public.orders where session_id = s.id and status in ('paid', 'handed_over')) then
    raise exception 'no orders on this table yet';
  end if;
  n := s.bill_no;
  if n is null then
    update public.shops set bill_seq = bill_seq + 1 where id = s.shop_id returning bill_seq into n;
  end if;
  b := public.table_bill_data(p_session);
  update public.table_sessions set status = 'billed', billed_at = now(), bill_no = n,
    subtotal = (b->>'taxable')::numeric, cgst = (b->>'cgst')::numeric, sgst = (b->>'sgst')::numeric,
    round_off = (b->>'round_off')::numeric, total = (b->>'total')::int
   where id = p_session;
  return public.table_bill_data(p_session);
end $$;
revoke all on function public.table_bill(uuid) from public, anon;
grant execute on function public.table_bill(uuid) to authenticated;

-- "Payment received": the whole table is paid (cash, UPI or card). Its orders count in sales from now.
create or replace function public.table_settle(p_session uuid, p_method text)
returns json language plpgsql security definer set search_path = public as $$
declare s public.table_sessions;
begin
  if p_method not in ('cash', 'upi', 'card') then raise exception 'pay method'; end if;
  select * into s from public.table_sessions where id = p_session;
  if s.id is null or not public.is_shop_staff(s.shop_id, array['manager', 'cashier']) then raise exception 'not your shop'; end if;
  if s.status = 'paid' then return public.table_bill_data(p_session); end if;
  if s.status not in ('open', 'billed') then raise exception 'table already closed'; end if;
  perform public.table_bill(p_session); -- always settle against a fresh, numbered bill
  update public.table_sessions set status = 'paid', paid_at = now(), pay_method = p_method where id = p_session;
  update public.orders set cash_received_at = now(), settled_by = p_method
   where session_id = p_session and status in ('paid', 'handed_over') and cash_received_at is null;
  return public.table_bill_data(p_session);
end $$;
revoke all on function public.table_settle(uuid, text) from public, anon;
grant execute on function public.table_settle(uuid, text) to authenticated;

-- "Table cleared": the table shows as empty again. Only once paid, or if nobody ordered.
create or replace function public.table_clear(p_session uuid)
returns json language plpgsql security definer set search_path = public as $$
declare s public.table_sessions;
begin
  select * into s from public.table_sessions where id = p_session for update;
  if s.id is null or not public.is_shop_staff(s.shop_id) then raise exception 'not your shop'; end if;
  if s.status = 'closed' then return json_build_object('ok', true); end if;
  if s.status <> 'paid' and exists (select 1 from public.orders where session_id = s.id and status in ('paid', 'handed_over')) then
    return json_build_object('ok', false, 'message', format('Table %s has an unpaid bill. Take the payment first.', s.table_no));
  end if;
  update public.table_sessions set status = 'closed', closed_at = now() where id = p_session;
  return json_build_object('ok', true);
end $$;
revoke all on function public.table_clear(uuid) from public, anon;
grant execute on function public.table_clear(uuid) to authenticated;

-- Staff seat guests (walk-in or a reservation): the table shows as taken before anyone orders.
create or replace function public.table_open(p_shop uuid, p_table integer, p_name text default '', p_guests integer default null, p_reservation uuid default null)
returns json language plpgsql security definer set search_path = public as $$
declare sid uuid; cnt integer;
begin
  if not public.is_shop_staff(p_shop, array['manager', 'cashier', 'waiter']) then raise exception 'not your shop'; end if;
  select table_count into cnt from public.shops where id = p_shop;
  if p_table is null or p_table < 1 or p_table > coalesce(cnt, 0) then raise exception 'no such table'; end if;
  select id into sid from public.table_sessions where shop_id = p_shop and table_no = p_table and status in ('open', 'billed', 'paid');
  if sid is not null then return json_build_object('ok', false, 'message', format('Table %s is already taken.', p_table)); end if;
  insert into public.table_sessions (shop_id, table_no, guest_name, guests)
  values (p_shop, p_table, left(coalesce(p_name, ''), 60), case when p_guests between 1 and 50 then p_guests end)
  returning id into sid;
  if p_reservation is not null then
    update public.table_reservations set status = 'seated', table_no = p_table where id = p_reservation and shop_id = p_shop;
  end if;
  return json_build_object('ok', true, 'session', sid);
end $$;
revoke all on function public.table_open(uuid, integer, text, integer, uuid) from public, anon;
grant execute on function public.table_open(uuid, integer, text, integer, uuid) to authenticated;

-- ---------- Daily stock ----------
-- When an order goes to the kitchen, its items come off the stock count; at 0 the item shows as sold out.
create or replace function public.use_stock()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'paid' and (tg_op = 'INSERT' or old.status is distinct from 'paid') then
    update public.menu_items m
       set stock = greatest(m.stock - x.qty, 0),
           available = case when m.stock - x.qty <= 0 then false else m.available end
      from (select (i->>'item_id')::uuid as id, sum((i->>'qty')::int) as qty
              from jsonb_array_elements(new.items) i
             where (i->>'item_id') ~ '^[0-9a-f-]{36}$' group by 1) x
     where m.id = x.id and m.shop_id = new.shop_id and m.stock is not null;
  end if;
  return null;
end $$;
drop trigger if exists orders_use_stock on public.orders;
create trigger orders_use_stock after insert or update of status on public.orders for each row execute function public.use_stock();

-- ---------- Live screens ----------
do $$ begin alter publication supabase_realtime add table public.table_sessions; exception when duplicate_object or undefined_object then null; end $$;
do $$ begin alter publication supabase_realtime add table public.table_reservations; exception when duplicate_object or undefined_object then null; end $$;

-- ---------- Plans: Busy shop and Founding include the new features; website text mentions them ----------
update public.plans set unlocks = array(select distinct unnest(unlocks || array['tables', 'schedule', 'staff', 'stock']::text[]))
 where key in ('busy', 'founding');
update public.shops s set features = array(select distinct unnest(s.features || array['tables', 'schedule', 'staff', 'stock']::text[]))
 where s.plan_key in ('busy', 'founding');
update public.plans set features = (select array_agg(f) from (select f from unnest(features || array['Veg / non-veg filters and spice level']::text[]) with ordinality as t(f, n) group by f order by min(n) limit 15) x)
 where key = 'chai' and not ('Veg / non-veg filters and spice level' = any(features));
update public.plans set features = (select array_agg(f) from (select f from unnest(features || array['Dine-in tables: table QR, running bill, GST bill, reservations', 'Staff logins (manager, cashier, waiter, kitchen)', 'Daily stock count', 'Order for later']::text[]) with ordinality as t(f, n) group by f order by min(n) limit 15) x)
 where key = 'busy' and not ('Staff logins (manager, cashier, waiter, kitchen)' = any(features));
