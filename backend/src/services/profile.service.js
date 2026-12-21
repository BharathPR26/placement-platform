import * as model from '../models/profile.model.js';
import { AppError } from '../utils/errors.js';

import {completion} from './profileCompletion.js';
export {completion};

export async function updateContact(id,{phone,career_interests}){
  const {error}=await model.updateContact(id,{phone,career_interests});
  if(error)throw new AppError('INTERNAL_ERROR','Could not save contact information');
  return getProfile(id);
}

export async function updatePortfolio(id,fields){
  const current=await getProfile(id);
  return updateProfile(id,{...fields,phone:current.phone,career_interests:current.career_interests,
    communication_level:current.communication_level,has_no_internship:fields.internships.length===0});
}

export async function getProfile(id, department) {
  const { data, error } = await model.fetchProfile(id, department);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read profile');
  if (!data) throw new AppError('NOT_FOUND', 'Profile not found');
  const { certificates, skills, ...fields } = data;
  const profile = { ...fields, skills: skills.map(({ skill, skill_id, level, manual_score }) => ({ ...skill, skill_id, level, manual_score })),
    certificates, certificate_count: certificates.length };
  return { ...profile, profile_completion: completion(profile) };
}

export async function updateProfile(id, fields) {
  const { error } = await model.replaceProfile(id, fields);
  if (error?.code === 'PGRST202') throw new AppError('VALIDATION_ERROR','Numeric skill scores need the Supabase update. Clear the optional scores to save levels only.');
  if (error?.code === '23503') throw new AppError('VALIDATION_ERROR', 'Select a skill from the taxonomy');
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not update profile');
  return getProfile(id);
}

export async function getSkills(query) {
  const { data, count, error } = await model.listSkills(query);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read skills');
  return { data, meta: { page: query.page, page_size: query.page_size, total: count } };
}
