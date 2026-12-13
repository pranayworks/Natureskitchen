-- Cash orders: the customer orders by QR and chooses "Pay cash at counter".
-- They get a token at once; the counter can prepare it, but can only hand it over after tapping "Cash received".

alter table public.orders drop constraint if exists orders_payment_mode_check;
alter table public.orders add constraint orders_payment_mode_check check (payment_mode in ('test', 'phonepe', 'cashfree', 'cash'));
alter table public.orders add column if not exists cash_received_at timestamptz;
alter table public.shops add column if not exists allow_cash boolean not null default true;
create index if not exists orders_cash_due_idx on public.orders (shop_id, day) where payment_mode = 'cash' and status = 'paid' and cash_received_at is null;

-- Hand over: a cash order can't be handed over until the cash is collected.
create or replace function public.hand_over(p_shop_id uuid, p_token integer, p_pin text default null)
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

-- Counter taps "Cash received" for a cash order.
create or replace function public.mark_cash_received(p_shop_id uuid, p_token integer)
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
  if not found or o.status <> 'paid' or o.payment_mode <> 'cash' then
    return json_build_object('ok', false, 'message', format('Token #%s is not an open cash order.', p_token));
  end if;
  update public.orders set cash_received_at = coalesce(cash_received_at, now()) where id = o.id;
  return json_build_object('ok', true, 'message', format('Cash Rs %s received for token #%s. You can hand it over now.', o.amount, p_token));
end $$;
revoke all on function public.mark_cash_received(uuid, integer) from public, anon;
grant execute on function public.mark_cash_received(uuid, integer) to authenticated;

-- Counter cancels a cash order the customer never paid for (no-show).
create or replace function public.cancel_cash_order(p_shop_id uuid, p_token integer)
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
  if not found or o.status <> 'paid' or o.payment_mode <> 'cash' or o.cash_received_at is not null then
    return json_build_object('ok', false, 'message', format('Token #%s can''t be cancelled here.', p_token));
  end if;
  update public.orders set status = 'cancelled' where id = o.id;
  return json_build_object('ok', true, 'message', format('Token #%s cancelled (cash not paid).', p_token));
end $$;
revoke all on function public.cancel_cash_order(uuid, integer) from public, anon;
grant execute on function public.cancel_cash_order(uuid, integer) to authenticated;

-- Reports count money really received: online payments, or cash once collected.
create or replace function public.sales_report(p_shop_id uuid, p_day date)
returns json
language plpgsql stable security definer set search_path = public as $$
declare
  result json;
begin
  if not exists (select 1 from public.shops where id = p_shop_id and owner_id = auth.uid()) then
    raise exception 'not your shop';
  end if;

  with sold as (
    select * from public.orders
     where shop_id = p_shop_id and status in ('paid', 'handed_over')
       and (payment_mode <> 'cash' or cash_received_at is not null)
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
        'cash', coalesce(sum(amount) filter (where payment_mode = 'cash'), 0),
        'online', coalesce(sum(amount) filter (where payment_mode <> 'cash'), 0)) from sold where day = p_day),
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

create or replace function public.daily_summaries(p_day date)
returns table (shop_id uuid, shop_name text, phone text, orders bigint, revenue bigint, cups bigint,
               top_item text, busy_hour int, yesterday_revenue bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.summary_phone,
    (select count(*) from orders o where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null)),
    (select coalesce(sum(amount), 0) from orders o where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null)),
    (select coalesce(sum((i->>'qty')::int), 0) from orders o, jsonb_array_elements(o.items) i
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null)),
    (select i->>'name' from orders o, jsonb_array_elements(o.items) i
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null)
      group by 1 order by sum((i->>'qty')::int) desc, 1 limit 1),
    (select extract(hour from paid_at at time zone 'Asia/Kolkata')::int from orders o
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null)
      group by 1 order by count(*) desc, 1 limit 1),
    (select coalesce(sum(amount), 0) from orders o where o.shop_id = s.id and o.day = p_day - 1 and o.status in ('paid', 'handed_over') and (o.payment_mode <> 'cash' or o.cash_received_at is not null))
  from shops s
  where s.summary_enabled and s.summary_phone <> '' and (s.summary_last_sent is null or s.summary_last_sent < p_day);
$$;
revoke all on function public.daily_summaries(date) from public, anon, authenticated;
grant execute on function public.daily_summaries(date) to service_role;

create or replace function public.public_stats()
returns table (orders_served bigint, live_shops bigint, orders_today bigint)
language sql stable security definer set search_path = public as $$
  select
    count(*) filter (where o.status in ('paid', 'handed_over')),
    count(distinct o.shop_id) filter (where o.status in ('paid', 'handed_over') and o.paid_at > now() - interval '30 days'),
    count(*) filter (where o.status in ('paid', 'handed_over') and (o.paid_at at time zone 'Asia/Kolkata')::date = (now() at time zone 'Asia/Kolkata')::date)
  from public.orders o
  where o.payment_mode <> 'test' and (o.payment_mode <> 'cash' or o.cash_received_at is not null);
$$;
revoke all on function public.public_stats() from public, anon, authenticated;
grant execute on function public.public_stats() to service_role;
