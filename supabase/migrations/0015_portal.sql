-- Client portal token for a simple no-auth portal view (read via service role / token).
alter table public.clients
  add column if not exists portal_token text unique;

create or replace function public.ensure_client_portal_token(p_studio uuid, p_client uuid)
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

  select portal_token into v_token
  from public.clients
  where id = p_client and studio_id = p_studio;

  if not found then raise exception 'Client not found'; end if;

  if v_token is null or v_token = '' then
    v_token := encode(gen_random_bytes(16), 'hex');
    update public.clients
    set portal_token = v_token, updated_at = now()
    where id = p_client and studio_id = p_studio;
  end if;

  return v_token;
end;
$$;

revoke all on function public.ensure_client_portal_token(uuid, uuid) from public;
grant execute on function public.ensure_client_portal_token(uuid, uuid) to authenticated;
