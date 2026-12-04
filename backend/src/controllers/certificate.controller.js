import * as service from '../services/certificate.service.js';
import { sendSuccess } from '../utils/response.js';

export async function create(req,res) {
  return sendSuccess(res, await service.create(req.user, req.validated.body, req.file), {status:201});
}
export async function list(req,res) {
  const {data,meta} = await service.list(req.user.student_id, req.validated.query);
  return sendSuccess(res,data,{meta});
}
export async function remove(req,res) {
  await service.remove(req.user.student_id, req.validated.params.id);
  return sendSuccess(res, {deleted:true});
}
