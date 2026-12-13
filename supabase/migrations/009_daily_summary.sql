-- Daily WhatsApp summary for shop owners, sent automatically at closing time.
alter table public.shops add column if not exists summary_enabled boolean not null default false;
alter table public.shops add column if not exists summary_phone text not null default ''
  check (summary_phone = '' or summary_phone ~ '^[6-9][0-9]{9}$');
alter table public.shops add column if not exists summary_last_sent date; -- stops double-sending

-- One row per shop that turned the summary on and hasn't been sent today's yet.
-- Only the server can call this.
create or replace function public.daily_summaries(p_day date)
returns table (shop_id uuid, shop_name text, phone text, orders bigint, revenue bigint, cups bigint,
               top_item text, busy_hour int, yesterday_revenue bigint)
language sql stable security definer set search_path = public as $$
  select s.id, s.name, s.summary_phone,
    (select count(*) from orders o where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over')),
    (select coalesce(sum(amount), 0) from orders o where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over')),
    (select coalesce(sum((i->>'qty')::int), 0) from orders o, jsonb_array_elements(o.items) i
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over')),
    (select i->>'name' from orders o, jsonb_array_elements(o.items) i
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over')
      group by 1 order by sum((i->>'qty')::int) desc, 1 limit 1),
    (select extract(hour from paid_at at time zone 'Asia/Kolkata')::int from orders o
      where o.shop_id = s.id and o.day = p_day and o.status in ('paid', 'handed_over')
      group by 1 order by count(*) desc, 1 limit 1),
    (select coalesce(sum(amount), 0) from orders o where o.shop_id = s.id and o.day = p_day - 1 and o.status in ('paid', 'handed_over'))
  from shops s
  where s.summary_enabled and s.summary_phone <> '' and (s.summary_last_sent is null or s.summary_last_sent < p_day);
$$;
revoke all on function public.daily_summaries(date) from public, anon, authenticated;
grant execute on function public.daily_summaries(date) to service_role;
