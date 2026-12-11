-- Gallery share token + password/proofing helpers (frontend-ready).

alter table public.client_galleries
  add column if not exists share_token text unique;

create or replace function public.ensure_gallery_share_token(p_studio uuid, p_gallery uuid)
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
  select share_token into v_token from public.client_galleries
    where id = p_gallery and studio_id = p_studio;
  if not found then raise exception 'Gallery not found'; end if;
  if v_token is null or v_token = '' then
    v_token := encode(gen_random_bytes(16), 'hex');
    update public.client_galleries set share_token = v_token, updated_at = now()
      where id = p_gallery and studio_id = p_studio;
  end if;
  return v_token;
end;
$$;

create or replace function public.set_gallery_password(p_studio uuid, p_gallery uuid, p_password text)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  update public.client_galleries
  set password_hash = case
        when p_password is null or btrim(p_password) = '' then null
        else extensions.crypt(p_password, extensions.gen_salt('bf'))
      end,
      updated_at = now()
  where id = p_gallery and studio_id = p_studio;
end;
$$;

create or replace function public.verify_gallery_access(p_token text, p_password text default null)
returns table (
  id uuid,
  studio_id uuid,
  title text,
  client_name text,
  status public.gallery_status,
  expires_at timestamptz,
  download_enabled boolean,
  watermark_enabled boolean
)
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_gallery public.client_galleries;
begin
  select * into v_gallery from public.client_galleries
    where share_token = p_token or id::text = p_token
    limit 1;
  if not found then return; end if;
  if v_gallery.status not in ('delivered', 'draft') then return; end if;
  if v_gallery.expires_at is not null and v_gallery.expires_at < now() then return; end if;
  if v_gallery.password_hash is not null then
    if p_password is null or extensions.crypt(p_password, v_gallery.password_hash) <> v_gallery.password_hash then
      -- Return a row with id null marker via exception-like convention? Instead return no rows; caller handles.
      -- To signal "password required", we raise a specific message.
      raise exception 'PASSWORD_REQUIRED';
    end if;
  end if;
  return query select v_gallery.id, v_gallery.studio_id, v_gallery.title, v_gallery.client_name,
    v_gallery.status, v_gallery.expires_at, v_gallery.download_enabled, v_gallery.watermark_enabled;
end;
$$;

create or replace function public.submit_gallery_selection(
  p_token text,
  p_asset_id uuid,
  p_status text default 'favorite',
  p_comment text default null,
  p_client_email text default null
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_gallery public.client_galleries;
begin
  select * into v_gallery from public.client_galleries
    where share_token = p_token or id::text = p_token
    limit 1;
  if not found then raise exception 'Gallery not found'; end if;
  if v_gallery.status <> 'delivered' then raise exception 'Gallery is not available'; end if;
  if v_gallery.expires_at is not null and v_gallery.expires_at < now() then raise exception 'Gallery has expired'; end if;

  insert into public.gallery_selections (studio_id, gallery_id, asset_id, client_email, status, comment)
  values (v_gallery.studio_id, v_gallery.id, p_asset_id, nullif(trim(p_client_email), ''), coalesce(nullif(trim(p_status),''), 'favorite'), nullif(trim(p_comment), ''))
  on conflict do nothing;
end;
$$;

-- Allow anon to read delivered gallery assets through a token-guarded RPC path is tricky with RLS.
-- Frontend uses admin client for public gallery reads when service key is configured; otherwise demo.

revoke all on function public.ensure_gallery_share_token(uuid, uuid) from public;
revoke all on function public.set_gallery_password(uuid, uuid, text) from public;
revoke all on function public.verify_gallery_access(text, text) from public;
revoke all on function public.submit_gallery_selection(text, uuid, text, text, text) from public;
grant execute on function public.ensure_gallery_share_token(uuid, uuid) to authenticated;
grant execute on function public.set_gallery_password(uuid, uuid, text) to authenticated;
grant execute on function public.verify_gallery_access(text, text) to anon, authenticated;
grant execute on function public.submit_gallery_selection(text, uuid, text, text, text) to anon, authenticated;
