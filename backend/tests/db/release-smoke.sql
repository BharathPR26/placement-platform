-- Run in a migrated, seeded disposable database. All writes roll back.
begin;
do $test$
declare owner_id uuid; auth_id uuid:=gen_random_uuid(); company_id uuid; r jsonb; p jsonb; saved jsonb;
  entry jsonb; import_result jsonb; first_prediction uuid; summary jsonb;
begin
  insert into auth.users(id) values(auth_id);
  insert into students(auth_user_id,usn,full_name,email,phone,department,batch_year)
    values(auth_id,'QARELEASE','QA Student','qa-release@example.edu','1234567890','QA',2028) returning id into owner_id;
  entry:='{"usn":"QARELEASE","email":"qa-release@example.edu","full_name":"QA Student","department":"QA","batch_year":2028,"semester":5,"cgpa":8,"tenth_marks":80,"twelfth_marks":80,"backlog_count":0}';
  import_result:=import_college_records(jsonb_build_array(entry));
  if import_result->>'inserted'<>'1' then raise exception 'Expected inserted row'; end if;
  update college_records set claimed_by_student_id=owner_id where usn='QARELEASE';
  insert into student_academics(student_id,college_record_id,semester,cgpa,tenth_marks,twelfth_marks,backlog_count)
    select owner_id,id,semester,cgpa,tenth_marks,twelfth_marks,backlog_count from college_records where usn='QARELEASE';
  perform import_college_records(jsonb_build_array(entry||'{"cgpa":9,"full_name":"Updated QA"}'::jsonb));
  if (select cgpa from student_academics where student_id=owner_id)<>9 then raise exception 'Academic refresh failed'; end if;
  p:='{"phone":"1234567890","communication_level":3,"has_no_internship":true,"career_interests":["Data"],"skills":[],"projects":[{"title":"Demo"}],"internships":[],"achievements":[]}';
  perform replace_student_profile(owner_id,p);
  begin
    perform replace_student_profile(owner_id,p||jsonb_build_object('skills',jsonb_build_array(jsonb_build_object('skill_id',gen_random_uuid(),'level','beginner')),'phone','9999999999'));
    raise exception 'Invalid skill was accepted';
  exception when foreign_key_violation then null;
  end;
  if (select phone from students where id=owner_id)<>'1234567890' then raise exception 'Partial profile update'; end if;
  select id into company_id from companies limit 1;
  p:=jsonb_build_object('company_id',company_id,'student_id',owner_id,'force',false,'input_hash','test-hash','model_version','test',
    'features','{}'::jsonb,'score',65,'label','near_ready','probability',0.65,'factors','{}'::jsonb,
    'gaps','[{"gap_type":"projects","label":"projects","importance":"required"}]'::jsonb,
    'roadmap','{"explanation":"test","roadmap":[],"interview_tips":[],"learning_priorities":[],"source":"fallback"}'::jsonb);
  saved:=save_readiness_prediction(p); first_prediction:=(saved->>'id')::uuid;
  if saved->>'reused'<>'false' then raise exception 'Expected new prediction'; end if;
  saved:=save_readiness_prediction(p);
  if (saved->>'id')::uuid<>first_prediction or saved->>'reused'<>'true' then raise exception 'Expected reuse';end if;
  saved:=save_readiness_prediction(p||'{"force":true}'::jsonb);
  if (saved->>'id')::uuid=first_prediction then raise exception 'Force must create history';end if;
  select tpo_analytics('{"department":"QA"}') into summary;
  if (summary#>>'{summary,assessed}')::int<>1 or (summary#>>'{common_gaps,0,student_count}')::int<>1 then raise exception 'Cohort aggregation failed';end if;
  if has_function_privilege('authenticated','public.save_readiness_prediction(jsonb)','execute') then raise exception 'Public RPC access';end if;
end;
$test$;
-- Exercise direct authenticated reads under two different JWT subjects.
insert into auth.users(id) values ('10000000-0000-4000-a000-000000000001'),('10000000-0000-4000-a000-000000000002');
insert into students(auth_user_id,usn,full_name,email,phone,department,batch_year) values
 ('10000000-0000-4000-a000-000000000001','QARLS01','First QA','qa-rls1@example.edu','9876543210','QA',2028),
 ('10000000-0000-4000-a000-000000000002','QARLS02','Second QA','qa-rls2@example.edu','9876543211','QA',2028);
insert into student_projects(student_id,title) select id,usn from students where usn in ('QARLS01','QARLS02');
set local role authenticated;
select set_config('request.jwt.claim.sub','10000000-0000-4000-a000-000000000001',true);
do $isolation$
begin
  if (select count(*) from students)<>1 or (select count(*) from student_projects)<>1
     or exists(select 1 from student_projects where title='QARLS02')
     then raise exception 'First student isolation failed'; end if;
end;
$isolation$;
select set_config('request.jwt.claim.sub','10000000-0000-4000-a000-000000000002',true);
do $isolation$
begin
  if (select count(*) from students)<>1 or (select count(*) from student_projects)<>1
     or exists(select 1 from student_projects where title='QARLS01')
     then raise exception 'Second student isolation failed'; end if;
end;
$isolation$;
rollback;
