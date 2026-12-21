import {z} from 'zod';
import {paginationQuery} from './common.js';
export const practiceBody=z.object({
  scores:z.array(z.object({
    skill:z.string().trim().min(1).max(100),
    score:z.number().int().min(0).max(100),
  }).strict()).max(60).refine(a=>new Set(a.map(s=>s.skill)).size===a.length,'Duplicate skill'),
}).strict();

export const filters=z.object({department:z.string().trim().min(1).max(100).optional(),batch_year:z.coerce.number().int().optional(),company_id:z.string().uuid().optional()}).strict();
export const studentFilters=filters.merge(paginationQuery).extend({label:z.enum(['ready','near_ready','needs_training']).optional(),
  threshold:z.coerce.number().min(0).max(100).optional(),assessed:z.enum(['true','false']).optional(),
  search:z.string().trim().regex(/^[\p{L}\p{N} .'-]{1,100}$/u).optional(),sort:z.enum(['score_asc','score_desc','name']).default('score_asc')}).strict();
