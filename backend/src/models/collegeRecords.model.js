import { supabaseAdmin } from '../config/supabase.js';

/** Data access for `college_records`. No business rules here. */

const RECORD_COLUMNS =
  'id, usn, email, full_name, department, batch_year, semester, cgpa, tenth_marks, ' +
  'twelfth_marks, backlog_count, claimed_by_student_id';

/**
 * Finds the record that matches BOTH usn and email (SDD 6.2).
 * `usn` is matched case-insensitively; callers must pass an alphanumeric USN
 * (the validator guarantees it), so no LIKE wildcards can appear.
 */
export async function findByUsnAndEmail(usn, email) {
  const { data, error } = await supabaseAdmin
    .from('college_records')
    .select(RECORD_COLUMNS)
    .ilike('usn', usn)
    .eq('email', email)
    .maybeSingle();
  if (error) throw error;
  return data;
}

/**
 * Atomic compare-and-set: marks the record as claimed only if nobody has claimed it.
 * Returns true when this call claimed it, false when someone else got there first.
 */
export async function claim(recordId, studentId, email) {
  const { data, error } = await supabaseAdmin
    .from('college_records')
    .update({ claimed_by_student_id: studentId })
    .eq('id', recordId)
    .eq('email', email)
    .is('claimed_by_student_id', null)
    .select('id');
  if (error) throw error;
  return data.length === 1;
}
