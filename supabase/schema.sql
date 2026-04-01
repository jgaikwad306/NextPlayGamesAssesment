-- Planify Kanban Board - Full Database Schema
-- Paste this entire file into Supabase SQL Editor and click Run

-- BEFORE RUNNING: Enable Anonymous Sign-ins in your Supabase dashboard:
-- Authentication > Providers > Anonymous Sign-ins > Enable

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists public.tasks (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text,
  status      text not null default 'todo' check (status in ('todo', 'in_progress', 'in_review', 'done')),
  priority    text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  due_date    date,
  position    integer not null default 0,
  user_id     uuid not null references auth.users(id) on delete cascade,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.team_members (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  color      text not null default '#5E6AD2',
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.task_assignees (
  task_id   uuid not null references public.tasks(id) on delete cascade,
  member_id uuid not null references public.team_members(id) on delete cascade,
  primary key (task_id, member_id)
);

create table if not exists public.labels (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  color      text not null default '#5E6AD2',
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.task_labels (
  task_id  uuid not null references public.tasks(id) on delete cascade,
  label_id uuid not null references public.labels(id) on delete cascade,
  primary key (task_id, label_id)
);

create table if not exists public.comments (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  content    text not null,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_log (
  id         uuid primary key default gen_random_uuid(),
  task_id    uuid not null references public.tasks(id) on delete cascade,
  action     text not null,
  details    jsonb not null default '{}',
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ============================================================
-- INDEXES
-- ============================================================

create index if not exists tasks_user_id_idx        on public.tasks(user_id);
create index if not exists tasks_status_idx         on public.tasks(status);
create index if not exists team_members_user_id_idx on public.team_members(user_id);
create index if not exists labels_user_id_idx       on public.labels(user_id);
create index if not exists comments_task_id_idx     on public.comments(task_id);
create index if not exists activity_log_task_id_idx on public.activity_log(task_id);

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.tasks          enable row level security;
alter table public.team_members   enable row level security;
alter table public.task_assignees enable row level security;
alter table public.labels         enable row level security;
alter table public.task_labels    enable row level security;
alter table public.comments       enable row level security;
alter table public.activity_log   enable row level security;

-- Drop policies first so this script is safe to re-run
drop policy if exists "tasks_select"          on public.tasks;
drop policy if exists "tasks_insert"          on public.tasks;
drop policy if exists "tasks_update"          on public.tasks;
drop policy if exists "tasks_delete"          on public.tasks;

drop policy if exists "team_members_select"   on public.team_members;
drop policy if exists "team_members_insert"   on public.team_members;
drop policy if exists "team_members_update"   on public.team_members;
drop policy if exists "team_members_delete"   on public.team_members;

drop policy if exists "task_assignees_select" on public.task_assignees;
drop policy if exists "task_assignees_insert" on public.task_assignees;
drop policy if exists "task_assignees_delete" on public.task_assignees;

drop policy if exists "labels_select"         on public.labels;
drop policy if exists "labels_insert"         on public.labels;
drop policy if exists "labels_update"         on public.labels;
drop policy if exists "labels_delete"         on public.labels;

drop policy if exists "task_labels_select"    on public.task_labels;
drop policy if exists "task_labels_insert"    on public.task_labels;
drop policy if exists "task_labels_delete"    on public.task_labels;

drop policy if exists "comments_select"       on public.comments;
drop policy if exists "comments_insert"       on public.comments;
drop policy if exists "comments_delete"       on public.comments;

drop policy if exists "activity_log_select"   on public.activity_log;
drop policy if exists "activity_log_insert"   on public.activity_log;

-- Tasks policies
create policy "tasks_select" on public.tasks for select using (auth.uid() = user_id);
create policy "tasks_insert" on public.tasks for insert with check (auth.uid() = user_id);
create policy "tasks_update" on public.tasks for update using (auth.uid() = user_id);
create policy "tasks_delete" on public.tasks for delete using (auth.uid() = user_id);

-- Team members policies
create policy "team_members_select" on public.team_members for select using (auth.uid() = user_id);
create policy "team_members_insert" on public.team_members for insert with check (auth.uid() = user_id);
create policy "team_members_update" on public.team_members for update using (auth.uid() = user_id);
create policy "team_members_delete" on public.team_members for delete using (auth.uid() = user_id);

-- Task assignees policies
create policy "task_assignees_select" on public.task_assignees for select
  using (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

create policy "task_assignees_insert" on public.task_assignees for insert
  with check (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

create policy "task_assignees_delete" on public.task_assignees for delete
  using (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

-- Labels policies
create policy "labels_select" on public.labels for select using (auth.uid() = user_id);
create policy "labels_insert" on public.labels for insert with check (auth.uid() = user_id);
create policy "labels_update" on public.labels for update using (auth.uid() = user_id);
create policy "labels_delete" on public.labels for delete using (auth.uid() = user_id);

-- Task labels policies
create policy "task_labels_select" on public.task_labels for select
  using (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

create policy "task_labels_insert" on public.task_labels for insert
  with check (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

create policy "task_labels_delete" on public.task_labels for delete
  using (exists (select 1 from public.tasks where tasks.id = task_id and tasks.user_id = auth.uid()));

-- Comments policies
create policy "comments_select" on public.comments for select using (auth.uid() = user_id);
create policy "comments_insert" on public.comments for insert with check (auth.uid() = user_id);
create policy "comments_delete" on public.comments for delete using (auth.uid() = user_id);

-- Activity log policies
create policy "activity_log_select" on public.activity_log for select using (auth.uid() = user_id);
create policy "activity_log_insert" on public.activity_log for insert with check (auth.uid() = user_id);
