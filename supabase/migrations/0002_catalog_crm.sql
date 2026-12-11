-- Packages, availability, clients, inquiries, tasks and projects.

-- --------------------------------------------------------------- packages

create table if not exists public.service_packages (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  name text not null,
  slug citext not null,
  genre text not null default 'wedding',
  description text,
  base_price numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  duration_hours numeric(5, 1) not null default 0,
  deliverables jsonb not null default '[]'::jsonb,
  includes_second_shooter boolean not null default false,
  travel_included boolean not null default false,
  addons jsonb not null default '[]'::jsonb,
  status public.package_status not null default 'draft',
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, slug)
);

create index if not exists packages_studio_idx on public.service_packages (studio_id, status);
create index if not exists packages_genre_idx on public.service_packages (genre);

drop trigger if exists packages_updated_at on public.service_packages;
create trigger packages_updated_at
  before update on public.service_packages
  for each row execute function public.set_updated_at();

create table if not exists public.package_addons (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  name text not null,
  description text,
  price numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------- availability

create table if not exists public.availability_days (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  date date not null,
  status public.availability_status not null default 'available',
  project_id uuid,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (studio_id, date)
);

create index if not exists availability_date_idx on public.availability_days (date, status);

drop trigger if exists availability_updated_at on public.availability_days;
create trigger availability_updated_at
  before update on public.availability_days
  for each row execute function public.set_updated_at();

create table if not exists public.availability_holds (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  date date not null,
  inquiry_id uuid,
  expires_at timestamptz not null,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists holds_studio_date_idx on public.availability_holds (studio_id, date);

-- ---------------------------------------------------------------- clients

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  name text not null,
  email citext,
  phone text,
  address text,
  city text,
  country text default 'India',
  company text,
  gstin text,
  notes text,
  tags text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists clients_studio_idx on public.clients (studio_id);
create index if not exists clients_email_idx on public.clients (lower(email));
create index if not exists clients_phone_idx on public.clients (phone);

drop trigger if exists clients_updated_at on public.clients;
create trigger clients_updated_at
  before update on public.clients
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------- inquiries

create table if not exists public.inquiries (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  email citext,
  phone text,
  genre text not null default 'wedding',
  event_date date,
  event_city text,
  venue text,
  budget_min numeric(12, 2),
  budget_max numeric(12, 2),
  message text,
  source public.inquiry_source not null default 'marketplace',
  status public.inquiry_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  response_due_at timestamptz,
  responded_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists inquiries_studio_idx on public.inquiries (studio_id, status);
create index if not exists inquiries_event_date_idx on public.inquiries (event_date);
create index if not exists inquiries_created_idx on public.inquiries (created_at desc);

drop trigger if exists inquiries_updated_at on public.inquiries;
create trigger inquiries_updated_at
  before update on public.inquiries
  for each row execute function public.set_updated_at();

-- ------------------------------------------------------------------ tasks

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid,
  title text not null,
  description text,
  status public.task_status not null default 'todo',
  priority text not null default 'medium',
  due_date date,
  assigned_to uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_studio_idx on public.tasks (studio_id, status);
create index if not exists tasks_due_idx on public.tasks (due_date);

drop trigger if exists tasks_updated_at on public.tasks;
create trigger tasks_updated_at
  before update on public.tasks
  for each row execute function public.set_updated_at();

-- --------------------------------------------------------------- projects

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  package_id uuid references public.service_packages(id) on delete set null,
  title text not null,
  genre text not null default 'wedding',
  event_date date,
  event_end_date date,
  venue text,
  city text,
  status public.project_status not null default 'inquiry',
  total_value numeric(12, 2) not null default 0,
  amount_paid numeric(12, 2) not null default 0,
  currency text not null default 'INR',
  package_name text,
  delivery_due date,
  next_action text,
  shoot_details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_studio_idx on public.projects (studio_id, status);
create index if not exists projects_event_idx on public.projects (event_date);

drop trigger if exists projects_updated_at on public.projects;
create trigger projects_updated_at
  before update on public.projects
  for each row execute function public.set_updated_at();

-- Add the deferred FKs now that projects exists.
alter table public.availability_days
  drop constraint if exists availability_days_project_fk;
alter table public.availability_days
  add constraint availability_days_project_fk
  foreign key (project_id) references public.projects(id) on delete set null;

alter table public.availability_holds
  drop constraint if exists availability_holds_inquiry_fk;
alter table public.availability_holds
  add constraint availability_holds_inquiry_fk
  foreign key (inquiry_id) references public.inquiries(id) on delete cascade;

alter table public.tasks
  drop constraint if exists tasks_project_fk;
alter table public.tasks
  add constraint tasks_project_fk
  foreign key (project_id) references public.projects(id) on delete cascade;

-- ------------------------------------------------------------ shoot briefs

create table if not exists public.shoot_briefs (
  id uuid primary key default gen_random_uuid(),
  studio_id uuid not null references public.photographer_studios(id) on delete cascade,
  project_id uuid not null unique references public.projects(id) on delete cascade,
  questionnaire jsonb not null default '{}'::jsonb,
  shot_list jsonb not null default '[]'::jsonb,
  moodboard jsonb not null default '[]'::jsonb,
  gear_checklist jsonb not null default '[]'::jsonb,
  crew_notes text,
  permits text,
  call_sheet jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists briefs_updated_at on public.shoot_briefs;
create trigger briefs_updated_at
  before update on public.shoot_briefs
  for each row execute function public.set_updated_at();

-- -------------------------------------------------------------------- RLS

alter table public.service_packages enable row level security;
alter table public.package_addons enable row level security;
alter table public.availability_days enable row level security;
alter table public.availability_holds enable row level security;
alter table public.clients enable row level security;
alter table public.inquiries enable row level security;
alter table public.tasks enable row level security;
alter table public.projects enable row level security;
alter table public.shoot_briefs enable row level security;

drop policy if exists packages_public_read on public.service_packages;
create policy packages_public_read on public.service_packages for select to anon, authenticated
  using (
    (status = 'active' and exists (
      select 1 from public.photographer_studios s
      where s.id = studio_id and s.status = 'active'
    ))
    or public.is_studio_member(studio_id)
  );

drop policy if exists packages_member_write on public.service_packages;
create policy packages_member_write on public.service_packages for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists addons_public_read on public.package_addons;
create policy addons_public_read on public.package_addons for select to anon, authenticated
  using (
    (active = true and exists (
      select 1 from public.photographer_studios s
      where s.id = studio_id and s.status = 'active'
    ))
    or public.is_studio_member(studio_id)
  );

drop policy if exists addons_member_write on public.package_addons;
create policy addons_member_write on public.package_addons for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists availability_public_read on public.availability_days;
create policy availability_public_read on public.availability_days for select to anon, authenticated
  using (public.is_studio_member(studio_id));

drop policy if exists availability_member_write on public.availability_days;
create policy availability_member_write on public.availability_days for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists holds_member on public.availability_holds;
create policy holds_member on public.availability_holds for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists clients_member on public.clients;
create policy clients_member on public.clients for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists inquiries_member on public.inquiries;
create policy inquiries_member on public.inquiries for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists tasks_member on public.tasks;
create policy tasks_member on public.tasks for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists projects_member on public.projects;
create policy projects_member on public.projects for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));

drop policy if exists briefs_member on public.shoot_briefs;
create policy briefs_member on public.shoot_briefs for all to authenticated
  using (public.is_studio_member(studio_id))
  with check (public.is_studio_member(studio_id));
