import { z } from 'zod';
import { registerBody } from './auth.validators.js';
import { paginationQuery } from './common.js';

const title = z.string().trim().min(1).max(200);
const description = z.string().max(2000).nullish();
const skill = z.object({
  skill_id: z.string().uuid(),
  manual_score: z.number().int().min(0).max(100).nullish(),
  level: z.enum(['beginner', 'intermediate', 'advanced']),
}).strict();
const project = z.object({
  title, description,
  tech_stack: z.array(title).max(30).default([]),
  project_url: z.string().url().regex(/^https?:\/\//i).max(2048).nullish(),
}).strict();
const internship = z.object({
  company_name: title, role_title: title, duration_months: z.number().int().positive(), description,
}).strict();
const achievement = z.object({
  achievement_type: z.enum(['hackathon', 'competition', 'award', 'other']),
  title, description, achieved_on: z.string().date().nullish(),
}).strict();

export const profileBody = z.object({
  phone: registerBody.shape.phone,
  communication_level: z.number().int().min(1).max(5).nullable(),
  has_no_internship: z.boolean(),
  career_interests: z.array(z.string().trim().min(1).max(50)).max(5),
  skills: z.array(skill).max(30).refine(items => new Set(items.map(item => item.skill_id)).size === items.length, 'Duplicate skill'),
  projects: z.array(project).max(10),
  internships: z.array(internship).max(10),
  achievements: z.array(achievement).max(20),
}).strict();

export const skillsQuery = paginationQuery.extend({
  category: z.enum(['technical', 'soft']).optional(),
}).strict();

export const contactBody=profileBody.pick({phone:true,career_interests:true});
export const portfolioBody=profileBody.pick({skills:true,projects:true,internships:true,achievements:true});
