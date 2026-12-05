import {supabaseAdmin as db} from '../config/supabase.js';
export function updateRegistrationEmail(id,previous,email){
  return db.from('college_records').update({email}).eq('id',id).eq('email',previous)
    .is('claimed_by_student_id',null).select('id,email').maybeSingle();
}
export const importRecords=records=>db.rpc('import_college_records',{records});
export const writeCompany=(target,body)=>db.rpc('write_company',{target,body});
export const departmentExists=department=>db.from('college_records').select('id').eq('department',department).limit(1);
export function list(kind,{page,page_size,search},department){
  const staff=kind==='users';
  const query = db.from(staff?'tpo_users':'college_records').select(staff?'id,full_name,email,role,department':'id,usn,email,full_name,department,batch_year,semester,cgpa,tenth_marks,twelfth_marks,backlog_count,claimed_by_student_id',{count:'exact'});
  if (department) query.eq('department',department);
  if (!staff && search) {
    const pattern = '"*' + search + '*"';
    query.or('full_name.ilike.' + pattern + ',usn.ilike.' + pattern);
  }
  return query.order(staff?'email':'usn').range((page-1)*page_size,page*page_size-1);
}
