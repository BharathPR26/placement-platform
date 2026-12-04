import { randomUUID } from 'node:crypto';
import * as model from '../models/certificate.model.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const formats = [
  ['application/pdf', 'pdf', Buffer.from('%PDF-')],
  ['image/png', 'png', Buffer.from('89504e470d0a1a0a', 'hex')],
  ['image/jpeg', 'jpg', Buffer.from('ffd8ff', 'hex')],
];
export function extension(type, bytes) {
  const match = formats.find(([mime, , prefix]) => mime === type && bytes.subarray(0, prefix.length).equals(prefix));
  if (!match) throw new AppError('UNSUPPORTED_FILE_TYPE', 'Choose a PDF, JPEG or PNG with a matching file signature');
  return match[1];
}
function checked(result) {
  if (result.error) throw new AppError('INTERNAL_ERROR', 'Certificate operation failed');
  return result.data;
}
export async function create(user, fields, file) {
  const bytes = Buffer.from(await file.arrayBuffer());
  const path = user.auth_user_id + '/' + randomUUID() + '.' + extension(file.type, bytes);
  checked(await model.upload(path, bytes, file.type));
  const result = await model.insert({ ...fields, storage_path: path, student_id: user.student_id,
    size_bytes: bytes.length, file_name: file.name, mime_type: file.type });
  if (result.error) checked(await model.removeFile(path));
  return checked(result);
}
export async function list(owner, {page, page_size}) {
  const result = await model.list(owner, (page-1)*page_size, page*page_size-1);
  const rows = checked(result);
  const urls = rows.length ? checked(await model.sign(rows.map(row => row.storage_path), env.SIGNED_URL_TTL_SECONDS)) : [];
  const data = rows.map(({storage_path, ...row}, index) => {
    if (!urls[index]?.signedUrl) throw new AppError('INTERNAL_ERROR', 'Could not sign certificate');
    return {...row, signed_url: urls[index].signedUrl};
  });
  return { data, meta: {page, page_size, total: result.count} };
}
export async function remove(owner, id) {
  const row = checked(await model.find(owner,id));
  if (!row) throw new AppError('NOT_FOUND', 'Certificate not found');
  checked(await model.removeFile(row.storage_path));
  checked(await model.removeRow(owner,id));
}
