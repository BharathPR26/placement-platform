import {numericSupport} from '../models/profile.model.js';
import * as service from '../services/profile.service.js';
import { sendSuccess } from '../utils/response.js';

export async function get(req, res) {
  const [profile,support]=await Promise.all([service.getProfile(req.user.student_id),numericSupport()]);
  return sendSuccess(res,{...profile,numeric_scores:!support.error});
}

export async function update(req, res) {
  return sendSuccess(res, await service.updateProfile(req.user.student_id, req.validated.body));
}

export async function skills(req, res) {
  const { data, meta } = await service.getSkills(req.validated.query);
  return sendSuccess(res, data, { meta });
}

export async function contact(req,res){
  return sendSuccess(res,await service.updateContact(req.user.student_id,req.validated.body));
}
export async function portfolio(req,res){
  return sendSuccess(res,await service.updatePortfolio(req.user.student_id,req.validated.body));
}
