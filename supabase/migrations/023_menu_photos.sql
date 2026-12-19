-- Food photos on the menu. Owners upload through Paytoken (the server checks and saves the picture).
alter table public.menu_items add column if not exists photo_url text
  check (photo_url is null or (photo_url ~ '^https://' and char_length(photo_url) <= 500));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-photos', 'menu-photos', true, 1048576, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
