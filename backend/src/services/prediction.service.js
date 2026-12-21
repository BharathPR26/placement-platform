import * as model from '../models/prediction.model.js';
import { company } from './company.service.js';
import { getProfile } from './profile.service.js';
import {scoringProfile} from './interviewScore.js';
import { assess,inputHash } from './features.js';
import {companyReadiness,eligibility,version} from './overallReadiness.js';
import {env} from '../config/env.js';
import { AppError } from '../utils/errors.js';
import { anonymize, generateRoadmap } from '../ai/roadmap.js';

const academicTypes=new Set(['cgpa','tenth_marks','twelfth_marks','backlogs']);
function read(result) {
  if(result.error) throw new AppError('INTERNAL_ERROR','Could not access prediction history');
  return result.data;
}
export async function detail(owner,id) {
  const row=read(await model.detail(owner,id));
  if(!row) throw new AppError('NOT_FOUND','Prediction not found');
  const {feature_snapshot:snapshot,...report}=row;
  return {...report,eligibility:snapshot?.eligibility};
}
export async function history(owner,query) {
  const result=await model.history(owner,query);
  return {data:read(result),meta:{page:query.page,page_size:query.page_size,total:result.count}};
}
export async function predict(owner,{company_id,force}) {
  const [profile,target]=await Promise.all([scoringProfile(owner,getProfile(owner)),company(company_id)]);
  if(!profile.academics) throw new AppError('PROFILE_INCOMPLETE','Link your academic record before saving a company report.');
  if(!target.requirements || !target.target_skills.length)
    throw new AppError('PROFILE_INCOMPLETE','This role needs skill requirements before scoring.');
  const {score,areas,counts,ratios}=companyReadiness(profile,target);
  const [projects,internships,certificates,achievements]=counts;
  const {features,gaps}=assess({...profile,projects:{length:projects},internships:{length:internships},
    certificate_count:certificates,achievements:{length:achievements}},target);
  const academic=eligibility(profile.academics,target.requirements);
  Object.assign(features,{eligibility:academic,ratios,areas,targets:target.target_skills.map(t=>[t.skill_id,t.importance,t.skill.name]).sort(),
    role:target.role_title,cutoffs:[env.READY_MIN,env.NEAR_READY_MIN]});
  const hash=inputHash(features,version);
  const previous=force ? null : read(await model.latest(owner,company_id));
  if(previous?.input_hash===hash) return {...await detail(owner,previous.id),reused:true};
  const factors={positive:[],negative:[]};
  for(const {name,points,max} of areas){
    if(points>0) factors.positive.push({feature:name,label:name,impact:points/100});
    if(points<max) factors.negative.push({feature:name,label:name,impact:(points-max)/100});
  }
  const result={model_version:version,score,probability:score/100,factors,
    label:score>=env.READY_MIN?'ready':score>=env.NEAR_READY_MIN?'near_ready':'needs_training'};
  const payload={...result,student_id:owner,company_id,force,features,gaps,input_hash:hash};
  payload.roadmap=await generateRoadmap(anonymize(profile,target,result,gaps.filter(g=>!academicTypes.has(g.gap_type))));
  const saved=read(await model.save(payload));
  return {...await detail(owner,saved.id),reused:saved.reused};
}
export async function regenerate(owner,id) {
  const prediction=await detail(owner,id);
  const {feature_snapshot:f}=read(await model.snapshot(owner,id));
  const profile=await getProfile(owner);
  const payload=anonymize({...profile,academics:{cgpa:f.cgpa}},prediction.company,prediction,prediction.gaps.filter(g=>!academicTypes.has(g.gap_type)));
  Object.assign(payload,{project_count:f.project_count,internship_count:f.internship_count,
    certificate_count:f.certificate_count,achievement_count:f.achievement_count,communication_level:f.communication_level});
  return read(await model.replaceRoadmap(owner,id,await generateRoadmap(payload)));
}
