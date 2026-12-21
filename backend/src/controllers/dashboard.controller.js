import {AppError} from '../utils/errors.js';
import * as service from '../services/dashboard.service.js';
import {sendSuccess} from '../utils/response.js';
export async function dashboard(req,res){return sendSuccess(res,await service.dashboard(req.user.student_id,req.validated?.body?.scores??[]));}
export async function readiness(req,res){
  return sendSuccess(res,await service.readiness(req.user.student_id));
}
export async function practice(req,res){
  return sendSuccess(res,await service.readiness(req.user.student_id,req.validated.body.scores));
}
function cohortFilters(req) {
  if (req.user.role !== 'department_admin') return req.validated.query;
  if (!req.user.department?.trim()) throw new AppError('FORBIDDEN','Department assignment required');
  if (req.validated.query.department && req.validated.query.department !== req.user.department)
    throw new AppError('FORBIDDEN','Department access is restricted');
  return { ...req.validated.query, department: req.user.department };
}
export async function analytics(req,res){return sendSuccess(res,await service.analytics(cohortFilters(req)));}
export async function students(req,res){const {data,meta}=await service.students(cohortFilters(req));return sendSuccess(res,data,{meta});}
