-- one waiting customer refreshing their token page: read own order by id, then count orders ahead
\set n random(1, 26000)
set role service_role;
select id, token, status, ready_at from public.orders where id = (select id from public.orders where token = :n and shop_id = 'ffffffff-0000-0000-0000-00000000000f' limit 1);
select count(*) from public.orders where shop_id = 'ffffffff-0000-0000-0000-00000000000f' and day = public.india_today() and status = 'paid' and ready_at is null and token < :n;
