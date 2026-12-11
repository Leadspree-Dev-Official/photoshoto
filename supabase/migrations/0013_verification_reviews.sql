-- Studio verification submission + public review submission (frontend-ready, safe RPCs).

-- Allow trusted RPCs to set verification to pending without a service key.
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

  if coalesce(current_setting('app.allow_studio_verification', true), 'off') = 'on' then
    -- Only the verification status may change through submit_studio_verification().
    if tg_op = 'UPDATE' then
      new.status := old.status;
      new.plan_code := old.plan_code;
      new.featured_until := old.featured_until;
      new.verified_at := old.verified_at;
      new.rating_avg := old.rating_avg;
      new.rating_count := old.rating_count;
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.status := 'pending_review';
    new.verification := 'pending';
    new.plan_code := 'free';
    new.featured_until := null;
    new.verified_at := null;
    new.rating_avg := 0;
    new.rating_count := 0;
  else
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

create or replace function public.submit_studio_verification(
  p_studio uuid,
  p_documents jsonb default '[]'::jsonb
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  perform set_config('app.allow_studio_verification', 'on', true);
  update public.photographer_studios
  set verification = 'pending',
      settings = coalesce(settings, '{}'::jsonb) || jsonb_build_object(
        'verification_documents', p_documents,
        'verification_submitted_at', now()
      ),
      updated_at = now()
  where id = p_studio;
  perform set_config('app.allow_studio_verification', 'off', true);

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_studio, auth.uid(), 'studio.verification_submitted', 'studio', p_studio::text,
    jsonb_build_object('documents', p_documents));
end;
$$;

revoke all on function public.submit_studio_verification(uuid, jsonb) from public;
grant execute on function public.submit_studio_verification(uuid, jsonb) to authenticated;

-- Reviews: a per-project token lets the couple submit a review without auth.
alter table public.projects
  add column if not exists review_token text unique,
  add column if not exists review_requested_at timestamptz;

create or replace function public.request_review(p_studio uuid, p_project uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_token text;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  select review_token into v_token
  from public.projects
  where id = p_project and studio_id = p_studio;

  if not found then raise exception 'Project not found'; end if;

  if v_token is null or v_token = '' then
    v_token := encode(gen_random_bytes(16), 'hex');
  end if;

  update public.projects
  set review_token = v_token,
      review_requested_at = now(),
      updated_at = now()
  where id = p_project and studio_id = p_studio;

  return v_token;
end;
$$;

create or replace function public.submit_review(
  p_token text,
  p_rating integer,
  p_title text default null,
  p_body text default null,
  p_client_name text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_project public.projects;
  v_id uuid;
begin
  if p_rating is null or p_rating < 1 or p_rating > 5 then
    raise exception 'Rating must be between 1 and 5';
  end if;

  select * into v_project from public.projects where review_token = p_token;
  if not found then raise exception 'Review link is invalid or expired'; end if;

  insert into public.reviews (
    studio_id, project_id, client_id, client_name, rating, title, body, event, status, verified
  )
  values (
    v_project.studio_id,
    v_project.id,
    v_project.client_id,
    coalesce(nullif(trim(p_client_name), ''), (
      select name from public.clients where id = v_project.client_id
    ), 'Client'),
    p_rating,
    nullif(trim(p_title), ''),
    nullif(trim(p_body), ''),
    v_project.title,
    'pending',
    true
  )
  returning id into v_id;

  insert into public.audit_logs (studio_id, action, entity_type, entity_id, metadata)
  values (v_project.studio_id, 'review.submitted', 'review', v_id::text,
    jsonb_build_object('project_id', v_project.id, 'rating', p_rating));

  return v_id;
end;
$$;

revoke all on function public.request_review(uuid, uuid) from public;
revoke all on function public.submit_review(text, integer, text, text, text) from public;
grant execute on function public.request_review(uuid, uuid) to authenticated;
grant execute on function public.submit_review(text, integer, text, text, text) to anon, authenticated;
