import * as model from '../models/profile.model.js';
import { AppError } from '../utils/errors.js';

export function completion(profile) {
  const checks = [
    ['academics', 20, Boolean(profile.academics)],
    ['skills', 20, profile.skills.length >= 3],
    ['projects', 15, profile.projects.length > 0],
    ['internships', 10, profile.has_no_internship || profile.internships.length > 0],
    ['certificates', 15, profile.certificate_count > 0],
    ['communication_level', 10, profile.communication_level != null],
    ['career_interests', 10, profile.career_interests.length > 0],
  ];
  return {
    score: checks.reduce((sum, [, weight, satisfied]) => sum + (satisfied ? weight : 0), 0),
    missing: checks.filter(([, , satisfied]) => !satisfied).map(([name]) => name),
  };
}

export async function getProfile(id, department) {
  const { data, error } = await model.fetchProfile(id, department);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read profile');
  if (!data) throw new AppError('NOT_FOUND', 'Profile not found');
  const { certificates, skills, ...fields } = data;
  const profile = { ...fields, skills: skills.map(({ skill, ...item }) => ({ ...skill, ...item })),
    certificate_count: certificates[0]?.count ?? 0 };
  return { ...profile, profile_completion: completion(profile) };
}

export async function updateProfile(id, fields) {
  const { error } = await model.replaceProfile(id, fields);
  if (error?.code === '23503') throw new AppError('VALIDATION_ERROR', 'Select a skill from the taxonomy');
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not update profile');
  return getProfile(id);
}

export async function getSkills(query) {
  const { data, count, error } = await model.listSkills(query);
  if (error) throw new AppError('INTERNAL_ERROR', 'Could not read skills');
  return { data, meta: { page: query.page, page_size: query.page_size, total: count } };
}
