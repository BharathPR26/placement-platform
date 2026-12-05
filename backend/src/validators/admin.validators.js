import {z} from 'zod';
import {registerBody} from './auth.validators.js';
const text=z.string().trim().min(1).max(200);
const count=z.number().int().min(0).max(2147483647);
const percent=z.number().min(0).max(100);
export const record=z.object({usn:registerBody.shape.usn,email:registerBody.shape.email,full_name:text,department:text,
  batch_year:z.number().int().min(1900).max(2200),semester:z.number().int().min(1).max(12),cgpa:z.number().min(0).max(10),
  tenth_marks:percent,twelfth_marks:percent,backlog_count:count}).strict();
export const companyBody=z.object({name:text,role_title:text,company_track:z.enum(['service','product','core','other']),
  description:z.string().max(2000).nullable(),is_active:z.boolean().default(true),
  requirements:z.object({min_cgpa:z.number().min(0).max(10),min_tenth_marks:percent,min_twelfth_marks:percent,
    max_backlogs:count,min_communication:z.number().int().min(1).max(5),min_projects:count,min_internships:count,min_certificates:count}).strict(),
  target_skills:z.array(z.object({skill_id:z.string().uuid(),importance:z.enum(['required','preferred'])}).strict())
    .refine(a=>new Set(a.map(s=>s.skill_id)).size===a.length,'Duplicate target skill')}).strict();
export const registrationEmail=z.object({email:registerBody.shape.email,previous_email:registerBody.shape.email}).strict();
const staffFields={full_name:text,email:registerBody.shape.email,password:registerBody.shape.password};
export const staffBody=z.discriminatedUnion('role',[
  z.object({...staffFields,role:z.literal('tpo')}).strict(),
  z.object({...staffFields,role:z.literal('department_admin'),department:text}).strict(),
]);
