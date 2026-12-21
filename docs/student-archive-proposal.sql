-- Review only. Apply to the separate Placement Predictor project after approval.
begin;
create table public.student_archive (
  student_id uuid not null references public.students(id) on delete cascade,
  id uuid not null,
  kind text not null check (kind in ('quiz','snapshot')),
  payload jsonb not null check(jsonb_typeof(payload)='object'),
  created_at timestamptz not null default now(),
  primary key(student_id,id)
);
create index student_archive_recent on public.student_archive(student_id,created_at desc,id desc);
alter table public.student_archive enable row level security;
revoke all on public.student_archive from public,anon,authenticated,service_role;
grant select,insert on public.student_archive to service_role;
commit;
