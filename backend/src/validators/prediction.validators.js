import { z } from 'zod';
import { paginationQuery } from './common.js';
export const predictBody=z.object({company_id:z.string().uuid(),force:z.boolean().default(false)}).strict();
export const historyQuery=paginationQuery.extend({company_id:z.string().uuid().optional()}).strict();
