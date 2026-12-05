import { supabaseAdmin } from '../config/supabase.js';

/** Data access for `students` and `student_academics`. No business rules here. */

const STUDENT_COLUMNS = 'id, auth_user_id, usn, full_name, email, department, batch_year';

export async function findByAuthUserId(authUserId) {
  const { data, error } = await supabaseAdmin
    .from('students')
    .select(STUDENT_COLUMNS)
    .eq('auth_user_id', authUserId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function findByEmail(email) {
  const { data, error } = await supabaseAdmin.from('students').select('auth_user_id').eq('email', email).maybeSingle();
  if (error) throw error;
  return data;
}

export async function insert(student) {
  const { data, error } = await supabaseAdmin
    .from('students')
    .insert(student)
    .select(STUDENT_COLUMNS)
    .single();
  if (error) throw error;
  return data;
}

/** Cascades to student_academics and frees the college record (FK on delete set null). */
export async function deleteById(studentId) {
  const { error } = await supabaseAdmin.from('students').delete().eq('id', studentId);
  if (error) throw error;
}

export async function insertAcademics(academics) {
  const { error } = await supabaseAdmin.from('student_academics').insert(academics);
  if (error) throw error;
}
