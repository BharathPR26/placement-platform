import {overallReadiness} from './overallReadiness.js';
import * as model from '../models/dashboard.model.js';
import {getProfile} from './profile.service.js';
import {detail,history} from './prediction.service.js';
import {AppError} from '../utils/errors.js';
import {env} from '../config/env.js';
function rows(result){if(result.error) throw new AppError('INTERNAL_ERROR','Could not load dashboard');return result.data;}
export async function analytics(q){const [result,unregistered]=await Promise.all([model.analytics(q),model.unregisteredCount(q)]);
  rows(unregistered);
  return {...rows(result),unregistered:unregistered.count,default_threshold:env.DEFAULT_WEAK_THRESHOLD};}
export async function students(q){const result=await model.students(q);return {data:rows(result),meta:{page:q.page,page_size:q.page_size,total:result.count}};}
export async function dashboard(owner){
  const [profile,recent]=await Promise.all([getProfile(owner),history(owner,{page:1,page_size:1})]);
  const latest=[];
  for(let start=0;;start+=500){const batch=rows(await model.latestByCompany(owner,start));latest.push(...batch);if(batch.length<500) break;}
  return {overall_readiness:overallReadiness(profile),profile:{full_name:profile.full_name,usn:profile.usn,department:profile.department,batch_year:profile.batch_year},
    academics:profile.academics,profile_completion:profile.profile_completion,certificate_count:profile.certificate_count,
    latest_predictions:latest,most_recent_prediction:recent.data.length?await detail(owner,recent.data[0].id):null,history_count:recent.meta.total};
}
