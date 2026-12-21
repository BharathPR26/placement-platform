import {AppError} from '../utils/errors.js';
import * as service from '../services/admin.service.js';
import {companies} from '../services/company.service.js';
import {sendSuccess} from '../utils/response.js';
import {getProfile} from '../services/profile.service.js';
export async function studentProfile(req,res){
  if(req.user.role==='department_admin'&&!req.user.department?.trim())throw new AppError('FORBIDDEN','Department assignment required');
  return sendSuccess(res,await getProfile(req.validated.params.id,req.user.role==='department_admin' ? req.user.department : undefined));
}
export const list=kind=>async(req,res)=>{
  const {data,meta}=kind==='companies'?await companies(req.validated.query,false):await service.list(kind,req.validated.query,req.user);
  return sendSuccess(res,data,{meta});
};
export async function registrationEmail(req,res){
  return sendSuccess(res,await service.updateRegistrationEmail(req.validated.params.id,req.validated.body));
}
export async function importRecords(req,res){return sendSuccess(res,await service.importRecords(req.csv));}
export async function writeCompany(req,res){
  const id=req.validated.params?.id;
  return sendSuccess(res,await service.saveCompany(id??null,req.validated.body),{status:id?200:201});
}
export async function staff(req,res){return sendSuccess(res,await service.createStaff(req.validated.body),{status:201});}
