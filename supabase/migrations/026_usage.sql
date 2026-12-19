-- Usage meter for the Paytoken team console: database size, photo storage, orders. Safe to run again.
create or replace function public.system_usage()
returns json language plpgsql stable security definer set search_path = public as $$
declare files bigint := 0; photos bigint := 0;
begin
  begin
    select coalesce(sum((metadata->>'size')::bigint), 0), count(*) filter (where bucket_id = 'menu-photos')
      into files, photos from storage.objects;
  exception when others then files := 0; photos := 0;
  end;
  return json_build_object(
    'db_bytes', pg_database_size(current_database()),
    'files_bytes', files,
    'photos', photos,
    'orders', (select greatest(reltuples, 0)::bigint from pg_class where oid = 'public.orders'::regclass),
    'orders_30d', (select count(*) from public.orders where created_at > now() - interval '30 days'),
    'shops', (select count(*) from public.shops));
end $$;
revoke all on function public.system_usage() from public, anon, authenticated;
grant execute on function public.system_usage() to service_role;
