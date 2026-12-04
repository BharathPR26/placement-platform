import { z } from 'zod';
export const certificateBody = z.object({
  title: z.string().trim().min(1).max(200),
  certificate_type: z.enum(['course', 'internship', 'workshop', 'hackathon', 'other']),
}).strict();
