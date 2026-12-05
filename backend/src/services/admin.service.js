import * as model from '../models/admin.model.js';
import * as auth from '../models/authUsers.model.js';
import * as staff from '../models/tpoUsers.model.js';
import * as companies from '../models/company.model.js';
import {collegeCsv} from './collegeCsv.js';
import {AppError} from '../utils/errors.js';
function checked({data,error}){
  if(error?.code==='23505'||error?.code==='23503') throw new AppError('VALIDATION_ERROR','Check duplicate fields and selected skills');
  if(error)throw new AppError('INTERNAL_ERROR','Could not complete administrative operation');
  return data;
}
export async function list(kind,q,identity){
  const department = identity.role === 'department_admin' ? identity.department : null;
  if (identity.role !== 'admin' && !(kind === 'college-records' && department?.trim())) {
    throw new AppError('FORBIDDEN','You do not have access to these records');
  }
  const result=await model.list(kind,q,department);
  const rows=checked(result);
  const data=kind==='users'?rows:rows.map(({claimed_by_student_id,...row})=>({...row,student_id:claimed_by_student_id,claimed:Boolean(claimed_by_student_id)}));
  return {data,meta:{...q,total:result.count}};
}
export async function updateRegistrationEmail(id,{previous_email,email}){
  if(email===previous_email || email.endsWith('@demo.college.edu')) {
    throw new AppError('VALIDATION_ERROR','Enter a different email address that the student can open.');
  }
  const record=checked(await model.updateRegistrationEmail(id,previous_email,email));
  if(!record) throw new AppError('VALIDATION_ERROR','The record changed or is already claimed. Refresh College records.');
  return record;
}
export async function importRecords(csv){
  const result=checked(await model.importRecords(collegeCsv(csv)));
  if(result.errors)throw new AppError('VALIDATION_ERROR','Correct the listed rows before importing',result.errors);
  return result;
}
export async function saveCompany(id,body){
  const saved=checked(await model.writeCompany(id,body));
  if(!saved)throw new AppError('NOT_FOUND','Company not found');
  return checked(await companies.one(saved));
}
export async function createStaff({email,password,full_name,role,department}){
  if (role === 'department_admin' && !checked(await model.departmentExists(department)).length) {
    throw new AppError('VALIDATION_ERROR','Enter the department exactly as it appears in College records');
  }
  let user;
  try{user=await auth.createConfirmedUser({email,password,role});}
  catch(e){if(['email_exists','user_already_exists'].includes(e.code))throw new AppError('EMAIL_ALREADY_REGISTERED','Email already in use');throw e;}
  try{return await staff.insert({auth_user_id:user.id,email,full_name,role,...(department && {department})});}
  catch(e){await auth.deleteUser(user.id);throw e;}
}
