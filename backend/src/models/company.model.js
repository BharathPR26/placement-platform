import { supabaseAdmin as db } from '../config/supabase.js';

const fields = 'id,name,role_title,company_track,description,is_active,requirements:company_requirements(min_cgpa,min_tenth_marks,min_twelfth_marks,max_backlogs,min_communication,min_projects,min_internships,min_certificates),target_skills:company_target_skills(skill_id,importance,skill:skills(name,category))';

export function one(id) {
  return db.from('companies').select(fields).eq('id', id).maybeSingle();
}

export function list({ page, page_size }, activeOnly = true) {
  let query = db.from('companies').select(fields, { count: 'exact' });
  if (activeOnly) query = query.eq('is_active', true);
  return query.order('name').range((page - 1) * page_size, page * page_size - 1);
}
