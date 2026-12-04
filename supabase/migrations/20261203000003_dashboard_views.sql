-- Sprint 1 / Migration 4: read-only analytics views (SDD 11.3)
-- security_invoker makes each view respect the caller's privileges and RLS.
-- Access is also revoked from anon/authenticated in migration 5; only the backend
-- (service role) reads these views.

create or replace view public.v_latest_predictions
with (security_invoker = true) as
select distinct on (p.student_id, p.company_id)
       p.id, p.student_id, p.company_id, p.score, p.label,
       p.probability, p.model_version, p.input_hash, p.created_at
from public.predictions p
order by p.student_id, p.company_id, p.created_at desc, p.id desc;

create or replace view public.v_student_best_scores
with (security_invoker = true) as
select distinct on (lp.student_id)
       lp.student_id,
       lp.company_id as best_company_id,
       lp.score      as best_score,
       lp.label      as best_label,
       max(lp.created_at) over (partition by lp.student_id) as last_assessed_at
from public.v_latest_predictions lp
order by lp.student_id, lp.score desc, lp.created_at desc, lp.id desc;

create or replace view public.v_tpo_department_readiness
with (security_invoker = true) as
select s.department,
       count(*)                                                as total_students,
       count(b.student_id)                                     as assessed_students,
       count(*) filter (where b.best_label = 'ready')          as ready_count,
       count(*) filter (where b.best_label = 'near_ready')     as near_ready_count,
       count(*) filter (where b.best_label = 'needs_training') as needs_training_count,
       round(avg(b.best_score), 2)                             as avg_score
from public.students s
left join public.v_student_best_scores b on b.student_id = s.id
group by s.department;

create or replace view public.v_tpo_company_readiness
with (security_invoker = true) as
select c.id   as company_id,
       c.name as company_name,
       count(lp.id)                                            as assessed_students,
       count(*) filter (where lp.label = 'ready')              as ready_count,
       count(*) filter (where lp.label = 'near_ready')         as near_ready_count,
       count(*) filter (where lp.label = 'needs_training')     as needs_training_count,
       round(avg(lp.score), 2)                                 as avg_score
from public.companies c
left join public.v_latest_predictions lp on lp.company_id = c.id
group by c.id, c.name;

create or replace view public.v_tpo_common_gaps
with (security_invoker = true) as
select pg.gap_type,
       pg.skill_id,
       pg.label,
       count(distinct lp.student_id) as student_count
from public.prediction_gaps pg
join public.v_latest_predictions lp on lp.id = pg.prediction_id
group by pg.gap_type, pg.skill_id, pg.label;

