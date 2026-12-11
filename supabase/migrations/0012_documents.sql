-- Proposals/contracts public flows (W1).

alter table public.proposals
  add column if not exists sent_at timestamptz,
  add column if not exists accepted_at timestamptz;

alter table public.contracts
  add column if not exists sent_at timestamptz;

create or replace function public.mark_proposal_sent(p_studio uuid, p_proposal uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_token text;
  v_status public.proposal_status;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  select public_token, status into v_token, v_status
  from public.proposals
  where id = p_proposal and studio_id = p_studio
  for update;

  if not found then raise exception 'Proposal not found'; end if;
  if v_status in ('accepted','declined') then raise exception 'Proposal cannot be sent'; end if;

  if v_token is null or v_token = '' then v_token := encode(gen_random_bytes(12), 'hex'); end if;

  update public.proposals
  set public_token = v_token,
      status = 'sent',
      sent_at = coalesce(sent_at, now()),
      updated_at = now()
  where id = p_proposal and studio_id = p_studio;

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id)
  values (p_studio, auth.uid(), 'proposal.sent', 'proposal', p_proposal::text);

  return v_token;
end;
$$;

create or replace function public.respond_proposal(p_token text, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_studio uuid;
  v_status public.proposal_status;
begin
  select id, studio_id, status into v_id, v_studio, v_status
  from public.proposals
  where public_token = p_token
  for update;

  if not found then raise exception 'Proposal not found'; end if;
  if v_status in ('accepted','declined','expired') then return v_status::text; end if;

  update public.proposals
  set status = case when p_accept then 'accepted'::public.proposal_status else 'declined'::public.proposal_status end,
      accepted_at = case when p_accept then now() else accepted_at end,
      updated_at = now()
  where id = v_id;

  insert into public.audit_logs (studio_id, action, entity_type, entity_id, metadata)
  values (v_studio, case when p_accept then 'proposal.accepted' else 'proposal.declined' end, 'proposal', v_id::text,
    jsonb_build_object('public', true));

  return (select status::text from public.proposals where id = v_id);
end;
$$;

create or replace function public.mark_contract_sent(p_studio uuid, p_contract uuid)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_token text;
  v_status public.contract_status;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  select public_token, status into v_token, v_status
  from public.contracts
  where id = p_contract and studio_id = p_studio
  for update;

  if not found then raise exception 'Contract not found'; end if;
  if v_status in ('signed','void') then raise exception 'Contract cannot be sent'; end if;

  if v_token is null or v_token = '' then v_token := encode(gen_random_bytes(12), 'hex'); end if;

  update public.contracts
  set public_token = v_token,
      status = 'sent',
      sent_at = coalesce(sent_at, now()),
      updated_at = now()
  where id = p_contract and studio_id = p_studio;

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id)
  values (p_studio, auth.uid(), 'contract.sent', 'contract', p_contract::text);

  return v_token;
end;
$$;

create or replace function public.sign_contract(
  p_token text,
  p_signer_name text,
  p_signer_email text,
  p_signature_data text
)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_studio uuid;
  v_status public.contract_status;
  v_hash text;
begin
  select id, studio_id, status into v_id, v_studio, v_status
  from public.contracts
  where public_token = p_token
  for update;

  if not found then raise exception 'Contract not found'; end if;
  if v_status = 'signed' then return 'signed'; end if;
  if v_status = 'void' then raise exception 'Contract is void'; end if;
  if coalesce(trim(p_signer_name), '') = '' then raise exception 'Signer name is required'; end if;

  v_hash := encode(sha256((p_token || '|' || p_signer_name || '|' || coalesce(p_signer_email,'') || '|' || now()::text)::bytea), 'hex');

  update public.contracts
  set status = 'signed',
      signed_at = now(),
      signer_name = p_signer_name,
      signer_email = nullif(p_signer_email, ''),
      signature_data = p_signature_data,
      document_hash = v_hash,
      audit_trail = coalesce(audit_trail, '[]'::jsonb) || jsonb_build_array(jsonb_build_object(
        'at', now(), 'action', 'signed', 'signer', p_signer_name, 'email', p_signer_email
      )),
      updated_at = now()
  where id = v_id;

  insert into public.audit_logs (studio_id, action, entity_type, entity_id, metadata)
  values (v_studio, 'contract.signed', 'contract', v_id::text, jsonb_build_object('public', true, 'hash', v_hash));

  return 'signed';
end;
$$;

revoke all on function public.mark_proposal_sent(uuid, uuid) from public;
revoke all on function public.respond_proposal(text, boolean) from public;
revoke all on function public.mark_contract_sent(uuid, uuid) from public;
revoke all on function public.sign_contract(text, text, text, text) from public;

grant execute on function public.mark_proposal_sent(uuid, uuid) to authenticated;
grant execute on function public.respond_proposal(text, boolean) to anon, authenticated;
grant execute on function public.mark_contract_sent(uuid, uuid) to authenticated;
grant execute on function public.sign_contract(text, text, text, text) to anon, authenticated;
