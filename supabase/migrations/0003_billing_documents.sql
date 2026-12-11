-- Proposals, contracts and the photography billing engine.

-- -------------------------------------------------------------- proposals

create table if not exists public.proposals (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  title text not null,
  client_name text not null,
  client_email citext,
  client_phone text,
  client_address text,
  issue_date date not null default current_date,
  valid_until date,
  summary text,
  sections jsonb not null default '[]'::jsonb,
  items jsonb not null default '[]'::jsonb,
  discount_type text not null default 'flat',
  discount_value numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  subtotal numeric(12, 2) not null default 0,
  tax_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null default 0,
  status public.proposal_status not null default 'draft',
  public_token text unique,
  terms text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists proposals_studio_idx on public.proposals (studio_id, status);
create index if not exists proposals_token_idx on public.proposals (public_token);

drop trigger if exists proposals_updated_at on public.proposals;
create trigger proposals_updated_at
  before update on public.proposals
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------- contracts

create table if not exists public.contracts (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  proposal_id uuid references public.proposals(id) on delete set null,
  title text not null,
  client_name text not null,
  client_email citext,
  body text not null default '',
  status public.contract_status not null default 'draft',
  public_token text unique,
  document_hash text,
  signed_at timestamptz,
  signer_name text,
  signer_email citext,
  signature_data text,
  audit_trail jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists contracts_studio_idx on public.contracts (studio_id, status);
create index if not exists contracts_token_idx on public.contracts (public_token);

drop trigger if exists contracts_updated_at on public.contracts;
create trigger contracts_updated_at
  before update on public.contracts
  for each row execute function public.set_updated_at();

-- --------------------------------------------------------------- invoices

create table if not exists public.invoices (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  client_id uuid references public.clients(id) on delete set null,
  number text not null,
  issue_date date not null default current_date,
  due_date date not null default current_date,
  currency text not null default 'INR',
  items jsonb not null default '[]'::jsonb,
  discount_type text not null default 'flat',
  discount_value numeric(12, 2) not null default 0,
  tax_type text not null default 'GST',
  tax_inclusive boolean not null default false,
  place_of_supply text,
  subtotal numeric(12, 2) not null default 0,
  discount_amount numeric(12, 2) not null default 0,
  tax_amount numeric(12, 2) not null default 0,
  total_amount numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  balance_due numeric(12, 2) not null default 0,
  status public.invoice_status not null default 'draft',
  notes text,
  terms text,
  public_token text unique,
  template_id text not null default 'milestone-modern',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, number)
);

create index if not exists invoices_studio_idx on public.invoices (studio_id, status);
create index if not exists invoices_due_idx on public.invoices (due_date);
create index if not exists invoices_token_idx on public.invoices (public_token);

drop trigger if exists invoices_updated_at on public.invoices;
create trigger invoices_updated_at
  before update on public.invoices
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------- invoice sequence

create table if not exists public.invoice_sequences (
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  fiscal_year text not null,
  next_number integer not null default 1,
  primary key (studio_id, fiscal_year)
);

create or replace function public.next_invoice_number(
  p_studio uuid,
  p_date date default current_date
)
returns text
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_start_year integer;
  v_fy text;
  v_sequence integer;
begin
  v_start_year := case when extract(month from p_date) >= 4
    then extract(year from p_date)::integer
    else extract(year from p_date)::integer - 1
  end;

  v_fy := lpad((mod(v_start_year, 100))::text, 2, '0')
       || lpad((mod(v_start_year + 1, 100))::text, 2, '0');

  insert into public.invoice_sequences (studio_id, fiscal_year, next_number)
  values (p_studio, v_fy, 1)
  on conflict (studio_id, fiscal_year)
  do update set next_number = public.invoice_sequences.next_number + 1
  returning next_number into v_sequence;

  return 'PS-' || v_fy || '-' || lpad(v_sequence::text, 4, '0');
end;
$$;

revoke all on function public.next_invoice_number(uuid, date) from public;
grant execute on function public.next_invoice_number(uuid, date) to authenticated;

-- ------------------------------------------------------------- milestones

create table if not exists public.invoice_milestones (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  name text not null,
  amount numeric(12, 2) not null default 0,
  percentage numeric(5, 2) not null default 0,
  due_date date not null,
  trigger public.milestone_trigger not null default 'contract_signed',
  offset_days integer,
  status public.milestone_status not null default 'pending',
  non_refundable boolean not null default false,
  paid_at date,
  generated_invoice_id text,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists milestones_invoice_idx on public.invoice_milestones (invoice_id, sort_order);
create index if not exists milestones_due_idx on public.invoice_milestones (due_date, status);

drop trigger if exists milestones_updated_at on public.invoice_milestones;
create trigger milestones_updated_at
  before update on public.invoice_milestones
  for each row execute function public.set_updated_at();

-- --------------------------------------------------------------- payments

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  milestone_id uuid references public.invoice_milestones(id) on delete set null,
  amount numeric(12, 2) not null,
  currency text not null default 'INR',
  method public.payment_method not null default 'upi',
  status public.payment_status not null default 'succeeded',
  reference text,
  proof_url text,
  paid_at timestamptz not null default now(),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists payments_invoice_idx on public.payments (invoice_id);
create index if not exists payments_studio_idx on public.payments (studio_id, paid_at desc);

-- ------------------------------------------------------------ credit notes

create table if not exists public.credit_notes (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  invoice_id uuid not null references public.invoices(id) on delete cascade,
  number text not null,
  amount numeric(12, 2) not null,
  reason text,
  issued_at date not null default current_date,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- expenses

create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  category text not null,
  vendor text,
  description text,
  amount numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  date date not null default current_date,
  billable boolean not null default false,
  receipt_url text,
  created_at timestamptz not null default now()
);

create index if not exists expenses_studio_idx on public.expenses (studio_id, date desc);

-- -------------------------------------------------------------------- RLS

alter table public.proposals enable row level security;
alter table public.contracts enable row level security;
alter table public.invoices enable row level security;
alter table public.invoice_sequences enable row level security;
alter table public.invoice_milestones enable row level security;
alter table public.payments enable row level security;
alter table public.credit_notes enable row level security;
alter table public.expenses enable row level security;

drop policy if exists proposals_member on public.proposals;
create policy proposals_member on public.proposals for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists contracts_member on public.contracts;
create policy contracts_member on public.contracts for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists invoices_member on public.invoices;
create policy invoices_member on public.invoices for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists sequences_member on public.invoice_sequences;
create policy sequences_member on public.invoice_sequences for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists milestones_member on public.invoice_milestones;
create policy milestones_member on public.invoice_milestones for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists payments_member on public.payments;
create policy payments_member on public.payments for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists credit_notes_member on public.credit_notes;
create policy credit_notes_member on public.credit_notes for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists expenses_member on public.expenses;
create policy expenses_member on public.expenses for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

-- Keep the paid/outstanding counters in sync whenever a payment is recorded.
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

  update public.invoices
  set amount_paid = v_paid,
      balance_due = greatest(0, v_total - v_paid),
      status = case
        when status in ('void', 'refunded') then status
        when v_paid >= v_total - 0.01 then 'paid'::public.invoice_status
        when v_paid > 0 then 'partially_paid'::public.invoice_status
        when v_due < current_date then 'overdue'::public.invoice_status
        else 'sent'::public.invoice_status
      end
  where id = v_invoice_id;

  if v_milestone_id is not null and v_status = 'succeeded' then
    update public.invoice_milestones
    set status = 'paid',
        paid_at = case when tg_op = 'DELETE' then old.paid_at else new.paid_at end::date
    where id = v_milestone_id;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists payments_sync_invoice on public.payments;
create trigger payments_sync_invoice
  after insert or update or delete on public.payments
  for each row execute function public.sync_invoice_totals();
