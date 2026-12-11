-- Client completion: archive flag, source, notes and search indexes.

alter table public.clients
  add column if not exists archived_at timestamptz;

alter table public.clients
  add column if not exists source text not null default 'direct';

create index if not exists clients_name_trgm_idx
  on public.clients using gin (name gin_trgm_ops);

create index if not exists clients_archived_idx
  on public.clients (studio_id, archived_at);

create table if not exists public.client_notes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  client_id uuid not null references public.clients(id) on delete cascade,
  body text not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists client_notes_client_idx
  on public.client_notes (client_id, created_at desc);

alter table public.client_notes enable row level security;

drop policy if exists client_notes_member on public.client_notes;
create policy client_notes_member on public.client_notes for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (
    public.is_studio_member(studio_id)
    and exists (
      select 1 from public.clients c
      where c.id = client_id and c.studio_id = studio_id
    )
  );
