-- one table customer: order with a table number (and sometimes for later), pay, and sometimes call a waiter
\set amt random(10, 90)
\set tbl random(1, 40)
\set call random(1, 4)
set role service_role;
with o as (
  insert into public.orders (shop_id, items, amount, client_hash, table_no, pickup_at)
  values ('ffffffff-0000-0000-0000-00000000000f', '[{"item_id":"t","name":"Idli","qty":2,"price":20}]', :amt, md5(random()::text), :tbl,
          case when :call = 4 then now() + interval '2 hours' else null end)
  returning id)
select public.mark_order_paid(id, 'test', 'LOAD') from o;
insert into public.waiter_calls (shop_id, table_no, reason) select 'ffffffff-0000-0000-0000-00000000000f', :tbl, 'water' where :call = 1;
