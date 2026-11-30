import { supabaseAdmin } from '../config/supabase.js';

/** Data access for `tpo_users` (staff profiles for tpo and admin). */

export async function findByAuthUserId(authUserId) {
  const { data, error } = await supabaseAdmin
    .from('tpo_users')
    .select('id, auth_user_id, full_name, email, role')
    .eq('auth_user_id', authUserId)
    .maybeSingle();
  if (error) throw error;
  return data;
}

export async function insert(staff) {
  const { data, error } = await supabaseAdmin
    .from('tpo_users')
    .insert(staff)
    .select('id, auth_user_id, full_name, email, role')
    .single();
  if (error) throw error;
  return data;
}

export async function adminExists() {
  const { data, error } = await supabaseAdmin
    .from('tpo_users')
    .select('id')
    .eq('role', 'admin')
    .limit(1);
  if (error) throw error;
  return data.length > 0;
}
