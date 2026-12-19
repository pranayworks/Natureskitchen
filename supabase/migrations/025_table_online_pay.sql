-- Pay the table bill from the table QR (online, checked with the payment gateway). Safe to run again.
-- A table is marked paid only after the gateway confirms the money and the amount: no screenshots, no "I paid" buttons.

alter table public.table_sessions add column if not exists paid_online boolean not null default false;
alter table public.table_sessions add column if not exists pay_ref text check (pay_ref is null or char_length(pay_ref) <= 80);

create table if not exists public.table_payments (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  session_id uuid not null references public.table_sessions(id) on delete cascade,
  amount integer not null check (amount between 1 and 1000000),
  mode text not null check (mode in ('test', 'cashfree', 'phonepe')),
  status text not null default 'awaiting' check (status in ('awaiting', 'paid', 'failed')),
  access_code text not null default encode(extensions.gen_random_bytes(12), 'hex'),
  payment_ref text check (payment_ref is null or char_length(payment_ref) <= 80),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index if not exists table_payments_session_idx on public.table_payments (session_id, created_at desc);
alter table public.table_payments enable row level security;
revoke all on public.table_payments from anon, authenticated;
grant select on public.table_payments to authenticated;
grant select, insert, update on public.table_payments to service_role;
drop policy if exists table_payments_staff_read on public.table_payments;
create policy table_payments_staff_read on public.table_payments for select to authenticated using (public.is_shop_staff(shop_id));

-- Server only: number and freeze the bill before the customer pays it (same as table_bill, without a staff login).
create or replace function public.table_freeze_bill(p_session uuid)
returns json language plpgsql security definer set search_path = public as $$
declare s public.table_sessions; b json; n integer;
begin
  select * into s from public.table_sessions where id = p_session for update;
  if s.id is null then raise exception 'no such table bill'; end if;
  if s.status not in ('open', 'billed') then return public.table_bill_data(p_session); end if;
  if not exists (select 1 from public.orders where session_id = s.id and status in ('paid', 'handed_over')) then
    raise exception 'no orders on this table yet';
  end if;
  n := s.bill_no;
  if n is null then update public.shops set bill_seq = bill_seq + 1 where id = s.shop_id returning bill_seq into n; end if;
  b := public.table_bill_data(p_session);
  update public.table_sessions set status = 'billed', billed_at = coalesce(billed_at, now()), bill_no = n,
    subtotal = (b->>'taxable')::numeric, cgst = (b->>'cgst')::numeric, sgst = (b->>'sgst')::numeric,
    round_off = (b->>'round_off')::numeric, total = (b->>'total')::int
   where id = p_session;
  return public.table_bill_data(p_session);
end $$;
revoke all on function public.table_freeze_bill(uuid) from public, anon, authenticated;
grant execute on function public.table_freeze_bill(uuid) to service_role;

-- Server only, after the gateway confirmed the money: records the payment and, when the whole bill is
-- covered, marks the table paid (UPI, online). Calling it twice changes nothing.
create or replace function public.table_pay_confirm(p_payment uuid, p_ref text)
returns json language plpgsql security definer set search_path = public as $$
declare p public.table_payments; s public.table_sessions; total integer; paid integer;
begin
  select * into p from public.table_payments where id = p_payment for update;
  if p.id is null then raise exception 'no such payment'; end if;
  select * into s from public.table_sessions where id = p.session_id for update;
  if p.status <> 'paid' then
    update public.table_payments set status = 'paid', paid_at = now(), payment_ref = left(coalesce(p_ref, ''), 80) where id = p.id;
  end if;
  select coalesce(sum(amount), 0) into total from public.orders where session_id = s.id and status in ('paid', 'handed_over');
  select coalesce(sum(amount), 0) into paid from public.table_payments where session_id = s.id and status = 'paid';
  if s.status in ('open', 'billed') and paid >= total and total > 0 then
    perform public.table_freeze_bill(s.id);
    update public.table_sessions set status = 'paid', paid_at = now(), pay_method = 'upi', paid_online = true, pay_ref = left(coalesce(p_ref, ''), 80)
     where id = s.id;
    update public.orders set cash_received_at = now(), settled_by = 'upi'
     where session_id = s.id and status in ('paid', 'handed_over') and cash_received_at is null;
    return json_build_object('ok', true, 'status', 'paid', 'due', 0);
  end if;
  select status into s.status from public.table_sessions where id = s.id;
  return json_build_object('ok', true, 'status', s.status, 'due', greatest(total - paid, 0));
end $$;
revoke all on function public.table_pay_confirm(uuid, text) from public, anon, authenticated;
grant execute on function public.table_pay_confirm(uuid, text) to service_role;

do $$ begin alter publication supabase_realtime add table public.table_payments; exception when duplicate_object or undefined_object then null; end $$;

-- Website plan card: mention paying from the table QR on Pro (only if the plan text hasn't got it yet).
update public.plans set features = array_append(features, 'Guests pay the bill from the table QR (bank-confirmed)')
 where key = 'pro' and not ('Guests pay the bill from the table QR (bank-confirmed)' = any(features)) and coalesce(array_length(features, 1), 0) < 15;
