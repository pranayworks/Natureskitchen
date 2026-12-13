-- Growth features (cart suggestion, Google reviews, feedback, sales report) and scam protection.

-- ---------- Shop settings ----------
alter table public.shops add column if not exists google_review_url text
  check (google_review_url is null or (google_review_url ~ '^https://' and char_length(google_review_url) <= 300));
alter table public.shops add column if not exists upsell_item_id uuid references public.menu_items(id) on delete set null;

-- ---------- Order fields ----------
alter table public.orders add column if not exists pickup_pin text;           -- 4 digits, only on the customer's phone and the KOT
alter table public.orders add column if not exists feedback text check (feedback in ('up', 'down'));
alter table public.orders add column if not exists feedback_note text check (char_length(feedback_note) <= 200);
alter table public.orders add column if not exists client_hash text;          -- hashed IP, only for limiting order floods
create index if not exists orders_client_idx on public.orders (client_hash, created_at) where status = 'awaiting_payment';

-- ---------- Payment: mark paid, give the next token and a pickup PIN (server only) ----------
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
    return o.token;
  end if;
  insert into public.token_counters (shop_id, day, last_token)
  values (o.shop_id, o.day, 1)
  on conflict (shop_id, day) do update set last_token = token_counters.last_token + 1
  returning last_token into t;
  update public.orders
     set status = 'paid', token = t, payment_mode = p_mode, payment_ref = p_ref, paid_at = now(),
         pickup_pin = lpad(((('x' || encode(extensions.gen_random_bytes(4), 'hex'))::bit(32)::bigint) % 10000)::text, 4, '0')
   where id = p_order_id;
  return t;
end $$;
revoke all on function public.mark_order_paid(uuid, text, text) from public, anon, authenticated;
grant execute on function public.mark_order_paid(uuid, text, text) to service_role;

-- ---------- Counter: match token (+ PIN) and hand over ----------
drop function if exists public.hand_over(uuid, integer);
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
    return json_build_object('ok', false, 'message', format('Token #%s has no paid order today. Do not hand over.', p_token));
  end if;
  if o.status = 'handed_over' then
    return json_build_object('ok', false, 'message', format('Token #%s was already handed over at %s. Do not hand over again.',
      p_token, to_char(o.handed_over_at at time zone 'Asia/Kolkata', 'HH12:MI AM')));
  end if;
  if o.status <> 'paid' then
    return json_build_object('ok', false, 'message', format('Token #%s is not paid.', p_token));
  end if;
  if p_pin is not null and o.pickup_pin is not null and p_pin <> o.pickup_pin then
    return json_build_object('ok', false, 'message', format('PIN does not match token #%s. Do not hand over. Ask to see the live token screen.', p_token));
  end if;
  update public.orders set status = 'handed_over', handed_over_at = now() where id = o.id;
  return json_build_object('ok', true, 'message', format('Matched. Token #%s handed over.', p_token), 'items', o.items);
end $$;
revoke all on function public.hand_over(uuid, integer, text) from public, anon;
grant execute on function public.hand_over(uuid, integer, text) to authenticated;

-- ---------- Sales report for one day (shop owner) ----------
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
    'items', coalesce((select json_agg(items) from items), '[]'::json),
    'hours', coalesce((select json_agg(hours) from hours), '[]'::json),
    'feedback', (select row_to_json(fb) from fb),
    'complaints', coalesce((select json_agg(notes) from notes), '[]'::json)
  ) into result;
  return result;
end $$;
revoke all on function public.sales_report(uuid, date) from public, anon;
grant execute on function public.sales_report(uuid, date) to authenticated;
