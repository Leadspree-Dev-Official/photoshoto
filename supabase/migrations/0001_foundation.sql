-- PhotoShoto foundation: extensions, identity, studios, memberships and plans.
-- Every business table later hangs off photographer_studios.id.

create extension if not exists pgcrypto;
create extension if not exists citext;
create extension if not exists pg_trgm;
create extension if not exists unaccent;

-- ------------------------------------------------------------------ enums

do $$ begin
  create type public.user_role as enum ('client', 'photographer', 'admin');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_role as enum ('owner', 'manager', 'photographer', 'editor', 'assistant', 'accountant');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.member_status as enum ('invited', 'active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.studio_status as enum ('draft', 'pending_review', 'active', 'suspended');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.verification_status as enum ('unverified', 'pending', 'verified', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.package_status as enum ('draft', 'active', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.availability_status as enum ('available', 'held', 'booked', 'blocked');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.inquiry_status as enum ('new', 'contacted', 'consult_scheduled', 'proposal_sent', 'won', 'lost', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.inquiry_source as enum ('marketplace', 'website', 'direct', 'referral');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.project_status as enum ('inquiry', 'consultation', 'proposal', 'booked', 'pre_shoot', 'shoot_day', 'editing', 'delivery', 'completed', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.task_status as enum ('todo', 'in_progress', 'done');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.proposal_status as enum ('draft', 'sent', 'accepted', 'declined', 'expired');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.contract_status as enum ('draft', 'sent', 'signed', 'declined', 'void');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.invoice_status as enum ('draft', 'sent', 'partially_paid', 'paid', 'overdue', 'void', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.milestone_trigger as enum ('contract_signed', 'days_before_event', 'event_day', 'delivery_due', 'fixed_date');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.milestone_status as enum ('pending', 'due', 'paid', 'waived', 'cancelled');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_method as enum ('upi', 'bank_transfer', 'card', 'razorpay', 'cash', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum ('pending', 'succeeded', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.gallery_status as enum ('draft', 'delivered', 'expired', 'archived');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.review_status as enum ('pending', 'approved', 'rejected');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.domain_status as enum ('pending', 'verifying', 'active', 'failed');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.subscription_status as enum ('trialing', 'active', 'past_due', 'cancelled', 'paused');
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.site_status as enum ('draft', 'published', 'unpublished');
exception when duplicate_object then null; end $$;

-- ------------------------------------------------------------- utilities

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- --------------------------------------------------------------- profiles

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role public.user_role not null default 'photographer',
  full_name text,
  email citext,
  phone text,
  avatar_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists profiles_updated_at on public.profiles;
create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into public.profiles (id, full_name, email, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', split_part(coalesce(new.email, ''), '@', 1)),
    new.email,
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ------------------------------------------------------------------ plans

create table if not exists public.plans (
  code text primary key,
  name text not null,
  price_monthly numeric(12, 2) not null default 0,
  price_yearly numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  blurb text,
  portfolio_limit integer not null default 30,
  storage_gb integer not null default 5,
  custom_domain boolean not null default false,
  team_members integer not null default 1,
  featured_credits integer not null default 0,
  features jsonb not null default '[]'::jsonb,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

insert into public.plans (code, name, price_monthly, price_yearly, currency, blurb, portfolio_limit, storage_gb, custom_domain, team_members, featured_credits, features, sort_order)
values
  ('free', 'Directory', 0, 0, 'INR', 'Get discovered with a verified profile and a starter portfolio.', 30, 5, false, 1, 0, '["Marketplace listing","30 portfolio images","Inquiry inbox","Proposals and invoices","Client portal"]'::jsonb, 1),
  ('verified', 'Verified', 999, 9990, 'INR', 'For working photographers who want a trusted, complete presence.', 200, 50, false, 2, 1, '["Verified badge","200 portfolio images","Website builder","Milestone billing","Gallery delivery","Email reminders"]'::jsonb, 2),
  ('pro', 'Pro Studio', 1999, 19990, 'INR', 'Your own domain, unlimited portfolio and the full business toolkit.', -1, 250, true, 5, 3, '["Everything in Verified","Custom domain","Unlimited portfolio","Client galleries","Team members","Priority marketplace placement"]'::jsonb, 3),
  ('studio', 'Studio', 3499, 34990, 'INR', 'For teams, destination studios and high-volume commercial work.', -1, 1000, true, 15, 8, '["Everything in Pro","15 team seats","Crew payouts","Advanced reports","API and webhooks","Dedicated support"]'::jsonb, 4)
on conflict (code) do update set
  name = excluded.name,
  price_monthly = excluded.price_monthly,
  price_yearly = excluded.price_yearly,
  blurb = excluded.blurb,
  portfolio_limit = excluded.portfolio_limit,
  storage_gb = excluded.storage_gb,
  custom_domain = excluded.custom_domain,
  team_members = excluded.team_members,
  featured_credits = excluded.featured_credits,
  features = excluded.features,
  sort_order = excluded.sort_order;

-- ---------------------------------------------------------------- studios

create table if not exists public.photographer_studios (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id) on delete cascade,
  slug citext not null unique,
  name text not null,
  tagline text,
  bio text,
  owner_name text,
  email citext,
  phone text,
  whatsapp text,
  city text,
  state text,
  country text not null default 'India',
  service_areas text[] not null default '{}',
  genres text[] not null default '{}',
  languages text[] not null default '{}',
  years_experience integer not null default 0,
  team_size integer not null default 1,
  currency text not null default 'INR',
  timezone text not null default 'Asia/Kolkata',
  status public.studio_status not null default 'draft',
  verification public.verification_status not null default 'unverified',
  verified_at timestamptz,
  rating_avg numeric(3, 2) not null default 0,
  rating_count integer not null default 0,
  response_minutes integer,
  instant_book boolean not null default false,
  travel_worldwide boolean not null default false,
  featured_until timestamptz,
  plan_code text not null default 'free' references public.plans(code),
  logo_url text,
  cover_url text,
  socials jsonb not null default '{}'::jsonb,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists studios_status_idx on public.photographer_studios (status);
create index if not exists studios_city_idx on public.photographer_studios (lower(city));
create index if not exists studios_genres_idx on public.photographer_studios using gin (genres);
create index if not exists studios_service_areas_idx on public.photographer_studios using gin (service_areas);
create index if not exists studios_name_trgm_idx on public.photographer_studios using gin (name gin_trgm_ops);

drop trigger if exists studios_updated_at on public.photographer_studios;
create trigger studios_updated_at
  before update on public.photographer_studios
  for each row execute function public.set_updated_at();

create table if not exists public.photographer_members (
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.member_role not null default 'photographer',
  status public.member_status not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (studio_id, user_id)
);

create index if not exists members_user_idx on public.photographer_members (user_id);

drop trigger if exists members_updated_at on public.photographer_members;
create trigger members_updated_at
  before update on public.photographer_members
  for each row execute function public.set_updated_at();

create table if not exists public.team_invitations (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  email citext not null,
  role public.member_role not null default 'photographer',
  token text not null unique,
  expires_at timestamptz not null,
  accepted_at timestamptz,
  invited_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists invitations_studio_idx on public.team_invitations (studio_id);

create table if not exists public.platform_admins (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- auth helpers

create or replace function public.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select exists (
    select 1 from public.platform_admins a where a.user_id = (select auth.uid())
  ) or exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

create or replace function public.is_studio_member(target_studio uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select public.is_platform_admin() or exists (
    select 1
    from public.photographer_members m
    where m.studio_id = target_studio
      and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function public.is_studio_owner(target_studio uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select public.is_platform_admin() or exists (
    select 1
    from public.photographer_studios s
    where s.id = target_studio
      and s.owner_id = (select auth.uid())
  );
$$;

create or replace function public.shares_studio(target_user uuid)
returns boolean
language sql
stable
security definer
set search_path = public, pg_catalog
as $$
  select target_user = (select auth.uid()) or exists (
    select 1
    from public.photographer_members mine
    join public.photographer_members theirs on theirs.studio_id = mine.studio_id
    where mine.user_id = (select auth.uid())
      and mine.status = 'active'
      and theirs.user_id = target_user
      and theirs.status = 'active'
  );
$$;

revoke all on function public.is_platform_admin() from public;
revoke all on function public.is_studio_member(uuid) from public;
revoke all on function public.is_studio_owner(uuid) from public;
revoke all on function public.shares_studio(uuid) from public;
grant execute on function public.is_platform_admin() to authenticated;
grant execute on function public.is_studio_member(uuid) to authenticated;
grant execute on function public.is_studio_owner(uuid) to authenticated;
grant execute on function public.shares_studio(uuid) to authenticated;

-- -------------------------------------------------------------------- RLS

alter table public.profiles enable row level security;
alter table public.plans enable row level security;
alter table public.photographer_studios enable row level security;
alter table public.photographer_members enable row level security;
alter table public.team_invitations enable row level security;
alter table public.platform_admins enable row level security;

drop policy if exists profiles_select on public.profiles;
create policy profiles_select on public.profiles for select to authenticated
  using (public.shares_studio(id));

drop policy if exists profiles_insert_self on public.profiles;
create policy profiles_insert_self on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists profiles_update_self on public.profiles;
create policy profiles_update_self on public.profiles for update to authenticated
  using (id = (select auth.uid()) or public.is_platform_admin())
  with check (id = (select auth.uid()) or public.is_platform_admin());

drop policy if exists plans_public_read on public.plans;
create policy plans_public_read on public.plans for select to anon, authenticated
  using (active = true or public.is_platform_admin());

drop policy if exists plans_admin_write on public.plans;
create policy plans_admin_write on public.plans for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

drop policy if exists studios_public_read on public.photographer_studios;
create policy studios_public_read on public.photographer_studios for select to anon, authenticated
  using (status = 'active' or public.is_studio_member(id));

drop policy if exists studios_owner_insert on public.photographer_studios;
create policy studios_owner_insert on public.photographer_studios for insert to authenticated
  with check (owner_id = (select auth.uid()));

drop policy if exists studios_owner_update on public.photographer_studios;
create policy studios_owner_update on public.photographer_studios for update to authenticated
  using (public.is_studio_owner(id))
  with check (public.is_studio_owner(id));

drop policy if exists studios_admin_delete on public.photographer_studios;
create policy studios_admin_delete on public.photographer_studios for delete to authenticated
  using (public.is_platform_admin());

drop policy if exists members_read on public.photographer_members;
create policy members_read on public.photographer_members for select to authenticated
  using (public.is_studio_member(studio_id));

drop policy if exists members_owner_write on public.photographer_members;
create policy members_owner_write on public.photographer_members for all to authenticated
  using (public.is_studio_owner(studio_id))
  with check (public.is_studio_owner(studio_id));

drop policy if exists invitations_owner on public.team_invitations;
create policy invitations_owner on public.team_invitations for all to authenticated
  using (public.is_studio_owner(studio_id))
  with check (public.is_studio_owner(studio_id));

drop policy if exists platform_admins_admin on public.platform_admins;
create policy platform_admins_admin on public.platform_admins for all to authenticated
  using (public.is_platform_admin())
  with check (public.is_platform_admin());

-- The first member of a new studio is its owner. Kept as a trigger so the
-- onboarding flow cannot create a studio without a membership row.
create or replace function public.add_studio_owner_membership()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  insert into public.photographer_members (studio_id, user_id, role, status)
  values (new.id, new.owner_id, 'owner', 'active')
  on conflict (studio_id, user_id) do update set role = 'owner', status = 'active';
  return new;
end;
$$;

drop trigger if exists studios_add_owner on public.photographer_studios;
create trigger studios_add_owner
  after insert on public.photographer_studios
  for each row execute function public.add_studio_owner_membership();
