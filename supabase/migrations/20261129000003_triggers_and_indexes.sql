-- Sprint 1 / Migration 3: updated_at triggers and indexes (SDD 11.4)

do $$
declare
  t text;
begin
  foreach t in array array[
    'students', 'college_records', 'student_academics', 'skills', 'student_skills',
    'student_projects', 'student_internships', 'student_achievements',
    'student_certificates', 'companies', 'company_requirements',
    'company_target_skills', 'roadmaps', 'tpo_users'
  ]
  loop
    execute format(
      'create trigger trg_%1$s_updated_at before update on public.%1$I
         for each row execute function public.set_updated_at()', t);
  end loop;
end
$$;

create index idx_predictions_student_company_created on public.predictions (student_id, company_id, created_at desc);
create index idx_predictions_company          on public.predictions (company_id);
create index idx_predictions_input_hash       on public.predictions (input_hash);
create index idx_prediction_gaps_prediction   on public.prediction_gaps (prediction_id);
create index idx_prediction_gaps_type_skill   on public.prediction_gaps (gap_type, skill_id);
create index idx_students_department_batch    on public.students (department, batch_year);
create index idx_student_skills_student       on public.student_skills (student_id);
create index idx_student_certificates_student on public.student_certificates (student_id);
-- college_records (usn) and (email) are already indexed by their UNIQUE constraints.
