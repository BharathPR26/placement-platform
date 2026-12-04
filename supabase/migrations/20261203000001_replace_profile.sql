-- One transaction per call. Serialize concurrent replacements for the same student.
create function public.replace_student_profile(p_student_id uuid, p_profile jsonb)
returns void language plpgsql security invoker set search_path = public as $$
begin
  update students set phone = p_profile->>'phone',
    communication_level = (p_profile->>'communication_level')::smallint,
    has_no_internship = (p_profile->>'has_no_internship')::boolean,
    career_interests = array(select jsonb_array_elements_text(p_profile->'career_interests'))
  where id = p_student_id;
  if not found then raise exception 'Unknown student' using errcode = 'P0002'; end if;

  delete from student_skills where student_id = p_student_id;
  insert into student_skills(student_id, skill_id, level)
    select p_student_id, skill_id, level from jsonb_to_recordset(p_profile->'skills')
      as input(skill_id uuid, level skill_level);

  delete from student_projects where student_id = p_student_id;
  insert into student_projects(student_id,title,description,tech_stack,project_url)
    select p_student_id,title,description,coalesce(tech_stack,'{}'),project_url
    from jsonb_to_recordset(p_profile->'projects')
      as input(title text, description text, tech_stack text[], project_url text);

  delete from student_internships where student_id = p_student_id;
  insert into student_internships(student_id,company_name,role_title,duration_months,description)
    select p_student_id,company_name,role_title,duration_months,description
    from jsonb_to_recordset(p_profile->'internships')
      as input(company_name text, role_title text, duration_months int, description text);

  delete from student_achievements where student_id = p_student_id;
  insert into student_achievements(student_id,achievement_type,title,description,achieved_on)
    select p_student_id,achievement_type,title,description,achieved_on
    from jsonb_to_recordset(p_profile->'achievements')
      as input(achievement_type achievement_type,title text,description text,achieved_on date);
end;
$$;
revoke all on function public.replace_student_profile(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.replace_student_profile(uuid,jsonb) to service_role;
