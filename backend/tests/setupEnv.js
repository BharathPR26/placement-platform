// Runs before every test file. Provides a complete, valid environment so tests never
// depend on a developer's local .env. Existing values are not overridden.
import {randomUUID} from 'node:crypto';
// Never send fixture data to a developer's configured roadmap provider.
process.env.GEMINI_API_KEY = '';
process.env.GEMINI_MODEL = '';
const defaults = {
  ML_SERVICE_URL: 'http://127.0.0.1:1',
  ML_INTERNAL_KEY: randomUUID(),
  NODE_ENV: 'test',
  PORT: '4000',
  CORS_ORIGIN: 'http://localhost:5173',
  SUPABASE_URL: 'https://example-project.supabase.co',
  SUPABASE_ANON_KEY: 'test-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  ALLOWED_EMAIL_DOMAINS: 'demo.college.edu,gmail.com',
};

for (const [key, value] of Object.entries(defaults)) {
  if (process.env[key] === undefined) {
    process.env[key] = value;
  }
}
