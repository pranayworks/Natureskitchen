-- one dine-in order: find (or open) the table's running bill, add the order, send it to the kitchen
\set tbl random(1, 40)
\set amt random(40, 400)
set role service_role;
insert into public.table_sessions (shop_id, table_no) values ('ffffffff-0000-0000-0000-00000000000f', :tbl)
  on conflict (shop_id, table_no) where status in ('open', 'billed', 'paid') do nothing;
with s as (select id from public.table_sessions where shop_id = 'ffffffff-0000-0000-0000-00000000000f' and table_no = :tbl and status in ('open', 'billed', 'paid') limit 1),
o as (insert into public.orders (shop_id, items, amount, payment_mode, table_no, session_id, client_hash)
      select 'ffffffff-0000-0000-0000-00000000000f', '[{"item_id":"x","name":"Biryani","qty":1,"price":200}]', :amt, 'table', :tbl, s.id, md5(random()::text) from s returning id)
select public.mark_order_paid(id, 'table', 'TABLE') from o;
