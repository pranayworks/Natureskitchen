-- Allow the newer plan features (table ordering, order for later) on plans and shops.
-- Without this, ticking them in the team console is refused by the database.
alter table public.plans drop constraint if exists plans_unlocks_check;
alter table public.plans add constraint plans_unlocks_check
  check (unlocks <@ array['options', 'print', 'wa_summary', 'insights', 'tables', 'schedule', 'staff', 'stock']::text[]);
alter table public.shops drop constraint if exists shops_features_check;
alter table public.shops add constraint shops_features_check
  check (features <@ array['options', 'print', 'wa_summary', 'insights', 'tables', 'schedule', 'staff', 'stock']::text[]);
-- Busy shop and Founding shop include them, as on the website.
update public.plans set unlocks = array(select distinct unnest(unlocks || array['tables', 'schedule']::text[]))
 where key in ('busy', 'founding');
update public.shops s set features = array(select distinct unnest(s.features || array['tables', 'schedule']::text[]))
 where s.plan_key in ('busy', 'founding');
