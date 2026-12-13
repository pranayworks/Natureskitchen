-- one customer: place an order (as the server does) and pay
\set amt random(10, 90)
set role service_role;
with o as (
  insert into public.orders (shop_id, items, amount, client_hash)
  values ('ffffffff-0000-0000-0000-00000000000f', '[{"item_id":"t","name":"Tea","qty":1,"price":12}]', :amt, md5(random()::text))
  returning id)
select public.mark_order_paid(id, 'test', 'LOAD') from o;
