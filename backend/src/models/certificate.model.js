import { supabaseAdmin as db } from '../config/supabase.js';
const fields = 'id,title,certificate_type,file_name,mime_type,size_bytes,uploaded_at';
const bucket = () => db.storage.from('certificates');
export const upload = (path, bytes, type) => bucket().upload(path, bytes, { contentType: type });
export const removeFile = path => bucket().remove([path]);
export const sign = (paths, ttl) => bucket().createSignedUrls(paths, ttl);
export const insert = record => db.from('student_certificates').insert(record).select(fields).single();
export const find = (owner, id) => db.from('student_certificates').select('storage_path').eq('student_id', owner).eq('id', id).maybeSingle();
export const removeRow = (owner, id) => db.from('student_certificates').delete().eq('student_id', owner).eq('id', id);
export const list = (owner, start, end) => db.from('student_certificates').select(fields + ',storage_path', {count:'exact'})
  .eq('student_id', owner).order('uploaded_at', {ascending:false}).order('id').range(start,end);
