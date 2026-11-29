import { z } from 'zod';

/** Pagination (SDD 12.1): page defaults to 1, page_size defaults to 20, maximum 100. */
export const paginationQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  page_size: z.coerce.number().int().min(1).max(100).default(20),
});

/** `:id` path parameter that must be a UUID. */
export const idParam = z.object({
  id: z.string().uuid('id must be a valid UUID'),
});
