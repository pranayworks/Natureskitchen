-- Plan prices (Dec 2026): Chai ₹899, Busy shop ₹1,499, Pro ₹2,999, Founding ₹299 (first 10 shops).
-- Yearly = 10 months (2 months free). Tables and staff logins move to Pro. Safe to run again.
-- Shops already on a plan keep the features they have today.
insert into public.plans (key, name, tagline, monthly_price, yearly_price, features, badge, highlight, show_on_website, sort, unlocks) values
  ('chai', 'Chai', 'For tea stalls and juice shops', 899, 8990,
   array['QR menu in Telugu, Hindi and English', 'Food photos, veg / non-veg filters, spice level', 'UPI and cash-at-counter orders', 'Token numbers and counter (KOT) screen', 'Daily sales report', 'Money straight to your bank'],
   '', false, true, 1, array[]::text[]),
  ('busy', 'Busy shop', 'For tiffin centres, bakeries and fast food', 1499, 14990,
   array['Everything in Chai', 'Item options (less sugar, no onion…)', 'Printed KOT slips (thermal printer, auto-print)', 'Daily WhatsApp summary', 'Busiest-hour and top-item reports', 'Order for later', 'Daily stock count'],
   'Most popular', true, true, 2, array['options', 'print', 'wa_summary', 'insights', 'schedule', 'stock']),
  ('pro', 'Pro', 'For restaurants with tables and staff', 2999, 29990,
   array['Everything in Busy shop', 'Dine-in tables: table QR, running bill, call waiter', 'GST bills on thermal printer', 'Table reservations', 'Staff logins (manager, cashier, waiter, kitchen)'],
   'For restaurants', false, true, 3, array['options', 'print', 'wa_summary', 'insights', 'schedule', 'stock', 'tables', 'staff']),
  ('founding', 'Founding shop', 'Special price for our first 10 shops', 299, 2990,
   array['Everything in Pro', 'Price locked for life', 'First month free'],
   'First 10 shops', false, false, 4, array['options', 'print', 'wa_summary', 'insights', 'schedule', 'stock', 'tables', 'staff'])
on conflict (key) do update set
  name = excluded.name, tagline = excluded.tagline, monthly_price = excluded.monthly_price, yearly_price = excluded.yearly_price,
  features = excluded.features, badge = excluded.badge, highlight = excluded.highlight, show_on_website = excluded.show_on_website,
  sort = excluded.sort, unlocks = excluded.unlocks, active = true;
