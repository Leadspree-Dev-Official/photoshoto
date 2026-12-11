-- Accept a team invitation (frontend-ready).
create or replace function public.accept_invitation(p_token text)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_inv public.team_invitations;
  v_email text;
  v_slug text;
begin
  if auth.uid() is null then
    raise exception 'Sign in to accept this invitation';
  end if;

  select * into v_inv from public.team_invitations where token = p_token for update;
  if not found then raise exception 'Invitation not found'; end if;
  if v_inv.accepted_at is not null then
    select slug into v_slug from public.photographer_studios where id = v_inv.studio_id;
    return v_slug;
  end if;
  if v_inv.expires_at < now() then raise exception 'Invitation has expired'; end if;

  select email::text into v_email from public.profiles where id = auth.uid();
  if v_email is null or lower(v_email) <> lower(v_inv.email::text) then
    raise exception 'This invitation was sent to a different email address';
  end if;

  insert into public.photographer_members (studio_id, user_id, role, status)
  values (v_inv.studio_id, auth.uid(), v_inv.role, 'active')
  on conflict (studio_id, user_id) do update set role = excluded.role, status = 'active';

  update public.team_invitations
  set accepted_at = now()
  where id = v_inv.id;

  select slug into v_slug from public.photographer_studios where id = v_inv.studio_id;

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id)
  values (v_inv.studio_id, auth.uid(), 'team.invite_accepted', 'invitation', v_inv.id::text);

  return v_slug;
end;
$$;

revoke all on function public.accept_invitation(text) from public;
grant execute on function public.accept_invitation(text) to authenticated;
