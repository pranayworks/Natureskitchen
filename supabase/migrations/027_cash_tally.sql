-- Daily cash check: at closing, the counter counts the cash drawer without seeing the expected amount ("blind count"),
-- then Paytoken compares it with the cash the app recorded. Shortfalls show at once. Safe to run again.
create table if not exists public.cash_tallies (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  day date not null,
  opening integer not null default 0 check (opening between 0 and 10000000),
  counted integer not null check (counted between 0 and 10000000),
  expected_sales integer not null,
  difference integer not null,
  note text not null default '' check (char_length(note) <= 200),
  by_user uuid,
  by_name text not null default '' check (char_length(by_name) <= 200),
  by_role text not null default '' check (char_length(by_role) <= 20),
  created_at timestamptz not null default now()
);
create index if not exists cash_tallies_shop_day_idx on public.cash_tallies (shop_id, day desc, created_at desc);
alter table public.cash_tallies enable row level security;
revoke all on public.cash_tallies from anon, authenticated;
grant select on public.cash_tallies to authenticated;
grant select, insert on public.cash_tallies to service_role;
drop policy if exists cash_tallies_read on public.cash_tallies;
create policy cash_tallies_read on public.cash_tallies for select to authenticated
  using (public.is_shop_staff(shop_id, array['manager', 'cashier']));

-- Cash the app recorded today: counter cash orders marked "cash received", and table bills settled in cash.
create or replace function public.cash_sales_today(p_shop uuid)
returns integer language sql stable security definer set search_path = public as $$
  select coalesce(sum(amount), 0)::int from public.orders
   where shop_id = p_shop and status <> 'cancelled' and cash_received_at is not null
     and (payment_mode = 'cash' or settled_by = 'cash')
     and cash_received_at >= ((now() at time zone 'Asia/Kolkata')::date)::timestamp at time zone 'Asia/Kolkata'
     and cash_received_at < ((now() at time zone 'Asia/Kolkata')::date + 1)::timestamp at time zone 'Asia/Kolkata';
$$;
revoke all on function public.cash_sales_today(uuid) from public, anon, authenticated;
grant execute on function public.cash_sales_today(uuid) to service_role;

-- Save a count. The expected amount is worked out here, on the server, so nobody can change it.
create or replace function public.cash_tally_save(p_shop uuid, p_opening integer, p_counted integer, p_note text default '')
returns json language plpgsql security definer set search_path = public as $$
declare exp integer; r public.cash_tallies; role text;
begin
  if not public.is_shop_staff(p_shop, array['manager', 'cashier']) then raise exception 'only the owner, manager or cashier can count cash'; end if;
  if p_opening is null or p_counted is null or p_opening < 0 or p_counted < 0 or p_opening > 10000000 or p_counted > 10000000 then
    raise exception 'enter amounts in rupees';
  end if;
  select case when exists (select 1 from public.shops where id = p_shop and owner_id = auth.uid()) then 'owner'
              else (select m.role from public.shop_members m where m.shop_id = p_shop and m.user_id = auth.uid()) end into role;
  exp := public.cash_sales_today(p_shop);
  insert into public.cash_tallies (shop_id, day, opening, counted, expected_sales, difference, note, by_user, by_name, by_role)
  values (p_shop, (now() at time zone 'Asia/Kolkata')::date, p_opening, p_counted, exp, p_counted - (p_opening + exp),
          left(coalesce(p_note, ''), 200), auth.uid(), coalesce((select email from auth.users where id = auth.uid()), ''), coalesce(role, ''))
  returning * into r;
  return row_to_json(r);
end $$;
revoke all on function public.cash_tally_save(uuid, integer, integer, text) from public, anon;
grant execute on function public.cash_tally_save(uuid, integer, integer, text) to authenticated;

-- Website plan cards (only if the text isn't there yet).
update public.plans set features = array_append(features, 'Closing cash check (catches shortfalls)')
 where key = 'chai' and not ('Closing cash check (catches shortfalls)' = any(features)) and coalesce(array_length(features, 1), 0) < 15;
update public.plans set features = array_replace(features, 'Order for later', 'Order for later or "on my way"') where key = 'busy';
