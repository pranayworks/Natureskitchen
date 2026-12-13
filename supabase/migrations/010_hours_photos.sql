-- Shop hours (QR orders only while open), and owner photos + star rating on testimonials.

-- Empty opens_at/closes_at = open all day. closed_days: 0 = Sunday ... 6 = Saturday.
-- If closes_at is earlier than opens_at, the shop closes after midnight (e.g. 6 pm to 2 am).
alter table public.shops add column if not exists opens_at time;
alter table public.shops add column if not exists closes_at time;
alter table public.shops add column if not exists closed_days smallint[] not null default '{}'
  check (closed_days <@ array[0,1,2,3,4,5,6]::smallint[]);

alter table public.testimonials add column if not exists photo_url text
  check (photo_url is null or photo_url ~ '^https://');
alter table public.testimonials add column if not exists rating smallint not null default 5 check (rating between 1 and 5);

-- Public bucket for website pictures (testimonial photos). Only the server can upload.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-media', 'site-media', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;
