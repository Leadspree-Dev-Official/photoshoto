-- Security hardening.
--
-- Fixes privilege escalation and financial-integrity holes found in the audit:
--   1. users could set profiles.role = 'admin'
--   2. users could self-activate/verify studios and set paid plans
--   3. domains could be self-verified
--   4. websites could bypass publish_website() and set status = 'published'
--   5. invoices/milestones could be marked paid without a payment
--   6. invoice sequences were writable by members
--   7. storage policies cast arbitrary folder names to uuid
--   8. draft invoices could flip to 'sent' when a payment was inserted
--
-- Run after 0005. Safe to re-run (create or replace / drop if exists).

-- ----------------------------------------------------------- helpers

create or replace function public.is_service_role()
returns boolean
language sql
stable
as $$
  select coalesce(
    nullif(current_setting('request.jwt.claims', true), '')::jsonb->>'role',
    ''
  ) = 'service_role';
$$;

create or replace function public.storage_studio_id(object_name text)
returns uuid
language sql
immutable
as $$
  select case
    when (storage.foldername(object_name))[1] ~*
      '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    then ((storage.foldername(object_name))[1])::uuid
  end;
$$;

revoke all on function public.is_service_role() from public;
revoke all on function public.storage_studio_id(text) from public;
grant execute on function public.is_service_role() to authenticated, anon;
grant execute on function public.storage_studio_id(text) to authenticated, anon;

-- -------------------------------------------------------- profiles role

create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  -- Trusted server code may set roles (admin tools, seeds, tests).
  if public.is_service_role() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.role = 'admin' and not public.is_platform_admin() then
      new.role := 'photographer';
    end if;
  elsif tg_op = 'UPDATE' then
    if new.role is distinct from old.role and not public.is_platform_admin() then
      new.role := old.role;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists profiles_protect_role on public.profiles;
create trigger profiles_protect_role
  before insert or update on public.profiles
  for each row execute function public.protect_profile_role();

-- -------------------------------------------------- studio privileged data

create or replace function public.protect_studio_privileged_fields()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if public.is_service_role() or public.is_platform_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    -- New studios always start unverified, pending review, on the free plan.
    new.status := 'pending_review';
    new.verification := 'pending';
    new.plan_code := 'free';
    new.featured_until := null;
    new.verified_at := null;
    new.rating_avg := 0;
    new.rating_count := 0;
  else
    -- Photographers can edit their profile, never their commercial standing.
    new.status := old.status;
    new.verification := old.verification;
    new.plan_code := old.plan_code;
    new.featured_until := old.featured_until;
    new.verified_at := old.verified_at;
    new.rating_avg := old.rating_avg;
    new.rating_count := old.rating_count;
  end if;

  return new;
end;
$$;

drop trigger if exists studios_protect_privileged on public.photographer_studios;
create trigger studios_protect_privileged
  before insert or update on public.photographer_studios
  for each row execute function public.protect_studio_privileged_fields();

-- Studio creation moves behind a definer RPC so direct inserts can be revoked.
create or replace function public.create_studio(
  p_name text,
  p_slug text,
  p_tagline text default null,
  p_bio text default null,
  p_owner_name text default null,
  p_email text default null,
  p_phone text default null,
  p_city text default null,
  p_state text default null,
  p_genres text[] default '{}',
  p_service_areas text[] default '{}',
  p_languages text[] default '{}',
  p_years_experience integer default 0,
  p_team_size integer default 1
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
begin
  if auth.uid() is null then
    raise exception 'Not authenticated';
  end if;
  if coalesce(trim(p_name), '') = '' or coalesce(trim(p_slug), '') = '' then
    raise exception 'Studio name and slug are required';
  end if;

  insert into public.photographer_studios (
    owner_id, slug, name, tagline, bio, owner_name, email, phone,
    city, state, genres, service_areas, languages, years_experience, team_size,
    status, verification, plan_code
  )
  values (
    auth.uid(), lower(p_slug), p_name, p_tagline, p_bio, p_owner_name,
    p_email, p_phone, p_city, p_state, p_genres, p_service_areas, p_languages,
    greatest(0, p_years_experience), greatest(1, p_team_size),
    'pending_review', 'pending', 'free'
  )
  returning id into v_id;

  return v_id;
end;
$$;

revoke all on function public.create_studio(text, text, text, text, text, text, text, text, text, text[], text[], text[], integer, integer) from public;
grant execute on function public.create_studio(text, text, text, text, text, text, text, text, text, text[], text[], text[], integer, integer) to authenticated;

revoke insert on public.photographer_studios from anon, authenticated;

-- ------------------------------------------------------------- domains

create or replace function public.add_domain(
  p_studio uuid,
  p_hostname text
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_host text := lower(trim(p_hostname));
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  if v_host !~ '^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$' then
    raise exception 'Enter a valid domain, for example studio.com';
  end if;

  insert into public.domains (studio_id, hostname, kind, status, ssl_status, verification_token)
  values (p_studio, v_host, 'custom', 'pending', 'pending', encode(gen_random_bytes(16), 'hex'))
  returning id into v_id;

  return v_id;
end;
$$;

create or replace function public.remove_domain(p_domain uuid)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_studio uuid;
begin
  select studio_id into v_studio from public.domains where id = p_domain;
  if v_studio is null then
    raise exception 'Domain not found';
  end if;
  if not public.is_studio_member(v_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  delete from public.domains where id = p_domain;
end;
$$;

revoke all on function public.add_domain(uuid, text) from public;
revoke all on function public.remove_domain(uuid) from public;
grant execute on function public.add_domain(uuid, text) to authenticated;
grant execute on function public.remove_domain(uuid) to authenticated;

revoke insert, update, delete on public.domains from anon, authenticated;

-- ------------------------------------------------------------ website status

create or replace function public.protect_website_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if public.is_service_role() then
    return new;
  end if;

  if coalesce(current_setting('app.allow_site_status_change', true), 'off') = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if new.status = 'published' then
      new.status := 'draft';
    end if;
  elsif new.status is distinct from old.status then
    new.status := old.status;
  end if;

  return new;
end;
$$;

drop trigger if exists website_configs_protect_status on public.website_configs;
create trigger website_configs_protect_status
  before insert or update on public.website_configs
  for each row execute function public.protect_website_status();

-- publish_website() is the only path allowed to flip the status.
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

  perform set_config('app.allow_site_status_change', 'on', true);

  update public.website_configs
  set status = 'published', config = p_snapshot, updated_at = now()
  where studio_id = p_studio;

  perform set_config('app.allow_site_status_change', 'off', true);

  return v_version;
end;
$$;

revoke all on function public.publish_website(uuid, jsonb) from public;
grant execute on function public.publish_website(uuid, jsonb) to authenticated;

-- ------------------------------------------------------- invoice integrity

create or replace function public.protect_invoice_financials()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if public.is_service_role() then
    return new;
  end if;
  if coalesce(current_setting('app.allow_financial_write', true), 'off') = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.amount_paid := 0;
    new.balance_due := new.total_amount;
    new.status := 'draft';
    return new;
  end if;

  new.studio_id := old.studio_id;
  new.number := old.number;
  new.amount_paid := old.amount_paid;
  new.balance_due := old.balance_due;
  new.status := old.status;
  return new;
end;
$$;

drop trigger if exists invoices_protect_financials on public.invoices;
create trigger invoices_protect_financials
  before insert or update on public.invoices
  for each row execute function public.protect_invoice_financials();

create or replace function public.protect_milestone_status()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if public.is_service_role() then
    return new;
  end if;
  if coalesce(current_setting('app.allow_milestone_write', true), 'off') = 'on' then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending';
    new.paid_at := null;
    return new;
  end if;

  new.studio_id := old.studio_id;
  new.invoice_id := old.invoice_id;
  new.status := old.status;
  new.paid_at := old.paid_at;
  return new;
end;
$$;

drop trigger if exists milestones_protect_status on public.invoice_milestones;
create trigger milestones_protect_status
  before insert or update on public.invoice_milestones
  for each row execute function public.protect_milestone_status();

-- Only the payment trigger may change invoice/milestone money state.
create or replace function public.sync_invoice_totals()
returns trigger
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_paid numeric(12, 2);
  v_total numeric(12, 2);
  v_due date;
  v_invoice_id uuid;
  v_milestone_id uuid;
  v_status public.payment_status;
begin
  v_invoice_id := case when tg_op = 'DELETE' then old.invoice_id else new.invoice_id end;
  v_milestone_id := case when tg_op = 'DELETE' then old.milestone_id else new.milestone_id end;
  v_status := case when tg_op = 'DELETE' then old.status else new.status end;

  select coalesce(sum(amount), 0) into v_paid
  from public.payments
  where invoice_id = v_invoice_id
    and status = 'succeeded';

  select total_amount, due_date into v_total, v_due
  from public.invoices
  where id = v_invoice_id;

  perform set_config('app.allow_financial_write', 'on', true);

  update public.invoices
  set amount_paid = v_paid,
      balance_due = greatest(0, v_total - v_paid),
      status = case
        when status in ('void', 'refunded') then status
        when status = 'draft' and v_paid = 0 then 'draft'::public.invoice_status
        when v_total <= 0 then status
        when v_paid >= v_total - 0.01 then 'paid'::public.invoice_status
        when v_paid > 0 then 'partially_paid'::public.invoice_status
        when v_due < current_date then 'overdue'::public.invoice_status
        else 'sent'::public.invoice_status
      end
  where id = v_invoice_id;

  perform set_config('app.allow_financial_write', 'off', true);

  if v_milestone_id is not null then
    perform set_config('app.allow_milestone_write', 'on', true);

    if v_status = 'succeeded' then
      update public.invoice_milestones
      set status = 'paid',
          paid_at = case when tg_op = 'DELETE' then old.paid_at else new.paid_at end::date
      where id = v_milestone_id;
    elsif tg_op = 'DELETE' then
      update public.invoice_milestones
      set status = 'pending', paid_at = null
      where id = v_milestone_id;
    end if;

    perform set_config('app.allow_milestone_write', 'off', true);
  end if;

  return coalesce(new, old);
end;
$$;

revoke insert, update, delete on public.invoice_sequences from anon, authenticated;

-- --------------------------------------------------------- storage policies

drop policy if exists portfolio_member_write on storage.objects;
create policy portfolio_member_write on storage.objects for all to authenticated
  using (
    bucket_id = 'portfolio'
    and public.is_studio_member(public.storage_studio_id(name))
  )
  with check (
    bucket_id = 'portfolio'
    and public.is_studio_member(public.storage_studio_id(name))
  );

drop policy if exists site_assets_member_write on storage.objects;
create policy site_assets_member_write on storage.objects for all to authenticated
  using (
    bucket_id = 'site-assets'
    and public.is_studio_member(public.storage_studio_id(name))
  )
  with check (
    bucket_id = 'site-assets'
    and public.is_studio_member(public.storage_studio_id(name))
  );

drop policy if exists galleries_member_only on storage.objects;
create policy galleries_member_only on storage.objects for all to authenticated
  using (
    bucket_id = 'client-galleries'
    and public.is_studio_member(public.storage_studio_id(name))
  )
  with check (
    bucket_id = 'client-galleries'
    and public.is_studio_member(public.storage_studio_id(name))
  );

drop policy if exists documents_member_only on storage.objects;
create policy documents_member_only on storage.objects for all to authenticated
  using (
    bucket_id = 'documents'
    and public.is_studio_member(public.storage_studio_id(name))
  )
  with check (
    bucket_id = 'documents'
    and public.is_studio_member(public.storage_studio_id(name))
  );
