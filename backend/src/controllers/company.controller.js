import * as service from '../services/company.service.js';
import { sendSuccess } from '../utils/response.js';
export async function list(req, res) {
  const {data, meta} = await service.companies(req.validated.query);
  return sendSuccess(res, data, {meta});
}
export async function get(req, res) {
  return sendSuccess(res, await service.company(req.validated.params.id));
}
