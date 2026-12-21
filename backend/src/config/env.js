import 'dotenv/config';
import { z } from 'zod';

/**
 * Environment validation (SDD 5). Variable names are frozen (ADG 6).
 *
 * Required now:   server, CORS, Supabase and email-domain settings.
 * Optional now:   ML_* for legacy experiments and GEMINI_* for optional roadmaps.
 * The app fails fast at startup if a required value is missing or malformed.
 */

// Treat empty strings (e.g. `KEY=` in a .env file) as "not set".
const emptyToUndefined = (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value);
const optional = (schema) => z.preprocess(emptyToUndefined, schema.optional());

const commaList = (value) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    STUDENT_ARCHIVE: z.enum(['true','false']).default('false'),
    DEMO_STUDENT_LOGIN: z.enum(['true', 'false']).default('false').transform(value => value === 'true'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    CORS_ORIGIN: z
      .string()
      .min(1, 'CORS_ORIGIN is required (comma-separated list of allowed origins)')
      .transform(commaList)
      .refine((list) => list.length > 0, 'CORS_ORIGIN must contain at least one origin'),

    SUPABASE_URL: z.string().url(),
    SUPABASE_ANON_KEY: z.string().min(1),
    SUPABASE_SERVICE_ROLE_KEY: z.string().min(1),

    ALLOWED_EMAIL_DOMAINS: z
      .string()
      .min(1, 'ALLOWED_EMAIL_DOMAINS is required (comma-separated list, e.g. college.edu)')
      .transform((value) => commaList(value).map((domain) => domain.toLowerCase()))
      .refine((list) => list.length > 0, 'ALLOWED_EMAIL_DOMAINS must contain at least one domain'),

    // ML service (internal). Required from Sprint 4.
    ML_SERVICE_URL: optional(z.string().url()),
    ML_INTERNAL_KEY: optional(z.string().min(16, 'ML_INTERNAL_KEY must be at least 16 characters')),

    // Only enable on an explicitly confirmed unbilled project.
    GEMINI_FREE_TIER_CONFIRMED: z.enum(['false','true']).default('false'),
    GEMINI_API_KEY: optional(z.string().min(1)),
    GEMINI_MODEL: optional(z.string().min(1)),
    GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(15000),

    // Certificates (SDD 8.7)
    CERT_MAX_BYTES: z.coerce.number().int().positive().default(5242880),
    SIGNED_URL_TTL_SECONDS: z.coerce.number().int().positive().default(900),

    // Label thresholds (SDD 8.1) and weak-student default (SDD 8.6)
    READY_MIN: z.coerce.number().min(0).max(100).default(75),
    NEAR_READY_MIN: z.coerce.number().min(0).max(100).default(50),
    DEFAULT_WEAK_THRESHOLD: z.coerce.number().min(0).max(100).default(50),
  })
  .refine((env) => env.READY_MIN > env.NEAR_READY_MIN, {
    message: 'READY_MIN must be greater than NEAR_READY_MIN',
    path: ['READY_MIN'],
  });

export class EnvValidationError extends Error {
  constructor(issues) {
    const lines = issues.map((issue) => `  - ${issue.path.join('.') || 'env'}: ${issue.message}`);
    super(`Invalid environment configuration:\n${lines.join('\n')}`);
    this.name = 'EnvValidationError';
    this.issues = issues;
  }
}

/** Validate a source object (defaults to process.env). Throws EnvValidationError. */
export function parseEnv(source = process.env) {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(result.error.issues);
  }
  return Object.freeze(result.data);
}

function loadEnv() {
  try {
    return parseEnv(process.env);
  } catch (error) {
    if (error instanceof EnvValidationError) {
      // eslint-disable-next-line no-console
      console.error(`${error.message}\nSee backend/.env.example for every variable.`);
      process.exit(1);
    }
    throw error;
  }
}

export const env = loadEnv();
