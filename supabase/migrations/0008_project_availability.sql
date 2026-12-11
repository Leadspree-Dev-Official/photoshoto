-- Project/event completion: archive flag and project-linked availability holds.

alter table public.projects
  add column if not exists archived_at timestamptz;

create index if not exists projects_archived_idx
  on public.projects (studio_id, archived_at);

alter table public.availability_holds
  add column if not exists project_id uuid references public.projects(id) on delete cascade;

create index if not exists holds_project_idx
  on public.availability_holds (project_id);

-- One live hold per project per date, while still allowing inquiry holds.
create unique index if not exists holds_one_per_project_date
  on public.availability_holds (project_id, date)
  where project_id is not null;
