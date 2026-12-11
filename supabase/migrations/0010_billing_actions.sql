-- Billing actions: send/void/share invoices and record payments safely.
-- Works with 0006 financial protections (uses allow_financial_write flag).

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

create or replace function public.void_invoice(
  p_studio uuid,
  p_invoice uuid
)
returns void
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_status public.invoice_status;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;

  select status into v_status
  from public.invoices
  where id = p_invoice and studio_id = p_studio
  for update;

  if not found then
    raise exception 'Invoice not found';
  end if;
  if v_status = 'paid' then
    raise exception 'A paid invoice cannot be voided';
  end if;

  perform set_config('app.allow_financial_write', 'on', true);
  update public.invoices
  set status = 'void', updated_at = now()
  where id = p_invoice and studio_id = p_studio;
  perform set_config('app.allow_financial_write', 'off', true);

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id)
  values (p_studio, auth.uid(), 'invoice.voided', 'invoice', p_invoice::text);
end;
$$;

create or replace function public.record_payment(
  p_studio uuid,
  p_invoice uuid,
  p_amount numeric,
  p_method public.payment_method default 'upi',
  p_reference text default null,
  p_notes text default null,
  p_milestone uuid default null,
  p_paid_at timestamptz default now()
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_balance numeric(12,2);
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Payment amount must be greater than zero';
  end if;

  select balance_due into v_balance
  from public.invoices
  where id = p_invoice and studio_id = p_studio
  for update;

  if not found then
    raise exception 'Invoice not found';
  end if;
  if p_amount - v_balance > 0.01 then
    raise exception 'Payment exceeds the outstanding balance';
  end if;

  insert into public.payments (
    studio_id, invoice_id, milestone_id, amount, currency, method, status, reference, notes, paid_at
  )
  select p_studio, p_invoice, p_milestone, p_amount, i.currency, p_method, 'succeeded', p_reference, p_notes, coalesce(p_paid_at, now())
  from public.invoices i
  where i.id = p_invoice and i.studio_id = p_studio
  returning id into v_id;

  -- ensure invoice is marked sent/paid states via trigger; if still draft with payment, promote
  perform set_config('app.allow_financial_write', 'on', true);
  update public.invoices
  set status = case
        when amount_paid >= total_amount - 0.01 and total_amount > 0 then 'paid'::public.invoice_status
        when amount_paid > 0 then 'partially_paid'::public.invoice_status
        else status
      end,
      updated_at = now()
  where id = p_invoice and studio_id = p_studio;
  perform set_config('app.allow_financial_write', 'off', true);

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_studio, auth.uid(), 'payment.recorded', 'payment', v_id::text,
    jsonb_build_object('invoice_id', p_invoice, 'amount', p_amount, 'method', p_method));

  return v_id;
end;
$$;

revoke all on function public.mark_invoice_sent(uuid, uuid) from public;
revoke all on function public.void_invoice(uuid, uuid) from public;
revoke all on function public.record_payment(uuid, uuid, numeric, public.payment_method, text, text, uuid, timestamptz) from public;
grant execute on function public.mark_invoice_sent(uuid, uuid) to authenticated;
grant execute on function public.void_invoice(uuid, uuid) to authenticated;
grant execute on function public.record_payment(uuid, uuid, numeric, public.payment_method, text, text, uuid, timestamptz) to authenticated;
