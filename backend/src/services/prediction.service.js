import * as model from '../models/prediction.model.js';
import { company } from './company.service.js';
import { getProfile } from './profile.service.js';
import { assess,inputHash } from './features.js';
import { mlRequest } from '../ml/client.js';
import { AppError } from '../utils/errors.js';
import { anonymize, generateRoadmap } from '../ai/roadmap.js';

function read(result) {
  if(result.error) throw new AppError('INTERNAL_ERROR','Could not access prediction history');
  return result.data;
}
export async function detail(owner,id) {
  const row=read(await model.detail(owner,id));
  if(!row) throw new AppError('NOT_FOUND','Prediction not found');
  return row;
}
export async function history(owner,query) {
  const result=await model.history(owner,query);
  return {data:read(result),meta:{page:query.page,page_size:query.page_size,total:result.count}};
}
export async function predict(owner,{company_id,force}) {
  const [profile,target]=await Promise.all([getProfile(owner),company(company_id)]);
  if(!profile.academics || !profile.communication_level) throw new AppError('PROFILE_INCOMPLETE','Link academics and set your communication level');
  const {features,gaps}=assess(profile,target);
  const {model_version}=await mlRequest('/model/info');
  const hash=inputHash(features,model_version);
  const previous=force ? null : read(await model.latest(owner,company_id));
  if(previous?.input_hash===hash) return {...await detail(owner,previous.id),reused:true};
  const result=await mlRequest('/predict',features);
  const payload={...result,student_id:owner,company_id,force,features,gaps,input_hash:inputHash(features,result.model_version)};
  payload.roadmap=await generateRoadmap(anonymize(profile,target,result,gaps));
  const saved=read(await model.save(payload));
  return {...await detail(owner,saved.id),reused:saved.reused};
}
export async function regenerate(owner,id) {
  const prediction=await detail(owner,id);
  const {feature_snapshot:f}=read(await model.snapshot(owner,id));
  const profile=await getProfile(owner);
  const payload=anonymize({...profile,academics:{cgpa:f.cgpa}},prediction.company,prediction,prediction.gaps);
  Object.assign(payload,{project_count:f.project_count,internship_count:f.internship_count,
    certificate_count:f.certificate_count,achievement_count:f.achievement_count,communication_level:f.communication_level});
  return read(await model.replaceRoadmap(owner,id,await generateRoadmap(payload)));
}
