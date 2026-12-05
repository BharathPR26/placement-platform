import { z } from 'zod';

/**
 * Request schemas for /api/auth/* (SDD 12.3).
 * Every body is .strict(): unknown fields (for example `role`) are rejected, so a client
 * can never smuggle in data the endpoint does not define (ADG 7, ADG 8).
 */

const email = z.string().trim().toLowerCase().email('Enter a valid email address').max(254);

// 8 to 72 characters: 72 is the limit of the bcrypt hashing Supabase uses.
const newPassword = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(72, 'Password must be at most 72 characters');

// USN: letters and digits only. This also guarantees no LIKE wildcards reach the database.
const usn = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{5,20}$/, 'USN must be 5 to 20 letters or digits');

// Phone: 10 to 15 digits with an optional leading +. Spaces, dashes and brackets are ignored.
const phone = z
  .string()
  .trim()
  .transform((value) => value.replace(/[\s\-()]/g, ''))
  .pipe(z.string().regex(/^\+?[0-9]{10,15}$/, 'Phone must have 10 to 15 digits'));

export const registerBody = z.object({ usn, email, phone, password: newPassword }).strict();

// Login does not re-check password strength: it must accept any existing password.
export const loginBody = z
  .object({ email, password: z.string().min(1, 'Password is required').max(72) })
  .strict();

export const confirmationBody = z.object({ email }).strict();

export const refreshBody = z.object({ refresh_token: z.string().min(1, 'refresh_token is required') }).strict();
