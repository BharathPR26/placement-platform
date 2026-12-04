import * as service from '../services/dashboard.service.js';
import {sendSuccess} from '../utils/response.js';
export async function dashboard(req,res){return sendSuccess(res,await service.dashboard(req.user.student_id));}
export async function analytics(req,res){return sendSuccess(res,await service.analytics(req.validated.query));}
export async function students(req,res){const {data,meta}=await service.students(req.validated.query);return sendSuccess(res,data,{meta});}
