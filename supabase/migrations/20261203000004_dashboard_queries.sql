create function public.cohort_readiness(filters jsonb)
returns table(student_id uuid, full_name text, usn text, department text, batch_year int,
 score numeric,label prediction_label,top_gaps jsonb,last_assessed_at timestamptz,prediction_id uuid)
language sql stable security invoker set search_path=public as $$
 select s.id,s.full_name,s.usn,s.department,s.batch_year,p.score,p.label,
 coalesce((select jsonb_agg(g.label order by g.importance,g.label) from
 (select label,importance from prediction_gaps where prediction_id=p.id order by importance,label limit 3) g),'[]'),
 p.last_assessed_at,p.id
 from students s left join lateral (
 select lp.*,max(lp.created_at) over () as last_assessed_at from v_latest_predictions lp where lp.student_id=s.id
 and (filters->>'company_id' is null or lp.company_id=(filters->>'company_id')::uuid)
 order by lp.score desc,lp.created_at desc,lp.id desc limit 1) p on true
 where (filters->>'department' is null or s.department=filters->>'department')
 and (filters->>'batch_year' is null or s.batch_year=(filters->>'batch_year')::int)
$$;
create function public.tpo_analytics(filters jsonb) returns jsonb language sql stable security invoker set search_path=public as $$
 with cohort as (select * from cohort_readiness(filters)), matching as (
 select lp.* from v_latest_predictions lp join cohort c using(student_id)
 where filters->>'company_id' is null or lp.company_id=(filters->>'company_id')::uuid),
 departments as (select department,count(*) total_students,count(score) assessed_students,round(avg(score),2) avg_score,
 count(*) filter(where label='ready') ready_count,count(*) filter(where label='near_ready') near_ready_count,
 count(*) filter(where label='needs_training') needs_training_count from cohort group by department),
 companies as (select c.id company_id,c.name company_name,count(m.id) assessed_students,round(avg(m.score),2) avg_score,
 count(*) filter(where m.label='ready') ready_count,count(*) filter(where m.label='near_ready') near_ready_count,
 count(*) filter(where m.label='needs_training') needs_training_count from public.companies c left join matching m on m.company_id=c.id
 where filters->>'company_id' is null or c.id=(filters->>'company_id')::uuid group by c.id,c.name),
 gaps as (select g.label,g.gap_type,count(distinct m.student_id) student_count from matching m join prediction_gaps g on g.prediction_id=m.id
 group by g.label,g.gap_type order by student_count desc,g.label limit 10)
 select jsonb_build_object('summary',jsonb_build_object('total_students',count(*),'assessed',count(score),'not_assessed',count(*)-count(score)),
 'readiness_distribution',jsonb_build_object('ready',count(*) filter(where label='ready'),'near_ready',count(*) filter(where label='near_ready'),
 'needs_training',count(*) filter(where label='needs_training')),
 'department_readiness',coalesce((select jsonb_agg(d order by department) from departments d),'[]'),
 'company_readiness',coalesce((select jsonb_agg(c order by company_name) from companies c),'[]'),
 'common_gaps',coalesce((select jsonb_agg(g order by student_count desc,label) from gaps g),'[]')) from cohort
$$;
revoke all on function public.cohort_readiness(jsonb),public.tpo_analytics(jsonb) from public,anon,authenticated;
grant execute on function public.cohort_readiness(jsonb),public.tpo_analytics(jsonb) to service_role;
