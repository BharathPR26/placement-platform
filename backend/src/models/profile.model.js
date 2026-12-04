import { supabaseAdmin } from '../config/supabase.js';

export function fetchProfile(id, department) {
  const query = supabaseAdmin.from('students').select(`
    id,full_name,email,usn,department,batch_year,phone,communication_level,career_interests,has_no_internship,
    academics:student_academics(semester,cgpa,tenth_marks,twelfth_marks,backlog_count),
    skills:student_skills(skill_id,level,skill:skills(name,category)),
    projects:student_projects(title,description,tech_stack,project_url),
    internships:student_internships(company_name,role_title,duration_months,description),
    achievements:student_achievements(achievement_type,title,description,achieved_on),
    certificates:student_certificates(count)
  `).eq('id', id);
  if (department !== undefined) query.eq('department', department);
  return query.maybeSingle();
}

export function replaceProfile(id, profile) {
  return supabaseAdmin.rpc('replace_student_profile', { p_student_id: id, p_profile: profile });
}

export function listSkills({ category, page, page_size }) {
  let query = supabaseAdmin.from('skills').select('id,name,category', { count: 'exact' }).eq('is_active', true);
  if (category) query = query.eq('category', category);
  return query.order('name').range((page - 1) * page_size, page * page_size - 1);
}
