-- Placement Predictor / bxropszxvxadvvbhpjku only. Run once.
begin;
create table public.student_archive (
  student_id uuid not null references public.students(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('quiz','snapshot','review','removed')),
  payload jsonb not null check(jsonb_typeof(payload)='object'),
  created_at timestamptz not null default now(),
  primary key(student_id,id)
);
create index student_archive_recent on public.student_archive(student_id,created_at desc,id desc);
alter table public.student_archive enable row level security;
revoke all on public.student_archive from public,anon,authenticated,service_role;
grant select,insert on public.student_archive to service_role;
create table public.student_roadmaps (
 student_id uuid not null references public.students(id) on delete cascade,
 scope text not null check(length(scope) between 1 and 120),
 revision uuid not null,
 payload jsonb not null check(jsonb_typeof(payload)='array'),
 primary key(student_id,scope)
);
alter table public.student_roadmaps enable row level security;
revoke all on public.student_roadmaps from public,anon,authenticated,service_role;
grant select,insert,update on public.student_roadmaps to service_role;
create table public.roadmap_tasks (
 student_id uuid not null references public.students(id) on delete cascade,
 scope text not null check(length(scope) between 1 and 120),
 revision uuid not null,
 payload jsonb not null check(jsonb_typeof(payload)='array'),
 primary key(student_id,scope)
);
alter table public.roadmap_tasks enable row level security;
revoke all on public.roadmap_tasks from public,anon,authenticated,service_role;
grant select,insert,update on public.roadmap_tasks to service_role;
create table public.student_calendar_events (
 student_id uuid not null references public.students(id) on delete cascade,
 scope text not null check(length(scope) between 1 and 120),
 revision uuid not null,
 payload jsonb not null check(jsonb_typeof(payload)='array'),
 primary key(student_id,scope)
);
alter table public.student_calendar_events enable row level security;
revoke all on public.student_calendar_events from public,anon,authenticated,service_role;
grant select,insert,update on public.student_calendar_events to service_role;
commit;
