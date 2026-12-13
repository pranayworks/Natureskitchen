-- Scam and abuse tests for the database rules.
-- Run against a local Postgres loaded with tests/supabase-stubs.sql, supabase/schema.sql
-- and supabase/migrations/*.sql. Each check prints PASS or FAIL.
\set ON_ERROR_STOP 0
\pset tuples_only on
\pset format unaligned

create or replace function pg_temp.check(name text, ok boolean) returns text language sql as
$$ select case when ok then 'PASS  ' else 'FAIL  ' end || name $$;

insert into auth.users values ('11111111-1111-1111-1111-111111111111','owner@x'),('22222222-2222-2222-2222-222222222222','other@x');
insert into public.shops (id, owner_id, name) values
  ('aaaaaaaa-0000-0000-0000-000000000001','11111111-1111-1111-1111-111111111111','Tea A'),
  ('bbbbbbbb-0000-0000-0000-000000000002','22222222-2222-2222-2222-222222222222','Tea B');

-- 30 unpaid orders today for shop A, one from yesterday
insert into public.orders (id, shop_id, items, amount)
select ('00000000-0000-0000-0000-' || lpad(g::text, 12, '0'))::uuid, 'aaaaaaaa-0000-0000-0000-000000000001',
       '[{"item_id":"t","name":"Tea","qty":2,"price":12}]', 24
  from generate_series(1, 30) g;
insert into public.orders (id, shop_id, day, items, amount) values
  ('00000000-0000-0000-0000-999999999999','aaaaaaaa-0000-0000-0000-000000000001', public.india_today() - 1,
   '[{"item_id":"t","name":"Tea","qty":1,"price":12}]', 12);
