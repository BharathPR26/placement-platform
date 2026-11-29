-- Sprint 1 / Migration 5: Row Level Security and privileges (SDD 6.5, 11.6)
-- Model: deny by default. The Express backend uses the service-role key and enforces
-- ownership in code. These policies are defense in depth for any direct database access.

-- Resolves the students.id of the signed-in user. SECURITY DEFINER so policies on child
-- tables do not depend on the caller's access to the students table.
create or replace function public.current_student_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select s.id from public.students s where s.auth_user_id = auth.uid()
$$;

revoke execute on function public.current_student_id() from public, anon;
grant  execute on function public.current_student_id() to authenticated, service_role;

-- 1. RLS on every table.
alter table public.college_records        enable row level security;
alter table public.students               enable row level security;
alter table public.student_academics      enable row level security;
alter table public.skills                 enable row level security;
alter table public.student_skills         enable row level security;
alter table public.student_projects       enable row level security;
alter table public.student_internships    enable row level security;
alter table public.student_achievements   enable row level security;
alter table public.student_certificates   enable row level security;
alter table public.companies              enable row level security;
alter table public.company_requirements   enable row level security;
alter table public.company_target_skills  enable row level security;
alter table public.predictions            enable row level security;
alter table public.prediction_gaps        enable row level security;
alter table public.roadmaps               enable row level security;
alter table public.tpo_users              enable row level security;

-- 2. Reset privileges: nothing for anon, nothing by default for authenticated.
revoke all on all tables in schema public from anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;

-- 3. Authenticated student: read own rows.
grant select on
  public.students, public.student_academics, public.student_skills, public.student_projects,
  public.student_internships, public.student_achievements, public.student_certificates,
  public.predictions, public.prediction_gaps, public.roadmaps,
  public.companies, public.company_requirements, public.company_target_skills, public.skills
to authenticated;

-- Update only on editable tables. On students, only the editable columns (SDD 8.3);
-- name, USN, department and batch year stay read-only.
grant update (phone, communication_level, career_interests, has_no_internship) on public.students to authenticated;
grant update on public.student_skills, public.student_projects,
                public.student_internships, public.student_achievements to authenticated;

-- 4. Backend service role keeps full access (RLS bypassed by the role itself).
grant all on all tables in schema public to service_role;

-- 5. Policies.
create policy students_select_own on public.students
  for select to authenticated using (auth_user_id = auth.uid());
create policy students_update_own on public.students
  for update to authenticated
  using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

create policy student_academics_select_own on public.student_academics
  for select to authenticated using (student_id = public.current_student_id());

create policy student_skills_select_own on public.student_skills
  for select to authenticated using (student_id = public.current_student_id());
create policy student_skills_update_own on public.student_skills
  for update to authenticated
  using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

create policy student_projects_select_own on public.student_projects
  for select to authenticated using (student_id = public.current_student_id());
create policy student_projects_update_own on public.student_projects
  for update to authenticated
  using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

create policy student_internships_select_own on public.student_internships
  for select to authenticated using (student_id = public.current_student_id());
create policy student_internships_update_own on public.student_internships
  for update to authenticated
  using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

create policy student_achievements_select_own on public.student_achievements
  for select to authenticated using (student_id = public.current_student_id());
create policy student_achievements_update_own on public.student_achievements
  for update to authenticated
  using (student_id = public.current_student_id()) with check (student_id = public.current_student_id());

create policy student_certificates_select_own on public.student_certificates
  for select to authenticated using (student_id = public.current_student_id());

create policy predictions_select_own on public.predictions
  for select to authenticated using (student_id = public.current_student_id());

create policy prediction_gaps_select_own on public.prediction_gaps
  for select to authenticated
  using (exists (
    select 1 from public.predictions p
    where p.id = prediction_gaps.prediction_id and p.student_id = public.current_student_id()
  ));

create policy roadmaps_select_own on public.roadmaps
  for select to authenticated using (student_id = public.current_student_id());

-- Reference data: signed-in users see active rows only.
create policy skills_select_active on public.skills
  for select to authenticated using (is_active);
create policy companies_select_active on public.companies
  for select to authenticated using (is_active);
create policy company_requirements_select_active on public.company_requirements
  for select to authenticated
  using (exists (select 1 from public.companies c where c.id = company_requirements.company_id and c.is_active));
create policy company_target_skills_select_active on public.company_target_skills
  for select to authenticated
  using (exists (select 1 from public.companies c where c.id = company_target_skills.company_id and c.is_active));

-- college_records and tpo_users: RLS on, no policies, no grants => backend only.
-- The v_* views have no grants for anon/authenticated => backend only.
