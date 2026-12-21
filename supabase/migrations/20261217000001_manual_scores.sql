-- Keep existing clients and existing skill levels working.
alter table public.student_skills add column if not exists manual_score smallint
  check (manual_score between 0 and 100);

create or replace function public.replace_scored_profile(p_student_id uuid, p_profile jsonb)
returns void language plpgsql security invoker set search_path=public as $$
begin
  perform public.replace_student_profile(p_student_id,p_profile);
  update student_skills s set manual_score = v.manual_score
  from jsonb_to_recordset(p_profile->'skills') as v(skill_id uuid, manual_score smallint)
  where s.student_id=p_student_id and s.skill_id=v.skill_id;
end;
$$;
revoke all on function public.replace_scored_profile(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.replace_scored_profile(uuid,jsonb) to service_role;
notify pgrst, 'reload schema';
