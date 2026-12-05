import {supabaseAdmin as db} from '../config/supabase.js';
export const analytics=filters=>db.rpc('tpo_analytics',{filters});
export function unregisteredCount(filters){
  let query=db.from('college_records').select('id',{count:'exact',head:true}).is('claimed_by_student_id',null);
  if(filters.department) query=query.eq('department',filters.department);
  if(filters.batch_year) query=query.eq('batch_year',filters.batch_year);
  return query;
}
export function students(q){
  let data=db.rpc('cohort_readiness',{filters:q},{count:'exact'}).select('student_id,full_name,usn,department,batch_year,score,label,top_gaps,last_assessed_at');
  if(q.label) data=data.eq('label',q.label);
  if(q.threshold!==undefined) data=data.lt('score',q.threshold);
  if(q.assessed==='true') data=data.not('score','is',null);
  if(q.assessed==='false') data=data.is('score',null);
  if(q.search) data=data.or('full_name.ilike.*'+q.search+'*,usn.ilike.*'+q.search+'*');
  return data.order(q.sort==='name'?'full_name':'score',{ascending:q.sort!=='score_desc',nullsFirst:false})
    .order('student_id').range((q.page-1)*q.page_size,q.page*q.page_size-1);
}
export const latestByCompany=(id,start)=>db.from('v_latest_predictions').select('id,company_id,score,label,created_at,company:companies(id,name)')
  .eq('student_id',id).order('created_at',{ascending:false}).order('id').range(start,start+499);
