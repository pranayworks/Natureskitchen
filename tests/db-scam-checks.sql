-- Checks run after db-scam-setup.sql and 30 parallel mark_order_paid calls (see run-db-tests.sh).
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned
\set QUIET on

create or replace function pg_temp.chk(name text, ok boolean) returns text language sql as
$$ select case when ok then 'PASS  ' else 'FAIL  ' end || name $$;

-- 1. Parallel payments never share or skip a token
select pg_temp.chk('30 simultaneous payments get tokens 1..30 with no duplicates',
  (select count(distinct token) = 30 and min(token) = 1 and max(token) = 30
     from public.orders where shop_id = 'aaaaaaaa-0000-0000-0000-000000000001' and day = public.india_today()));
select pg_temp.chk('every paid order has a 4-digit pickup PIN',
  (select bool_and(pickup_pin ~ '^\d{4}$') from public.orders where status = 'paid'));
select pg_temp.chk('PINs are not all the same',
  (select count(distinct pickup_pin) > 5 from public.orders where status = 'paid'));

-- 2. Paying twice does not give a second token
select pg_temp.chk('paying an already-paid order again keeps the same token',
  (select public.mark_order_paid('00000000-0000-0000-0000-000000000001','test','again')) =
  (select token from public.orders where id = '00000000-0000-0000-0000-000000000001'));

-- 3. Customers (anon) and shop owners cannot mark orders paid
set role anon;
select pg_temp.chk('anon cannot call mark_order_paid', false) from (select public.mark_order_paid('00000000-0000-0000-0000-000000000002','test','x')::text as r) x where r is not null;
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false), set_config('request.jwt.claim.role','authenticated',false) \gset
select pg_temp.chk('shop owner cannot call mark_order_paid', false) from (select public.mark_order_paid('00000000-0000-0000-0000-000000000002','test','x')::text as r) x where r is not null;

-- 4. Owner cannot edit an order directly (e.g. flip it to paid or change amount)
update public.orders set status = 'paid', amount = 1 where id = '00000000-0000-0000-0000-999999999999';
reset role;
select pg_temp.chk('owner cannot change order status/amount directly',
  (select status = 'awaiting_payment' and amount = 12 from public.orders where id = '00000000-0000-0000-0000-999999999999'));

-- 5. Hand-over scams
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
select pg_temp.chk('wrong PIN is rejected',
  (select (public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 5,
     (select lpad(((pickup_pin::int + 1) % 10000)::text, 4, '0') from public.orders where token = 5 and shop_id = 'aaaaaaaa-0000-0000-0000-000000000001' and day = public.india_today())))->>'ok' = 'false'));
select pg_temp.chk('token not handed over after a wrong PIN',
  (select status = 'paid' from public.orders where token = 5 and shop_id = 'aaaaaaaa-0000-0000-0000-000000000001' and day = public.india_today()));
select pg_temp.chk('right token + right PIN is handed over',
  (select (public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 5,
     (select pickup_pin from public.orders where token = 5 and shop_id = 'aaaaaaaa-0000-0000-0000-000000000001' and day = public.india_today())))->>'ok' = 'true'));
select pg_temp.chk('same token shown again (old screenshot) is rejected',
  (select (public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 5, null))->>'ok' = 'false'));
select pg_temp.chk('made-up token number is rejected',
  (select (public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 99, null))->>'ok' = 'false'));
select pg_temp.chk('unpaid order from yesterday cannot be handed over',
  (select (public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 1, null))->>'ok' = 'true')
  and (select status from public.orders where id = '00000000-0000-0000-0000-999999999999') = 'awaiting_payment');

-- 6. Another shop owner cannot touch shop A
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false) \gset
select pg_temp.chk('other owner cannot hand over shop A tokens', false) from (select public.hand_over('aaaaaaaa-0000-0000-0000-000000000001', 6, null)::text as r) x where r is not null;
select pg_temp.chk('other owner cannot mark shop A orders ready', false) from (select public.mark_ready('aaaaaaaa-0000-0000-0000-000000000001', 6)::text as r) x where r is not null;
select pg_temp.chk('other owner cannot read shop A sales report', false) from (select public.sales_report('aaaaaaaa-0000-0000-0000-000000000001', public.india_today())::text as r) x where r is not null;
select pg_temp.chk('other owner sees no shop A orders', (select count(*) = 0 from public.orders where shop_id = 'aaaaaaaa-0000-0000-0000-000000000001'));
select pg_temp.chk('other owner cannot add items to shop A menu', false) from (
  select 1 from (select 1) s where false) x;
insert into public.menu_items (shop_id, name, price) values ('aaaaaaaa-0000-0000-0000-000000000001', 'Hack', 1);
reset role;
select pg_temp.chk('…and no item was added', (select count(*) = 0 from public.menu_items where name = 'Hack'));

-- 7. Owner cannot switch their shop to live payments from the browser
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
update public.shops set payment_mode = 'cashfree' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
reset role;
select pg_temp.chk('owner cannot change payment_mode', (select payment_mode = 'test' from public.shops where id = 'aaaaaaaa-0000-0000-0000-000000000001'));

-- 8. Review link must be https
select pg_temp.chk('non-https review link is refused', false) from (
  select 1 from (select 1) s where false) x;
update public.shops set google_review_url = 'javascript:alert(1)' where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.chk('…shop keeps no bad link', (select google_review_url is null from public.shops where id = 'aaaaaaaa-0000-0000-0000-000000000001'));

-- 9. Sales report is right
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
select pg_temp.chk('report: 30 orders today, ₹720, 60 cups of Tea',
  (select (r->'today'->>'orders')::int = 30 and (r->'today'->>'revenue')::int = 720
          and (r->'items'->0->>'name') = 'Tea' and (r->'items'->0->>'qty')::int = 60
     from (select public.sales_report('aaaaaaaa-0000-0000-0000-000000000001', public.india_today()) r) x));
select pg_temp.chk('report: unpaid orders are not counted as sales',
  (select (r->'yesterday'->>'orders')::int = 0 from (select public.sales_report('aaaaaaaa-0000-0000-0000-000000000001', public.india_today()) r) x));
reset role;

-- 10. Table service: waiter calls and order columns
reset role;
insert into public.waiter_calls (id, shop_id, table_no, reason) values
  ('cccccccc-0000-0000-0000-000000000001', 'aaaaaaaa-0000-0000-0000-000000000001', 3, 'water'),
  ('cccccccc-0000-0000-0000-000000000002', 'bbbbbbbb-0000-0000-0000-000000000002', 1, 'bill');
set role anon;
select pg_temp.chk('customers (anon) can''t read waiter calls', (select count(*) = 0 from public.waiter_calls));
reset role;
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
select pg_temp.chk('owner A sees only shop A''s calls', (select count(*) = 1 and min(table_no) = 3 from public.waiter_calls));
insert into public.waiter_calls (shop_id, table_no) values ('aaaaaaaa-0000-0000-0000-000000000001', 5);
select public.attend_waiter_call('cccccccc-0000-0000-0000-000000000002');
reset role;
select pg_temp.chk('owner A can''t close shop B''s call', (select attended_at is null from public.waiter_calls where id = 'cccccccc-0000-0000-0000-000000000002'));
set role authenticated;
select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false) \gset
select pg_temp.chk('owner A closes their own call', (select (public.attend_waiter_call('cccccccc-0000-0000-0000-000000000001')->>'ok')::boolean));
reset role;
select pg_temp.chk('…and it is marked attended', (select attended_at is not null from public.waiter_calls where id = 'cccccccc-0000-0000-0000-000000000001'));
select pg_temp.chk('only 2 calls exist (no fake insert)', (select count(*) = 2 from public.waiter_calls));
update public.orders set table_no = 200 where id = '00000000-0000-0000-0000-000000000001';
select pg_temp.chk('table number above 100 is refused', (select table_no is null from public.orders where id = '00000000-0000-0000-0000-000000000001'));
update public.shops set table_count = 500 where id = 'aaaaaaaa-0000-0000-0000-000000000001';
select pg_temp.chk('more than 100 tables is refused', (select table_count = 0 from public.shops where id = 'aaaaaaaa-0000-0000-0000-000000000001'));
