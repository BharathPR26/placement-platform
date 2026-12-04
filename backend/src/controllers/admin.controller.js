import * as service from '../services/admin.service.js';
import {companies} from '../services/company.service.js';
import {sendSuccess} from '../utils/response.js';
export const list=kind=>async(req,res)=>{
  const {data,meta}=kind==='companies'?await companies(req.validated.query,false):await service.list(kind,req.validated.query);
  return sendSuccess(res,data,{meta});
};
export async function importRecords(req,res){return sendSuccess(res,await service.importRecords(req.csv));}
export async function writeCompany(req,res){
  const id=req.validated.params?.id;
  return sendSuccess(res,await service.saveCompany(id??null,req.validated.body),{status:id?200:201});
}
export async function staff(req,res){return sendSuccess(res,await service.createStaff(req.validated.body),{status:201});}
