-- Credit notes (frontend-ready). Uses app.allow_financial_write to satisfy 0006 guards.

create or replace function public.create_credit_note(
  p_studio uuid,
  p_invoice uuid,
  p_amount numeric,
  p_reason text default null
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_number text;
  v_balance numeric(12,2);
  v_total numeric(12,2);
  v_paid numeric(12,2);
  v_due date;
  v_status public.invoice_status;
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Credit note amount must be greater than zero';
  end if;

  select balance_due, total_amount, amount_paid, due_date, status
  into v_balance, v_total, v_paid, v_due, v_status
  from public.invoices
  where id = p_invoice and studio_id = p_studio
  for update;

  if not found then raise exception 'Invoice not found'; end if;
  if v_status = 'void' then raise exception 'Cannot credit a void invoice'; end if;
  if p_amount - greatest(v_total - v_paid, 0) > 0.01 then
    raise exception 'Credit note exceeds outstanding balance';
  end if;

  v_number := 'CN-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(encode(gen_random_bytes(3), 'hex'), 1, 6));

  insert into public.credit_notes (studio_id, invoice_id, number, amount, reason, issued_at)
  values (p_studio, p_invoice, v_number, p_amount, nullif(trim(p_reason), ''), current_date)
  returning id into v_id;

  -- Adjust invoice totals so balance reflects credited amount.
  perform set_config('app.allow_financial_write', 'on', true);
  update public.invoices
  set total_amount = greatest(0, total_amount - p_amount),
      tax_amount = greatest(0, tax_amount - round(p_amount - (p_amount / 1.18), 2)),
      subtotal = greatest(0, subtotal - round(p_amount / 1.18, 2)),
      balance_due = greatest(0, total_amount - p_amount - amount_paid),
      status = case
        when amount_paid >= greatest(0, total_amount - p_amount) - 0.01 then 'paid'::public.invoice_status
        when amount_paid > 0 then 'partially_paid'::public.invoice_status
        when v_due < current_date then 'overdue'::public.invoice_status
        else 'sent'::public.invoice_status
      end,
      updated_at = now()
  where id = p_invoice and studio_id = p_studio;
  perform set_config('app.allow_financial_write', 'off', true);

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id, metadata)
  values (p_studio, auth.uid(), 'credit_note.created', 'credit_note', v_id::text,
    jsonb_build_object('invoice_id', p_invoice, 'amount', p_amount));

  return v_id;
end;
$$;

revoke all on function public.create_credit_note(uuid, uuid, numeric, text) from public;
grant execute on function public.create_credit_note(uuid, uuid, numeric, text) to authenticated;
