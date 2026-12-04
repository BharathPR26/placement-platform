import {supabaseAdmin as db} from '../config/supabase.js';
export const importRecords=records=>db.rpc('import_college_records',{records});
export const writeCompany=(target,body)=>db.rpc('write_company',{target,body});
export function list(kind,{page,page_size}){
  const staff=kind==='users';
  return db.from(staff?'tpo_users':'college_records').select(staff?'id,full_name,email,role':'id,usn,email,full_name,department,batch_year,semester,cgpa,tenth_marks,twelfth_marks,backlog_count,claimed_by_student_id',{count:'exact'})
    .order(staff?'email':'usn').range((page-1)*page_size,page*page_size-1);
}
