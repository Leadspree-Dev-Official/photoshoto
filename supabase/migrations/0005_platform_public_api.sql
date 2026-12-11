-- Platform monetisation, notifications and the public marketplace API.

-- --------------------------------------------------------- subscriptions

create table if not exists public.subscriptions (
  studio_id uuid primary key references public.photographer_studios(id) on delete cascade,
  plan_code text not null references public.plans(code) default 'free',
  status public.subscription_status not null default 'trialing',
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  provider_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists subscriptions_updated_at on public.subscriptions;
create trigger subscriptions_updated_at
  before update on public.subscriptions
  for each row execute function public.set_updated_at();

create table if not exists public.featured_listings (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  placement text not null default 'marketplace_home',
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  amount numeric(12, 2) not null default 0,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create index if not exists featured_active_idx on public.featured_listings (placement, status, ends_at);

create table if not exists public.platform_invoices (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  number text not null unique,
  type text not null default 'subscription',
  amount numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  status text not null default 'due',
  due_date date,
  paid_at timestamptz,
  reference text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists platform_invoices_studio_idx on public.platform_invoices (studio_id, created_at desc);

create table if not exists public.lead_charges (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  amount numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  status text not null default 'billed',
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- notifications

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  studio_id uuid references public.photographer_studios(id) on delete cascade,
  type text not null default 'system',
  title text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_idx on public.notifications (user_id, read_at, created_at desc);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid references public.photographer_studios(id) on delete cascade,
  actor_id uuid references public.profiles(id) on delete set null,
  action text not null,
  entity_type text,
  entity_id text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists audit_studio_idx on public.audit_logs (studio_id, created_at desc);

-- ------------------------------------------------------------- public API

create or replace function public.search_photographers(
  p_query text default null,
  p_city text default null,
  p_genre text default null,
  p_min_rating numeric default null,
  p_min_price numeric default null,
  p_max_price numeric default null,
  p_available_on date default null,
  p_limit integer default 24,
  p_offset integer default 0
)
returns table (
  id uuid,
  slug text,
  name text,
  tagline text,
  city text,
  country text,
  genres text[],
  service_areas text[],
  languages text[],
  rating numeric,
  review_count integer,
  response_minutes integer,
  instant_book boolean,
  travel_worldwide boolean,
  verification text,
  featured boolean,
  cover_url text,
  starting_price numeric,
  years_experience integer,
  team_size integer
)
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select
    s.id,
    s.slug::text,
    s.name,
    s.tagline,
    s.city,
    s.country,
    s.genres,
    s.service_areas,
    s.languages,
    s.rating_avg as rating,
    s.rating_count as review_count,
    s.response_minutes,
    s.instant_book,
    s.travel_worldwide,
    s.verification::text,
    (s.featured_until is not null and s.featured_until > now()) as featured,
    s.cover_url,
    coalesce(pkg.starting_price, 0) as starting_price,
    s.years_experience,
    s.team_size
  from public.photographer_studios s
  left join lateral (
    select min(p.base_price) as starting_price
    from public.service_packages p
    where p.studio_id = s.id and p.status = 'active'
  ) pkg on true
  where s.status = 'active'
    and (
      p_city is null or p_city = ''
      or lower(s.city) = lower(p_city)
      or exists (
        select 1 from unnest(s.service_areas) area
        where lower(area) = lower(p_city)
      )
    )
    and (p_genre is null or p_genre = '' or p_genre = any(s.genres))
    and (p_min_rating is null or s.rating_avg >= p_min_rating)
    and (p_min_price is null or coalesce(pkg.starting_price, 0) >= p_min_price)
    and (p_max_price is null or coalesce(pkg.starting_price, 0) <= p_max_price)
    and (
      p_available_on is null
      or not exists (
        select 1 from public.availability_days d
        where d.studio_id = s.id
          and d.date = p_available_on
          and d.status in ('booked', 'blocked')
      )
    )
    and (
      p_query is null or p_query = ''
      or s.name ilike '%' || p_query || '%'
      or s.tagline ilike '%' || p_query || '%'
      or s.bio ilike '%' || p_query || '%'
      or to_tsvector('english', coalesce(s.name, '') || ' ' || coalesce(s.tagline, '') || ' ' || coalesce(s.bio, ''))
         @@ plainto_tsquery('english', p_query)
    )
  order by
    (s.featured_until is not null and s.featured_until > now()) desc,
    s.rating_avg desc,
    s.rating_count desc,
    s.created_at asc
  limit greatest(1, least(coalesce(p_limit, 24), 60))
  offset greatest(0, coalesce(p_offset, 0));
$$;

revoke all on function public.search_photographers(text, text, text, numeric, numeric, numeric, date, integer, integer) from public;
grant execute on function public.search_photographers(text, text, text, numeric, numeric, numeric, date, integer, integer) to anon, authenticated;

create or replace function public.get_public_studio(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'studio', to_jsonb(s) - 'owner_id' - 'email' - 'phone' - 'settings' - 'plan_code',
    'packages', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.sort_order, p.created_at)
      from public.service_packages p
      where p.studio_id = s.id and p.status = 'active'
    ), '[]'::jsonb),
    'portfolio', coalesce((
      select jsonb_agg(to_jsonb(a) order by a.sort_order, a.created_at)
      from public.portfolio_assets a
      where a.studio_id = s.id and a.is_public = true
    ), '[]'::jsonb),
    'collections', coalesce((
      select jsonb_agg(to_jsonb(c) order by c.sort_order, c.created_at)
      from public.portfolio_collections c
      where c.studio_id = s.id and c.is_public = true
    ), '[]'::jsonb),
    'reviews', coalesce((
      select jsonb_agg(to_jsonb(r) order by r.created_at desc)
      from (
        select * from public.reviews
        where studio_id = s.id and status = 'approved'
        order by created_at desc
        limit 20
      ) r
    ), '[]'::jsonb)
  )
  from public.photographer_studios s
  where s.slug = p_slug and s.status = 'active';
$$;

revoke all on function public.get_public_studio(text) from public;
grant execute on function public.get_public_studio(text) to anon, authenticated;

create or replace function public.get_public_site(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select jsonb_build_object(
    'studio', jsonb_build_object(
      'id', s.id,
      'slug', s.slug,
      'name', s.name,
      'city', s.city,
      'logo_url', s.logo_url,
      'cover_url', s.cover_url,
      'whatsapp', s.whatsapp,
      'socials', s.socials
    ),
    'site', wp.snapshot,
    'packages', coalesce((
      select jsonb_agg(to_jsonb(p) order by p.sort_order)
      from public.service_packages p
      where p.studio_id = s.id and p.status = 'active'
    ), '[]'::jsonb)
  )
  from public.photographer_studios s
  join public.website_publications wp
    on wp.studio_id = s.id and wp.is_current = true
  where s.slug = p_slug and s.status = 'active';
$$;

revoke all on function public.get_public_site(text) from public;
grant execute on function public.get_public_site(text) to anon, authenticated;

create or replace function public.resolve_domain(p_hostname text)
returns text
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select s.slug::text
  from public.domains d
  join public.photographer_studios s on s.id = d.studio_id
  where lower(d.hostname::text) = lower(p_hostname)
    and d.status = 'active'
    and s.status = 'active'
  limit 1;
$$;

revoke all on function public.resolve_domain(text) from public;
grant execute on function public.resolve_domain(text) to anon, authenticated;

-- ---------------------------------------------------------------- RLS

alter table public.subscriptions enable row level security;
alter table public.featured_listings enable row level security;
alter table public.platform_invoices enable row level security;
alter table public.lead_charges enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_logs enable row level security;

drop policy if exists subscriptions_member_read on public.subscriptions;
create policy subscriptions_member_read on public.subscriptions for select to authenticated
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

drop policy if exists subscriptions_admin_write on public.subscriptions;
create policy subscriptions_admin_write on public.subscriptions for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists featured_public_read on public.featured_listings;
create policy featured_public_read on public.featured_listings for select to anon, authenticated
  using (status = 'active' and ends_at > now());

drop policy if exists featured_admin_write on public.featured_listings;
create policy featured_admin_write on public.featured_listings for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists platform_invoices_member on public.platform_invoices;
create policy platform_invoices_member on public.platform_invoices for select to authenticated
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

drop policy if exists platform_invoices_admin_write on public.platform_invoices;
create policy platform_invoices_admin_write on public.platform_invoices for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists lead_charges_member on public.lead_charges;
create policy lead_charges_member on public.lead_charges for select to authenticated
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

drop policy if exists notifications_own on public.notifications;
create policy notifications_own on public.notifications for all to authenticated
  using (user_id = (select auth.uid()) or public.is_platform_admin())
  with check (user_id = (select auth.uid()) or public.is_platform_admin());

drop policy if exists audit_member_read on public.audit_logs;
create policy audit_member_read on public.audit_logs for select to authenticated
  using (public.is_studio_member(studio_id) or public.is_platform_admin());

drop policy if exists audit_actor_insert on public.audit_logs;
create policy audit_actor_insert on public.audit_logs for insert to authenticated
  with check (actor_id = (select auth.uid()) or public.is_platform_admin());
