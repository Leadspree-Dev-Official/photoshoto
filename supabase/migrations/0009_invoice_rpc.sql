-- Invoice creation RPC + stored GST breakdown.
--
-- Financial fields are protected by 0006; this function is the only member-
-- callable path allowed to create an invoice, and it sets the transaction-local
-- flag that lets the protection trigger accept the computed values.

alter table public.invoices
  add column if not exists is_interstate boolean not null default false;
alter table public.invoices
  add column if not exists cgst numeric(12, 2) not null default 0;
alter table public.invoices
  add column if not exists sgst numeric(12, 2) not null default 0;
alter table public.invoices
  add column if not exists igst numeric(12, 2) not null default 0;

create or replace function public.create_invoice_with_milestones(
  p_studio uuid,
  p_project uuid,
  p_client uuid,
  p_issue_date date,
  p_due_date date,
  p_currency text,
  p_items jsonb,
  p_discount_type text,
  p_discount_value numeric,
  p_tax_type text,
  p_tax_inclusive boolean,
  p_is_interstate boolean,
  p_place_of_supply text,
  p_subtotal numeric,
  p_discount_amount numeric,
  p_tax_amount numeric,
  p_total_amount numeric,
  p_cgst numeric,
  p_sgst numeric,
  p_igst numeric,
  p_notes text,
  p_terms text,
  p_template_id text,
  p_milestones jsonb
)
returns uuid
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_id uuid;
  v_number text;
  v_milestone_total numeric(12, 2);
begin
  if not public.is_studio_member(p_studio) then
    raise exception 'Not authorised for this studio';
  end if;
  if p_total_amount is null or p_total_amount <= 0 then
    raise exception 'The invoice total must be greater than zero';
  end if;

  select coalesce(sum((value->>'amount')::numeric), 0)
  into v_milestone_total
  from jsonb_array_elements(coalesce(p_milestones, '[]'::jsonb));

  if abs(v_milestone_total - p_total_amount) > 0.01 then
    raise exception 'Milestones must add up to the invoice total (got %, expected %)',
      v_milestone_total, p_total_amount;
  end if;

  v_number := public.next_invoice_number(p_studio, coalesce(p_issue_date, current_date));

  perform set_config('app.allow_financial_write', 'on', true);

  insert into public.invoices (
    studio_id, project_id, client_id, number, issue_date, due_date, currency,
    items, discount_type, discount_value, tax_type, tax_inclusive,
    is_interstate, place_of_supply, subtotal, discount_amount, tax_amount,
    cgst, sgst, igst, total_amount, amount_paid, balance_due, status,
    notes, terms, template_id
  )
  values (
    p_studio, p_project, p_client, v_number,
    coalesce(p_issue_date, current_date), coalesce(p_due_date, current_date + 7),
    coalesce(p_currency, 'INR'), coalesce(p_items, '[]'::jsonb),
    coalesce(p_discount_type, 'flat'), coalesce(p_discount_value, 0),
    coalesce(p_tax_type, 'GST'), coalesce(p_tax_inclusive, false),
    coalesce(p_is_interstate, false), p_place_of_supply,
    coalesce(p_subtotal, 0), coalesce(p_discount_amount, 0),
    coalesce(p_tax_amount, 0), coalesce(p_cgst, 0), coalesce(p_sgst, 0),
    coalesce(p_igst, 0), p_total_amount, 0, p_total_amount, 'draft',
    p_notes, p_terms, coalesce(p_template_id, 'milestone-modern')
  )
  returning id into v_id;

  perform set_config('app.allow_financial_write', 'off', true);

  insert into public.invoice_milestones (
    studio_id, invoice_id, name, amount, percentage, due_date, trigger,
    offset_days, status, non_refundable, sort_order
  )
  select
    p_studio,
    v_id,
    coalesce(value->>'name', 'Milestone'),
    (value->>'amount')::numeric,
    coalesce((value->>'percentage')::numeric, 0),
    coalesce((value->>'dueDate')::date, current_date),
    coalesce((value->>'trigger')::public.milestone_trigger, 'fixed_date'),
    nullif(value->>'offsetDays', '')::integer,
    'pending',
    coalesce((value->>'nonRefundable')::boolean, false),
    ordinality::integer - 1
  from jsonb_array_elements(coalesce(p_milestones, '[]'::jsonb)) with ordinality;

  insert into public.audit_logs (studio_id, actor_id, action, entity_type, entity_id, metadata)
  values (
    p_studio, auth.uid(), 'invoice.created', 'invoice', v_id::text,
    jsonb_build_object('number', v_number, 'total', p_total_amount)
  );

  return v_id;
end;
$$;

revoke all on function public.create_invoice_with_milestones(
  uuid, uuid, uuid, date, date, text, jsonb, text, numeric, text, boolean,
  boolean, text, numeric, numeric, numeric, numeric, numeric, numeric,
  numeric, text, text, text, jsonb
) from public;

grant execute on function public.create_invoice_with_milestones(
  uuid, uuid, uuid, date, date, text, jsonb, text, numeric, text, boolean,
  boolean, text, numeric, numeric, numeric, numeric, numeric, numeric,
  numeric, text, text, text, jsonb
) to authenticated;
