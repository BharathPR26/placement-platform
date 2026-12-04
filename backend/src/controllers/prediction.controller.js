import * as service from '../services/prediction.service.js';
import { sendSuccess } from '../utils/response.js';
export async function regenerate(req,res) {
  return sendSuccess(res,await service.regenerate(req.user.student_id,req.validated.params.id));
}
export async function predict(req,res) {
  const row=await service.predict(req.user.student_id,req.validated.body);
  return sendSuccess(res,row,{status:row.reused?200:201});
}
export async function detail(req,res) {
  return sendSuccess(res,await service.detail(req.user.student_id,req.validated.params.id));
}
export async function history(req,res) {
  const {data,meta}=await service.history(req.user.student_id,req.validated.query);
  return sendSuccess(res,data,{meta});
}
