-- Shop service agreement: each owner accepts it online once per version. Written only by the server.
create table if not exists public.agreement_acceptances (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  user_id uuid not null,
  user_email text not null default '' check (char_length(user_email) <= 200),
  version text not null check (char_length(version) <= 20),
  signer_name text not null check (char_length(signer_name) between 2 and 80),
  plan_summary text not null default '' check (char_length(plan_summary) <= 200),
  user_agent text not null default '' check (char_length(user_agent) <= 300),
  accepted_at timestamptz not null default now(),
  unique (shop_id, version)
);
alter table public.agreement_acceptances enable row level security;
revoke all on public.agreement_acceptances from anon, authenticated;
grant select, insert on public.agreement_acceptances to service_role;
