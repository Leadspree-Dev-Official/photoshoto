-- Portfolio, public websites, domains, client galleries and reviews.

-- ------------------------------------------------------------- portfolio

create table if not exists public.portfolio_collections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  title text not null,
  slug citext not null,
  description text,
  cover_url text,
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, slug)
);

create index if not exists collections_studio_idx on public.portfolio_collections (studio_id, sort_order);

drop trigger if exists collections_updated_at on public.portfolio_collections;
create trigger collections_updated_at
  before update on public.portfolio_collections
  for each row execute function public.set_updated_at();

create table if not exists public.portfolio_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  collection_id uuid references public.portfolio_collections(id) on delete set null,
  storage_path text,
  url text not null,
  thumb_url text,
  alt_text text,
  caption text,
  width integer,
  height integer,
  sort_order integer not null default 0,
  is_public boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists assets_studio_idx on public.portfolio_assets (studio_id, sort_order);
create index if not exists assets_collection_idx on public.portfolio_assets (collection_id);

-- ------------------------------------------------------------ websites

create table if not exists public.website_configs (
  studio_id uuid primary key references public.photographer_studios(id) on delete cascade,
  template_id text not null default 'editorial-wedding',
  config jsonb not null default '{}'::jsonb,
  draft_config jsonb not null default '{}'::jsonb,
  seo jsonb not null default '{}'::jsonb,
  status public.site_status not null default 'draft',
  updated_at timestamptz not null default now()
);

drop trigger if exists website_configs_updated_at on public.website_configs;
create trigger website_configs_updated_at
  before update on public.website_configs
  for each row execute function public.set_updated_at();

create table if not exists public.website_publications (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  version integer not null,
  snapshot jsonb not null,
  published_at timestamptz not null default now(),
  published_by uuid references public.profiles(id) on delete set null,
  is_current boolean not null default true,
  unique (studio_id, version)
);

create unique index if not exists one_current_publication
  on public.website_publications (studio_id)
  where is_current = true;

create index if not exists publications_studio_idx on public.website_publications (studio_id, published_at desc);

-- ---------------------------------------------------------------- domains

create table if not exists public.domains (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  hostname citext not null unique,
  kind text not null default 'custom',
  status public.domain_status not null default 'pending',
  verification_token text,
  dns_records jsonb not null default '[]'::jsonb,
  ssl_status text not null default 'pending',
  verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists domains_studio_idx on public.domains (studio_id);

drop trigger if exists domains_updated_at on public.domains;
create trigger domains_updated_at
  before update on public.domains
  for each row execute function public.set_updated_at();

-- --------------------------------------------------------- client galleries

create table if not exists public.client_galleries (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  slug citext,
  client_name text,
  password_hash text,
  status public.gallery_status not null default 'draft',
  expires_at timestamptz,
  download_enabled boolean not null default true,
  watermark_enabled boolean not null default true,
  cover_url text,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists galleries_studio_idx on public.client_galleries (studio_id, status);

drop trigger if exists galleries_updated_at on public.client_galleries;
create trigger galleries_updated_at
  before update on public.client_galleries
  for each row execute function public.set_updated_at();

create table if not exists public.gallery_assets (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  gallery_id uuid not null references public.client_galleries(id) on delete cascade,
  storage_path text,
  url text not null,
  thumb_url text,
  filename text,
  width integer,
  height integer,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists gallery_assets_idx on public.gallery_assets (gallery_id, sort_order);

create table if not exists public.gallery_selections (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  gallery_id uuid not null references public.client_galleries(id) on delete cascade,
  asset_id uuid not null references public.gallery_assets(id) on delete cascade,
  client_email citext,
  status text not null default 'favorite',
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists selections_gallery_idx on public.gallery_selections (gallery_id);

-- ---------------------------------------------------------------- reviews

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  client_name text not null,
  rating integer not null check (rating between 1 and 5),
  title text,
  body text,
  event text,
  status public.review_status not null default 'pending',
  verified boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists reviews_studio_idx on public.reviews (studio_id, status);
create index if not exists reviews_rating_idx on public.reviews (rating);

-- ------------------------------------------------------------ publish flow

create or replace function public.publish_website(
  p_studio uuid,
  p_snapshot jsonb
)
returns integer
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_version integer;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised to publish this studio';
  end if;

  select coalesce(max(version), 0) + 1 into v_version
  from public.website_publications
  where studio_id = p_studio;

  update public.website_publications
  set is_current = false
  where studio_id = p_studio and is_current = true;

  insert into public.website_publications (studio_id, version, snapshot, published_by, is_current)
  values (p_studio, v_version, p_snapshot, auth.uid(), true);

  update public.website_configs
  set status = 'published', config = p_snapshot, updated_at = now()
  where studio_id = p_studio;

  return v_version;
end;
$$;

revoke all on function public.publish_website(uuid, jsonb) from public;
grant execute on function public.publish_website(uuid, jsonb) to authenticated;

-- Refresh the studio's aggregate rating whenever an approved review changes.
create or replace function public.refresh_studio_rating()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_studio uuid;
begin
  v_studio := case when tg_op = 'DELETE' then old.studio_id else new.studio_id end;

  update public.photographer_studios s
  set rating_avg = coalesce((
        select round(avg(r.rating)::numeric, 2)
        from public.reviews r
        where r.studio_id = v_studio and r.status = 'approved'
      ), 0),
      rating_count = (
        select count(*) from public.reviews r
        where r.studio_id = v_studio and r.status = 'approved'
      )
  where s.id = v_studio;

  return coalesce(new, old);
end;
$$;

drop trigger if exists reviews_refresh_rating on public.reviews;
create trigger reviews_refresh_rating
  after insert or update or delete on public.reviews
  for each row execute function public.refresh_studio_rating();

-- -------------------------------------------------------------------- RLS

alter table public.portfolio_collections enable row level security;
alter table public.portfolio_assets enable row level security;
alter table public.website_configs enable row level security;
alter table public.website_publications enable row level security;
alter table public.domains enable row level security;
alter table public.client_galleries enable row level security;
alter table public.gallery_assets enable row level security;
alter table public.gallery_selections enable row level security;
alter table public.reviews enable row level security;

drop policy if exists collections_public_read on public.portfolio_collections;
create policy collections_public_read on public.portfolio_collections for select to anon, authenticated
  using (
    (is_public = true and exists (
      select 1 from public.photographer_studios s
      where s.id = studio_id and s.status = 'active'
    ))
    or public.is_studio_member(studio_id)
  );

drop policy if exists collections_member_write on public.portfolio_collections;
create policy collections_member_write on public.portfolio_collections for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists assets_public_read on public.portfolio_assets;
create policy assets_public_read on public.portfolio_assets for select to anon, authenticated
  using (
    (is_public = true and exists (
      select 1 from public.photographer_studios s
      where s.id = studio_id and s.status = 'active'
    ))
    or public.is_studio_member(studio_id)
  );

drop policy if exists assets_member_write on public.portfolio_assets;
create policy assets_member_write on public.portfolio_assets for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists website_configs_member on public.website_configs;
create policy website_configs_member on public.website_configs for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists publications_public_read on public.website_publications;
create policy publications_public_read on public.website_publications for select to anon, authenticated
  using (
    (is_current = true and exists (
      select 1 from public.photographer_studios s
      where s.id = studio_id and s.status = 'active'
    ))
    or public.is_studio_member(studio_id)
  );

drop policy if exists domains_member on public.domains;
create policy domains_member on public.domains for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists galleries_member on public.client_galleries;
create policy galleries_member on public.client_galleries for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists gallery_assets_member on public.gallery_assets;
create policy gallery_assets_member on public.gallery_assets for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists selections_member on public.gallery_selections;
create policy selections_member on public.gallery_selections for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists reviews_public_read on public.reviews;
create policy reviews_public_read on public.reviews for select to anon, authenticated
  using (status = 'approved' or public.is_studio_member(studio_id));

drop policy if exists reviews_member_manage on public.reviews;
create policy reviews_member_manage on public.reviews for all to authenticated
  using (public.is_studio_member(studio_id) or public.is_platform_admin())
  with check (public.is_studio_member(studio_id) or public.is_platform_admin());

-- ------------------------------------------------------------- storage

insert into storage.buckets (id, name, public)
values
  ('portfolio', 'portfolio', true),
  ('site-assets', 'site-assets', true),
  ('avatars', 'avatars', true),
  ('client-galleries', 'client-galleries', false),
  ('documents', 'documents', false)
on conflict (id) do nothing;

drop policy if exists portfolio_public_read on storage.objects;
create policy portfolio_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'portfolio');

drop policy if exists portfolio_member_write on storage.objects;
create policy portfolio_member_write on storage.objects for all to authenticated
  using (
    bucket_id = 'portfolio'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'portfolio'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists site_assets_public_read on storage.objects;
create policy site_assets_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-assets');

drop policy if exists site_assets_member_write on storage.objects;
create policy site_assets_member_write on storage.objects for all to authenticated
  using (
    bucket_id = 'site-assets'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'site-assets'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists avatars_public_read on storage.objects;
create policy avatars_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'avatars');

drop policy if exists avatars_own_write on storage.objects;
create policy avatars_own_write on storage.objects for all to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists galleries_member_only on storage.objects;
create policy galleries_member_only on storage.objects for all to authenticated
  using (
    bucket_id = 'client-galleries'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'client-galleries'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists documents_member_only on storage.objects;
create policy documents_member_only on storage.objects for all to authenticated
  using (
    bucket_id = 'documents'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  )
  with check (
    bucket_id = 'documents'
    and public.is_studio_member(((storage.foldername(name))[1])::uuid)
  );
