import * as service from '../services/profile.service.js';
import { sendSuccess } from '../utils/response.js';

export async function get(req, res) {
  return sendSuccess(res, await service.getProfile(req.user.student_id));
}

export async function update(req, res) {
  return sendSuccess(res, await service.updateProfile(req.user.student_id, req.validated.body));
}

export async function skills(req, res) {
  const { data, meta } = await service.getSkills(req.validated.query);
  return sendSuccess(res, data, { meta });
}
