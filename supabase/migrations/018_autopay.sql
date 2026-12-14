-- AutoPay for the Paytoken plan fee: the shop owner approves a UPI AutoPay (or eNACH/card) mandate once,
-- Cashfree charges the plan amount every month/year, and each successful charge is recorded here automatically.
alter table public.shops add column if not exists autopay_subscription_id text not null default '' check (char_length(autopay_subscription_id) <= 120);
alter table public.shops add column if not exists autopay_session_id text not null default '' check (char_length(autopay_session_id) <= 400);
alter table public.shops add column if not exists autopay_key text not null default '' check (char_length(autopay_key) <= 64);
-- NONE, LINK_SENT (waiting for the owner to approve), ACTIVE, ON_HOLD, BANK_APPROVAL_PENDING, PAYMENT_FAILED,
-- CANCELLED, CUSTOMER_CANCELLED, CUSTOMER_PAUSED, EXPIRED, LINK_EXPIRED, COMPLETED
alter table public.shops add column if not exists autopay_status text not null default 'NONE' check (char_length(autopay_status) <= 40);
alter table public.shops add column if not exists autopay_amount integer check (autopay_amount is null or (autopay_amount > 0 and autopay_amount <= 10000000));
alter table public.shops add column if not exists autopay_next_date date;
alter table public.shops add column if not exists autopay_note text not null default '' check (char_length(autopay_note) <= 200);
alter table public.shops add column if not exists autopay_updated_at timestamptz;

-- Owners can't fake or change AutoPay state from their dashboard.
create or replace function public.protect_autopay()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.autopay_subscription_id := ''; new.autopay_session_id := ''; new.autopay_key := '';
      new.autopay_status := 'NONE'; new.autopay_amount := null; new.autopay_next_date := null;
      new.autopay_note := ''; new.autopay_updated_at := null;
    else
      new.autopay_subscription_id := old.autopay_subscription_id; new.autopay_session_id := old.autopay_session_id;
      new.autopay_key := old.autopay_key; new.autopay_status := old.autopay_status; new.autopay_amount := old.autopay_amount;
      new.autopay_next_date := old.autopay_next_date; new.autopay_note := old.autopay_note; new.autopay_updated_at := old.autopay_updated_at;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists shops_protect_autopay on public.shops;
create trigger shops_protect_autopay before insert or update on public.shops
  for each row execute function public.protect_autopay();

-- A charge Cashfree reports twice (webhook retries) must only be recorded once.
alter table public.client_payments add column if not exists ref text not null default '' check (char_length(ref) <= 120);
create unique index if not exists client_payments_ref_uniq on public.client_payments (ref) where ref <> '';
