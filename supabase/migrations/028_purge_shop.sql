-- Delete a shop's data when it leaves Paytoken or asks for its data to be erased (privacy law). Safe to run again.
-- Removes orders, menu, tables, bills, reservations, staff logins' access, cash counts and personal details.
-- Keeps only what the law needs Paytoken to keep: its payments to Paytoken (invoices) and the signed shop agreement.
-- Food photos are removed by the server through the storage API (Supabase doesn't allow deleting files from SQL).
create or replace function public.admin_purge_shop(p_shop uuid, p_new_owner uuid)
returns json language plpgsql security definer set search_path = public as $$
declare n_orders int; n_items int; s public.shops;
begin
  select * into s from public.shops where id = p_shop for update;
  if s.id is null then raise exception 'no such shop'; end if;
  if s.autopay_status = 'ACTIVE' then raise exception 'cancel AutoPay first'; end if;
  delete from public.orders where shop_id = p_shop; get diagnostics n_orders = row_count;
  delete from public.menu_items where shop_id = p_shop; get diagnostics n_items = row_count;
  delete from public.token_counters where shop_id = p_shop;
  delete from public.waiter_calls where shop_id = p_shop;
  delete from public.table_sessions where shop_id = p_shop;      -- also removes its table bill payments
  delete from public.table_reservations where shop_id = p_shop;
  delete from public.shop_members where shop_id = p_shop;
  delete from public.cash_tallies where shop_id = p_shop;
  update public.shops set
    owner_id = p_new_owner,                       -- the old owner's login no longer opens it
    name = 'Deleted shop', area = '', slug = null, accepting_orders = false, suspended = true, show_on_website = false,
    owner_phone = '', summary_phone = '', summary_enabled = false, google_review_url = null, upsell_item_id = null,
    bill_name = '', bill_address = '', bill_phone = '', bill_footer = '', admin_note = 'Data deleted on ' || to_char(now() at time zone 'Asia/Kolkata', 'DD Mon YYYY'),
    table_count = 0, cf_vendor_id = null
  where id = p_shop;
  return json_build_object('orders', n_orders, 'items', n_items);
end $$;
revoke all on function public.admin_purge_shop(uuid, uuid) from public, anon, authenticated;
grant execute on function public.admin_purge_shop(uuid, uuid) to service_role;
