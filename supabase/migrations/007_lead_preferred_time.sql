-- Optional "preferred day & time" for the demo, chosen by the shop owner on the website.
alter table public.leads add column if not exists preferred_at timestamptz;
