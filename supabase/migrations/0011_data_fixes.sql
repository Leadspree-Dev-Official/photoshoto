-- Data fixes / missing columns (W0-4 pragmatic pass).
-- Safe to re-run.

alter table public.invoices
  add column if not exists sent_at timestamptz,
  add column if not exists pdf_url text,
  add column if not exists billing_address text;

alter table public.clients
  add column if not exists portal_user_id uuid references auth.users(id) on delete set null;

alter table public.photographer_studios
  add column if not exists public_email citext,
  add column if not exists public_phone text;

-- Backfill public contact from owner contact when empty.
update public.photographer_studios
set public_email = coalesce(public_email, email),
    public_phone = coalesce(public_phone, phone)
where public_email is null or public_phone is null;

-- Helpful index for portal lookups.
create index if not exists clients_portal_user_idx on public.clients (portal_user_id);

-- Keep invoice sent_at in sync when mark_invoice_sent sets status/token.
create or replace function public.mark_invoice_sent(
  p_studio uuid,
  p_invoice uuid
)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_token text;
  v_status public.invoice_status;
  v_due date;
  v_total numeric(12,2);
  v_paid numeric(12,2);
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  select public_token, status, due_date, total_amount, amount_paid
  into v_token, v_status, v_due, v_total, v_paid
  from public.invoices
  where id = p_invoice and studio_id = p_studio
  for update;

  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_status in ('void', 'refunded') then
    raise exception 'This invoice cannot be sent';
  end if;

  if v_token is null or v_token = '' then
    v_token := encode(gen_random_bytes(12), 'hex');
  end if;

  perform set_config('app.allow_financial_write', 'on', true);
  update public.invoices
  set public_token = v_token,
      sent_at = coalesce(sent_at, now()),
      status = case
        when v_paid >= v_total - 0.01 and v_total > 0 then 'paid'::public.invoice_status
        when v_paid > 0 then 'partially_paid'::public.invoice_status
        when v_due < current_date then 'overdue'::public.invoice_status
        else 'sent'::public.invoice_status
      end,
      updated_at = now()
  where id = p_invoice and studio_id = p_studio;
  perform set_config('app.allow_financial_write', 'off', true);

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_studio, auth.uid(), 'invoice.sent', 'invoice', p_invoice::text, jsonb_build_object('token', v_token));

  return v_token;
end;
$$;
