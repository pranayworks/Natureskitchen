-- Plan features: each plan unlocks some features, and each shop gets the features of its plan.
-- Core features (QR menu, UPI/cash orders, tokens, KOT screen, daily report) are in every plan.
alter table public.plans add column if not exists unlocks text[] not null default '{}';
alter table public.plans drop constraint if exists plans_unlocks_check;
alter table public.plans add constraint plans_unlocks_check check (unlocks <@ array['options', 'print', 'wa_summary', 'insights']::text[]);
-- Starting plans: Chai = core only; Busy shop and Founding shop = everything.
update public.plans set unlocks = array['options', 'print', 'wa_summary', 'insights']
 where key in ('busy', 'founding') and unlocks = '{}';

alter table public.shops add column if not exists plan_key text not null default '' check (char_length(plan_key) <= 40);
-- Existing shops keep every feature until the team puts them on a plan.
alter table public.shops add column if not exists features text[] not null default array['options', 'print', 'wa_summary', 'insights'];
alter table public.shops drop constraint if exists shops_features_check;
alter table public.shops add constraint shops_features_check check (features <@ array['options', 'print', 'wa_summary', 'insights']::text[]);

-- Owners can't give themselves features or change their plan.
create or replace function public.protect_plan_features()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if coalesce(auth.role(), '') = 'authenticated' then
    if tg_op = 'INSERT' then
      new.plan_key := '';
      new.features := array['options', 'print', 'wa_summary', 'insights'];
    else
      new.plan_key := old.plan_key;
      new.features := old.features;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists shops_protect_plan_features on public.shops;
create trigger shops_protect_plan_features before insert or update on public.shops
  for each row execute function public.protect_plan_features();
