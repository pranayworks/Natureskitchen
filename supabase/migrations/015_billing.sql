-- Billing: how often each shop pays (monthly / yearly) and what each payment was for.
alter table public.shops add column if not exists billing_cycle text not null default 'monthly';
alter table public.shops drop constraint if exists shops_billing_cycle_check;
alter table public.shops add constraint shops_billing_cycle_check check (billing_cycle in ('monthly', 'yearly'));

alter table public.client_payments add column if not exists kind text not null default 'plan';
alter table public.client_payments drop constraint if exists client_payments_kind_check;
alter table public.client_payments add constraint client_payments_kind_check check (kind in ('plan', 'setup', 'other'));

-- Owners can't change their own billing cycle.
create or replace function public.protect_billing_cycle()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if tg_op = 'INSERT' then new.billing_cycle := 'monthly'; else new.billing_cycle := old.billing_cycle; end if;
  end if;
  return new;
end $$;
drop trigger if exists shops_protect_billing on public.shops;
create trigger shops_protect_billing before insert or update on public.shops
  for each row execute function public.protect_billing_cycle();
