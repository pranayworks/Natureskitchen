-- the KOT screen refreshing: today's paid orders with table and time, and open waiter calls
set role service_role;
select id, token, items, amount, status, table_no, pickup_at from public.orders
 where shop_id = 'ffffffff-0000-0000-0000-00000000000f' and day = public.india_today() and status in ('paid', 'handed_over') order by token;
select id, table_no, reason, created_at from public.waiter_calls
 where shop_id = 'ffffffff-0000-0000-0000-00000000000f' and attended_at is null and created_at > now() - interval '30 minutes' order by created_at;
