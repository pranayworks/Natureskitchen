\set ON_ERROR_STOP 0
insert into auth.users values ('11111111-1111-1111-1111-111111111111','a@x'),('22222222-2222-2222-2222-222222222222','b@x');
-- owner A creates a shop as an authenticated user, trying to sneak in live payments
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false), set_config('request.jwt.claim.role','authenticated',false) \gset
insert into shops (id,name,payment_mode) values ('aaaaaaaa-0000-0000-0000-000000000001','Tea A','phonepe');
select 'A shop mode (want test):', payment_mode from shops;
update shops set payment_mode='phonepe';
select 'A after update (want test):', payment_mode from shops;
insert into menu_items (shop_id,name,price) values ('aaaaaaaa-0000-0000-0000-000000000001','Tea',12);
-- customer path uses service role
reset role; select set_config('request.jwt.claim.sub','',false), set_config('request.jwt.claim.role','service_role',false) \gset
set role service_role;
insert into orders (id,shop_id,items,amount) values
 ('00000000-0000-0000-0000-0000000000a1','aaaaaaaa-0000-0000-0000-000000000001','[{"name":"Tea","qty":2,"price":12}]',24),
 ('00000000-0000-0000-0000-0000000000a2','aaaaaaaa-0000-0000-0000-000000000001','[{"name":"Tea","qty":1,"price":12}]',12),
 ('00000000-0000-0000-0000-0000000000a3','aaaaaaaa-0000-0000-0000-000000000001','[{"name":"Tea","qty":1,"price":12}]',12);
select 'token1', mark_order_paid('00000000-0000-0000-0000-0000000000a1','test','T1');
select 'token2', mark_order_paid('00000000-0000-0000-0000-0000000000a2','test','T2');
select 'repeat a1 (want 1)', mark_order_paid('00000000-0000-0000-0000-0000000000a1','test','T1b');
reset role;
-- anon/authenticated must not be able to mark paid
set role authenticated; select set_config('request.jwt.claim.sub','11111111-1111-1111-1111-111111111111',false), set_config('request.jwt.claim.role','authenticated',false) \gset
select 'owner calls mark_order_paid (want error)', mark_order_paid('00000000-0000-0000-0000-0000000000a3','test','x');
select 'owner sees orders:', count(*) from orders;
select 'owner insert order (want error)'; insert into orders (shop_id,items,amount) values ('aaaaaaaa-0000-0000-0000-000000000001','[]',5);
select 'match 1', hand_over('aaaaaaaa-0000-0000-0000-000000000001',1);
select 'match 1 again', hand_over('aaaaaaaa-0000-0000-0000-000000000001',1);
select 'match 9', hand_over('aaaaaaaa-0000-0000-0000-000000000001',9);
-- owner B cannot see or hand over A's orders
select set_config('request.jwt.claim.sub','22222222-2222-2222-2222-222222222222',false) \gset
select 'B sees shops/orders:', (select count(*) from shops), (select count(*) from orders);
select 'B hand over A token 2 (want error)', hand_over('aaaaaaaa-0000-0000-0000-000000000001',2);
select 'B adds item to A shop (want error)'; insert into menu_items (shop_id,name,price) values ('aaaaaaaa-0000-0000-0000-000000000001','Hack',1);
reset role;
select 'final', token, status from orders order by token nulls last;
