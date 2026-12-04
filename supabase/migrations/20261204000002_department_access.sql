begin;
alter table public.tpo_users add column department text;
alter table public.tpo_users drop constraint tpo_users_role_check;
alter table public.tpo_users add constraint tpo_users_role_check check (
  (role in ('tpo','admin') and department is null)
  or (role = 'department_admin' and department is not null and length(trim(department)) > 0)
);
create unique index tpo_users_one_college_admin on public.tpo_users (role) where role = 'admin';
create index college_records_department_usn on public.college_records (department, usn);
commit;