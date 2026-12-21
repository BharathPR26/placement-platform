import { supabaseAdmin as db } from '../config/supabase.js';
const summary = 'id,company:companies(id,name),score,label,model_version,created_at';
export const latest = (owner, company) => db.from('predictions').select('id,input_hash').eq('student_id',owner)
  .eq('company_id',company).order('created_at',{ascending:false}).order('id',{ascending:false}).limit(1).maybeSingle();
export const detail = (owner,id) => db.from('predictions').select(summary.replace('companies(id,name)','companies(id,name,role_title)')+',feature_snapshot,probability,factors,gaps:prediction_gaps(gap_type,skill_id,label,importance,required_value,actual_value),roadmap:roadmaps(explanation,roadmap,interview_tips,learning_priorities,source)')
  .eq('student_id',owner).eq('id',id).maybeSingle();
export function history(owner,{page,page_size,company_id}) {
  let query = db.from('predictions').select(summary,{count:'exact'}).eq('student_id',owner);
  if(company_id) query=query.eq('company_id',company_id);
  return query.order('created_at',{ascending:false}).order('id',{ascending:false}).range((page-1)*page_size,page*page_size-1);
}
export const save = payload => db.rpc('save_readiness_prediction',{payload});
export const snapshot = (owner,id) => db.from('predictions').select('feature_snapshot,company_id').eq('student_id',owner).eq('id',id).maybeSingle();
export const replaceRoadmap = (owner,id,roadmap) => db.from('roadmaps').update({...roadmap,generated_at:new Date().toISOString()})
  .eq('prediction_id',id).eq('student_id',owner).select('explanation,roadmap,learning_priorities,interview_tips,source').single();
