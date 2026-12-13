-- Speeds up the "N orders ahead of you" count on the token page during rush hour.
create index if not exists orders_waiting_idx on public.orders (shop_id, day, token) where status = 'paid' and ready_at is null;
