-- Store only encrypted Sure API credentials. All reads/writes happen through Edge Functions.
create table if not exists public.sure_connections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  sure_base_url text not null,
  credential_ciphertext text not null,
  credential_iv text not null,
  credential_key_version smallint not null default 1,
  status text not null default 'connected'
    check (status in ('connected', 'error')),
  last_verified_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint sure_connections_user_id_unique unique (user_id)
);

create index if not exists sure_connections_status_idx
  on public.sure_connections(status);

alter table public.sure_connections enable row level security;

-- No client role can read or mutate encrypted credentials. Edge Functions use
-- the service-role key only after validating the caller's Supabase JWT.
revoke all on table public.sure_connections from anon, authenticated;
grant all on table public.sure_connections to service_role;

create or replace function public.set_sure_connections_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists sure_connections_updated_at on public.sure_connections;
create trigger sure_connections_updated_at
before update on public.sure_connections
for each row execute function public.set_sure_connections_updated_at();
