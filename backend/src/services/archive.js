import {z} from 'zod';
import {AppError} from '../utils/errors.js';

const label=z.string().max(300);
const score=z.number().min(0).max(100);
const details=z.object({
  practice:z.boolean(),model_version:label,academicStatus:label.optional(),
  eligibility:z.object({status:label,reasons:z.array(label).max(10)}).optional(),
  skills:z.array(z.object({name:label,importance:z.enum(['required','preferred']).optional(),score:score.nullable(),roles:z.number().optional(),remaining:score.optional()})).max(300),
  areas:z.array(z.object({name:label,points:score,max:score})).max(8),
  weeks:z.array(z.union([z.tuple([label,z.string().max(2000)]),z.tuple([label,z.string().max(2000),label.nullish()])])).length(4)
});
export const snapshot=z.object({
  id:z.string().uuid(),date:z.number().int().positive().max(8640000000000000),
  company:z.object({id:z.string().uuid(),name:label,role:label.nullish()}).nullish(),
  score,details
}).strict();
export const pages=z.object({page:z.coerce.number().int().min(1).max(10000)});
export function archive(db,enabled){
  function table(owner){
    if(!enabled)throw new AppError('NOT_FOUND','Account storage disabled.');
    if(!owner)throw new AppError('FORBIDDEN','Student account required.');
    return db.from('student_archive');
  }
  async function add(owner,id,kind,payload){
    const {error}=await table(owner).insert({student_id:owner,id,kind,payload});
    if(error&&error.code!=='23505')throw new AppError('INTERNAL_ERROR','Could not archive result.');
  }
  return {
    async grade(owner,id,result){
      if(!enabled)return result;
      const {skill,source,level,score,total=10}=result;
      try{await add(owner,id,'quiz',{skill,source,level,score,total});return {...result,archived:true};}
      catch{return {...result,archived:false};}
    },
    save:(owner,row)=>add(owner,row.id,'snapshot',row),
    async list(owner,page){
      const offset=(page-1)*100;
      const {data,error}=await table(owner).select('id,kind,payload,created_at').eq('student_id',owner)
        .order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+99);
      if(error)throw new AppError('INTERNAL_ERROR','Could not load account history.');
      return data;
    }
  };
}
