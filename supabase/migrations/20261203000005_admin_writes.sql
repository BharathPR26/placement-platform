create function public.import_college_records(records jsonb) returns jsonb language plpgsql security invoker set search_path=public as $$
declare item jsonb; n int:=0; total int:=0; existing college_records%rowtype; collision bool; errors jsonb:='[]'; row_number int:=1;
begin
 lock table college_records in share row exclusive mode;
 for item in select value from jsonb_array_elements(records) loop
   row_number:=row_number+1;
   select exists(select 1 from college_records where email=item->>'email' and usn<>item->>'usn') into collision;
   if collision then errors:=errors || jsonb_build_array(jsonb_build_object('row',row_number,'message','Email belongs to another USN')); end if;
 end loop;
 if jsonb_array_length(errors)>0 then return jsonb_build_object('errors',errors); end if;
 for item in select value from jsonb_array_elements(records) loop
   select * into existing from college_records where usn=item->>'usn';
   if not found then n:=n+1; end if;
   insert into college_records(usn,email,full_name,department,batch_year,semester,cgpa,tenth_marks,twelfth_marks,backlog_count)
   select x.usn,x.email,x.full_name,x.department,x.batch_year,x.semester,x.cgpa,x.tenth_marks,x.twelfth_marks,x.backlog_count
   from jsonb_populate_record(null::college_records,item) x
   on conflict(usn) do update set email=excluded.email,full_name=excluded.full_name,department=excluded.department,
   batch_year=excluded.batch_year,semester=excluded.semester,cgpa=excluded.cgpa,tenth_marks=excluded.tenth_marks,
   twelfth_marks=excluded.twelfth_marks,backlog_count=excluded.backlog_count,imported_at=now();
   if existing.claimed_by_student_id is not null then
     update students set full_name=item->>'full_name',department=item->>'department',batch_year=(item->>'batch_year')::int where id=existing.claimed_by_student_id;
     update student_academics set semester=(item->>'semester')::int,cgpa=(item->>'cgpa')::numeric,tenth_marks=(item->>'tenth_marks')::numeric,
     twelfth_marks=(item->>'twelfth_marks')::numeric,backlog_count=(item->>'backlog_count')::int,synced_at=now() where student_id=existing.claimed_by_student_id;
   end if;
   total:=total+1;
 end loop;
 return jsonb_build_object('inserted',n,'updated',total-n);
end;
$$;
create function public.write_company(target uuid,body jsonb) returns uuid language plpgsql security invoker set search_path=public as $$
declare cid uuid; r company_requirements%rowtype;
begin
 if target is null then
   insert into companies(name,role_title,company_track,description,is_active) values(body->>'name',body->>'role_title',
   (body->>'company_track')::company_track,body->>'description',(body->>'is_active')::boolean) returning id into cid;
 else
   update companies set name=body->>'name',role_title=body->>'role_title',company_track=(body->>'company_track')::company_track,
   description=body->>'description',is_active=(body->>'is_active')::boolean where id=target returning id into cid;
   if cid is null then return null; end if;
 end if;
 r:=jsonb_populate_record(null::company_requirements,body->'requirements');
 insert into company_requirements(company_id,min_cgpa,min_tenth_marks,min_twelfth_marks,max_backlogs,min_communication,min_projects,min_internships,min_certificates)
 values(cid,r.min_cgpa,r.min_tenth_marks,r.min_twelfth_marks,r.max_backlogs,r.min_communication,r.min_projects,r.min_internships,r.min_certificates)
 on conflict(company_id) do update set min_cgpa=excluded.min_cgpa,min_tenth_marks=excluded.min_tenth_marks,min_twelfth_marks=excluded.min_twelfth_marks,
 max_backlogs=excluded.max_backlogs,min_communication=excluded.min_communication,min_projects=excluded.min_projects,min_internships=excluded.min_internships,min_certificates=excluded.min_certificates;
 delete from company_target_skills where company_id=cid;
 insert into company_target_skills(company_id,skill_id,importance) select cid,s.skill_id,s.importance from jsonb_to_recordset(body->'target_skills') as s(skill_id uuid,importance importance_level);
 return cid;
end;
$$;
revoke all on function public.import_college_records(jsonb),public.write_company(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.import_college_records(jsonb),public.write_company(uuid,jsonb) to service_role;
